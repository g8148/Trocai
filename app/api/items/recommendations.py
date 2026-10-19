"""Recomendação explicável, sem machine learning, montada sobre o ranking.

Cada resultado leva um motivo ({"code", "label"}) que o card mostra como chip.
A nota de partida é sempre a pontuação de `ranking.score_items` (proximidade
e reputação); as regras daqui só decidem quem entra e quanto ganha a mais.
"""

from collections import Counter

from django.db.models import Count

from chat.models import Conversation
from loans.models import Loan
from loans.views import OPEN_STATUSES

from .models import Item
from .ranking import annotate_item_rating, score_items

LIMIT = 12

# O item chegou a sair de casa. `times_borrowed` não é mantido, então a
# contagem vem dos empréstimos.
PICKED_UP = [
    Loan.StatusChoices.IN_PROGRESS,
    Loan.StatusChoices.RETURNED,
    Loan.StatusChoices.OVERDUE,
    Loan.StatusChoices.DISPUTED,
]

# Privacidade da coocorrência: só trocas encerradas (uma em andamento
# revelaria com quem o item está agora) e só itens que pelo menos dois
# vizinhos pegaram. Com um só, quem sabe quem pegou este item (o dono,
# por exemplo) leria o histórico daquela pessoa.
CO_BORROWED = [Loan.StatusChoices.RETURNED]
MIN_CO_BORROWERS = 2

SAME_SUBCATEGORY = 1.0
SAME_CATEGORY = 0.5

BORROWED_LABEL = "Parecido com o que você pegou"
SEARCHED_LABEL = "Parecido com o que você procurou"
ALSO_BORROWED = {"code": "also_borrowed", "label": "Quem pegou também pegou"}
SIMILAR_NEARBY = {"code": "similar_nearby", "label": "Parecido, perto de você"}
POPULAR_NEARBY = {"code": "popular_nearby", "label": "Popular perto de você"}


def _has_location(user):
    return user.latitude is not None and user.longitude is not None


def candidates(user):
    """Itens que podem ser recomendados ao usuário, já anotados para o ranking.

    Fora: os dele, pausados, excluídos, indisponíveis e os que ele tem em
    troca ativa (pedido, aceito, com ele, atrasado ou em disputa).
    """
    active = Loan.objects.filter(
        borrower=user, status__in=OPEN_STATUSES, is_deleted=False
    ).values("item_id")
    queryset = (
        Item.objects.filter(is_active=True, is_deleted=False)
        .exclude(availability=Item.AvailabilityChoices.UNAVAILABLE)
        .exclude(owner=user)
        .exclude(id__in=active)
    )
    return annotate_item_rating(queryset)


def _unavailable_first_key(item_availability):
    return item_availability != Item.AvailabilityChoices.AVAILABLE


def _history(user):
    """{item_id: (subcategory_id, category_id, via_loan)} do que o usuário procurou."""
    history = {}
    conversations = Conversation.objects.filter(participants=user, item__isnull=False).exclude(
        item__owner=user
    )
    for item_id, sub, cat in conversations.values_list(
        "item_id", "item__subcategory_id", "item__subcategory__category_id"
    ):
        history[item_id] = (sub, cat, False)
    loans = Loan.objects.filter(borrower=user, is_deleted=False)
    for item_id, sub, cat in loans.values_list(
        "item_id", "item__subcategory_id", "item__subcategory__category_id"
    ):
        history[item_id] = (sub, cat, True)
    return history


def _affinity(sub, cat, history):
    """(afinidade, veio de empréstimo) contra o histórico; (0, False) sem relação."""
    best, via_loan = 0.0, False
    for h_sub, h_cat, h_loan in history.values():
        if sub is not None and sub == h_sub:
            value = SAME_SUBCATEGORY
        elif cat is not None and cat == h_cat:
            value = SAME_CATEGORY
        else:
            continue
        if (value, h_loan) > (best, via_loan):
            best, via_loan = value, h_loan
    return best, via_loan


def _rows(queryset, scored):
    """{id: row} dos candidatos pontuados, numa consulta só (sem lista IN)."""
    return {
        row["id"]: row
        for row in queryset.values(
            "id", "availability", "subcategory_id", "subcategory__category_id"
        )
        if row["id"] in scored
    }


def _without_history(queryset, user):
    """Tira o que o usuário já pediu ou sobre o que conversou (subconsultas)."""
    asked = Loan.objects.filter(borrower=user, is_deleted=False).values("item_id")
    talked = Conversation.objects.filter(participants=user, item__isnull=False).values("item_id")
    return queryset.exclude(id__in=asked).exclude(id__in=talked)


