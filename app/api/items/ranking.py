"""Ranqueamento de itens por proximidade e reputação (RF001, RF015).

Os itens dentro do raio de busca do usuário vêm primeiro; depois, os de fora
do raio, para a tela nunca ficar vazia. Dentro de cada grupo a ordem é por
pontuação: um item bem avaliado de um bom emprestador pode passar na frente
de um item mal avaliado que está mais perto.
"""

import math
from typing import NamedTuple

from django.db.models import Avg, Count, F, Q

from reviews.models import Review

# Só a nota do tomador conta para o item: o dono também avalia o empréstimo,
# mas não pode pontuar o próprio item.
ITEM_REVIEWS = Q(loans__reviews__is_deleted=False) & Q(
    loans__reviews__reviewer=F("loans__borrower")
)


def annotate_item_rating(queryset):
    return queryset.annotate(
        avg_item_rating=Avg("loans__reviews__item_rating", filter=ITEM_REVIEWS),
        num_reviews=Count("loans__reviews", filter=ITEM_REVIEWS),
    )


# Média bayesiana: itens/donos sem avaliação partem de uma nota neutra, e
# poucas avaliações pesam pouco (1 nota 5 não vence 20 notas 4.8).
PRIOR_MEAN = 3.5
PRIOR_WEIGHT = 3

ITEM_WEIGHT = 0.6
OWNER_WEIGHT = 0.4


def haversine_km(lat1, lon1, lat2, lon2):
    """Distância em km entre dois pontos (lat/lon em graus) pela fórmula de Haversine."""
    r = 6371.0  # raio médio da Terra em km
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = (
        math.sin(d_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    )
    return r * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def _bayesian(avg, count):
    if not count:
        return PRIOR_MEAN
    return (PRIOR_MEAN * PRIOR_WEIGHT + float(avg) * count) / (PRIOR_WEIGHT + count)


def _owner_reputation(owner_ids):
    """Nota bayesiana de cada dono, só com avaliações recebidas como emprestador."""
    rows = (
        Review.objects.filter(
            is_deleted=False,
            reviewed_user_id__in=owner_ids,
            reviewer=F("loan__borrower"),
        )
        .values("reviewed_user_id")
        .annotate(avg=Avg("user_rating"), n=Count("id"))
    )
    return {row["reviewed_user_id"]: _bayesian(row["avg"], row["n"]) for row in rows}


def score(distance_km, radius_km, item_rating, owner_rating):
    """Pontuação > 0; maior é melhor.

    A proximidade vale 1 no ponto do usuário, 0.5 na borda do raio e segue
    caindo depois dele. A qualidade (0 a 1) vem das notas do item e do dono.
    """
    proximity = 1 / (1 + distance_km / radius_km)
    quality = (ITEM_WEIGHT * item_rating + OWNER_WEIGHT * owner_rating - 1) / 4
    return proximity * (0.5 + quality)


# Privacidade: a distância mostrada nunca sai do endereço exato do dono.
# A coordenada dele é levada ao centro de uma célula de ~550 m e o valor
# exibido é arredondado para meio quilômetro; assim, mudar o próprio
# endereço várias vezes não permite triangular a casa de ninguém.
GRID_DEGREES = 0.005
DISPLAY_STEP_KM = 0.5


def _snap(value):
    return (math.floor(value / GRID_DEGREES) + 0.5) * GRID_DEGREES


def coarse_distance_km(distance_km):
    return max(DISPLAY_STEP_KM, round(distance_km / DISPLAY_STEP_KM) * DISPLAY_STEP_KM)


def _has_location(user):
    return user.latitude is not None and user.longitude is not None


def _proximity(user, owner_lat, owner_lon):
    distance = haversine_km(
        float(user.latitude),
        float(user.longitude),
        _snap(float(owner_lat)),
        _snap(float(owner_lon)),
    )
    return distance, distance <= max(user.search_radius_km, 1)


def proximity_for(item, user):
    """Distância grosseira de um item para o usuário, como na listagem.

    Devolve {"distance_km", "within_radius"} ou None quando falta endereço
    de um dos dois ou quando o item é do próprio usuário.
    """
    owner = item.owner
    if owner == user or not (_has_location(user) and _has_location(owner)):
        return None
    distance, within = _proximity(user, owner.latitude, owner.longitude)
    return {"distance_km": coarse_distance_km(distance), "within_radius": within}


class Scored(NamedTuple):
    score: float
    within_radius: bool
    distance_km: float


def score_items(queryset, user):
    """Pontuação de cada item do queryset para o usuário: {id: Scored}.

    `queryset` precisa vir anotado com `avg_item_rating` e `num_reviews`.
    Itens do próprio usuário e de donos sem coordenadas ficam de fora.
    `distance_km` já vem grosseiro, pronto para exibir.
    """
    radius = max(user.search_radius_km, 1)

    rows = list(
        queryset.exclude(owner=user)
        .filter(owner__latitude__isnull=False, owner__longitude__isnull=False)
        .values(
            "id",
            "owner_id",
            "owner__latitude",
            "owner__longitude",
            "avg_item_rating",
            "num_reviews",
        )
    )
    owner_rating = _owner_reputation({row["owner_id"] for row in rows})

    scored = {}
    for row in rows:
        distance, within = _proximity(user, row["owner__latitude"], row["owner__longitude"])
        item_score = score(
            distance,
            radius,
            _bayesian(row["avg_item_rating"], row["num_reviews"]),
            owner_rating.get(row["owner_id"], PRIOR_MEAN),
        )
        scored[row["id"]] = Scored(item_score, within, coarse_distance_km(distance))
    return scored


def proximity_map(scored):
    """{id: {"distance_km", "within_radius"}}, o formato do contexto do serializer."""
    return {
        item_id: {"distance_km": s.distance_km, "within_radius": s.within_radius}
        for item_id, s in scored.items()
    }


def rank_by_proximity(queryset, user):
    """Ordena o queryset para o usuário e devolve (ids_ordenados, proximidade).

    `queryset` precisa vir anotado com `avg_item_rating` e `num_reviews`.
    `proximidade` mapeia id do item → {"distance_km", "within_radius"}.
    Itens do próprio usuário e de donos sem coordenadas ficam de fora.
    """
    scored = score_items(queryset, user)
    ordered = sorted(scored, key=lambda i: (not scored[i].within_radius, -scored[i].score, i))
    return ordered, proximity_map(scored)