def _popular(queryset, rows, scored, limit):
    """Os mais emprestados dentro do raio, por número de vizinhos distintos."""
    # Contagem à parte: o queryset já tem joins de avaliação, e um segundo
    # Count sobre os empréstimos multiplicaria as linhas.
    picked = (
        Loan.objects.filter(item__in=queryset.values("id"), status__in=PICKED_UP, is_deleted=False)
        .values("item_id")
        .annotate(n=Count("borrower", distinct=True))
        .values_list("item_id", "n")
    )
    nearby = [(i, n) for i, n in picked if i in rows and scored[i].within_radius]
    nearby.sort(
        key=lambda r: (_unavailable_first_key(rows[r[0]]["availability"]), -r[1], -scored[r[0]].score)
    )
    return [(item_id, POPULAR_NEARBY) for item_id, _ in nearby[:limit]]


def recommended_for(user, limit=LIMIT):
    """("personal" | "popular", [(item_id, reason)]) para o Início.

    Com histórico: nota = pontuação × (1 + afinidade), só afinidade > 0, e o
    que faltar para `limit` vem dos populares. Sem candidato afim: só os
    populares, os mais emprestados dentro do raio.
    """
    if not _has_location(user):
        return "popular", []

    history = _history(user)
    queryset = _without_history(candidates(user), user)
    scored = score_items(queryset, user)
    rows = _rows(queryset, scored)

    personal = []
    for item_id, row in rows.items():
        affinity, via_loan = _affinity(
            row["subcategory_id"], row["subcategory__category_id"], history
        )
        if not affinity:
            continue
        label = BORROWED_LABEL if via_loan else SEARCHED_LABEL
        nota = scored[item_id].score * (1 + affinity)
        key = (_unavailable_first_key(row["availability"]), -nota)
        personal.append((key, item_id, {"code": "because_borrowed", "label": label}))
    personal.sort(key=lambda entry: entry[0])
    result = [(item_id, reason) for _, item_id, reason in personal[:limit]]

    chosen = {item_id for item_id, _ in result}
    popular = [p for p in _popular(queryset, rows, scored, limit) if p[0] not in chosen]
    if not result:
        return "popular", popular
    # Os afins na frente dos populares, mas emprestados sempre depois dos
    # disponíveis (sort estável: mantém a ordem de cada grupo).
    combined = result + popular[: limit - len(result)]
    combined.sort(key=lambda pair: _unavailable_first_key(rows[pair[0]]["availability"]))
    return "personal", combined


def similar_to(item, user, limit=LIMIT):
    """[(item_id, reason)] para a tela do item, até `limit` por seção.

    Primeiro a coocorrência (o que os tomadores deste item também pegaram,
    por número de tomadores, com o mínimo de MIN_CO_BORROWERS); depois, para
    completar, os da mesma subcategoria e então da mesma categoria, só dentro
    do raio. O que o usuário já pediu ou conversou fica de fora.
    """
    if not _has_location(user):
        return []

    queryset = _without_history(candidates(user).exclude(id=item.id), user)
    scored = score_items(queryset, user)
    rows = _rows(queryset, scored)

    borrowers = (
        Loan.objects.filter(item=item, status__in=CO_BORROWED, is_deleted=False)
        .exclude(borrower=user)
        .values("borrower_id")
    )
    # O dono sabe para quem emprestou; para ele, só os parecidos.
    together = Counter()
    if item.owner_id != user.id:
        co_borrowed = (
            Loan.objects.filter(
                borrower_id__in=borrowers,
                item__in=queryset.values("id"),
                status__in=CO_BORROWED,
                is_deleted=False,
            )
            .values("item_id")
            .annotate(n=Count("borrower", distinct=True))
            .filter(n__gte=MIN_CO_BORROWERS)
            .values_list("item_id", "n")
        )
        together.update({i: n for i, n in co_borrowed if i in rows})

    def key(item_id, *first):
        return (_unavailable_first_key(rows[item_id]["availability"]), *first, -scored[item_id].score)

    co = sorted(together, key=lambda i: key(i, -together[i]))[:limit]
    result = [(i, ALSO_BORROWED) for i in co]

    category = item.subcategory.category_id if item.subcategory else None
    nearby = [i for i in rows if i not in together and scored[i].within_radius]
    similar = []
    for matches in (
        lambda row: item.subcategory_id is not None and row["subcategory_id"] == item.subcategory_id,
        lambda row: category is not None
        and row["subcategory_id"] != item.subcategory_id
        and row["subcategory__category_id"] == category,
    ):
        similar.extend(sorted((i for i in nearby if matches(rows[i])), key=key))

    return result + [(i, SIMILAR_NEARBY) for i in similar[:limit]]
