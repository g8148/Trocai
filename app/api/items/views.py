import logging
import os
import uuid

from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models import Case, IntegerField, Q, Value, When
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import generics, permissions, serializers, status
from rest_framework.permissions import SAFE_METHODS, BasePermission
from rest_framework.response import Response

from loans.views import IN_HAND_STATUSES, OPEN_STATUSES

from .models import Category, Item
from .ranking import (
    annotate_item_rating,
    proximity_for,
    proximity_map,
    rank_by_proximity,
    score_items,
)
from .recommendations import recommended_for, similar_to
from .serializers import (
    CategorySerializer,
    ImageUploadSerializer,
    ItemSerializer,
    RecommendedItemSerializer,
)

logger = logging.getLogger(__name__)

def _uuid_or_none(value):
    try:
        return uuid.UUID(str(value)) if value else None
    except ValueError:
        return None


class IsOwnerOrReadOnly(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True

        return obj.owner == request.user


@extend_schema(tags=["Itens"])
class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Category.objects.prefetch_related("subcategories").order_by("name")

    def get_queryset(self):
        queryset = super().get_queryset()
        category_type = self.request.query_params.get("type")

        if category_type in {"tool", "service"}:
            queryset = queryset.filter(type=category_type)

        return queryset


@extend_schema(tags=["Itens"])
class ItemListCreateView(generics.ListCreateAPIView):
    serializer_class = ItemSerializer
    permission_classes = [permissions.IsAuthenticated]
    queryset = Item.objects.select_related(
        "owner", "subcategory", "subcategory__category"
    ).prefetch_related("images")

    def get_queryset(self):
        p = self.request.query_params
        queryset = self.queryset.filter(is_deleted=False)
        # Itens pausados só aparecem para o próprio dono, em "Meus itens".
        if not (p.get("owner") == "me" and self.request.user.is_authenticated):
            queryset = queryset.filter(is_active=True)

        category_type = p.get("type")
        owner_id = p.get("owner")
        search = p.get("search")
        condition = p.get("condition")
        availability = p.get("availability")
        segregation = p.get("segregation")

        if category_type in {"tool", "service"}:
            queryset = queryset.filter(subcategory__category__type=category_type)

        category_id = _uuid_or_none(p.get("category"))
        if category_id:
            queryset = queryset.filter(subcategory__category_id=category_id)

        subcategory_id = _uuid_or_none(p.get("subcategory"))
        if subcategory_id:
            queryset = queryset.filter(subcategory_id=subcategory_id)

        if owner_id == "me" and self.request.user.is_authenticated:
            queryset = queryset.filter(owner=self.request.user)
        elif owner_id:
            queryset = queryset.filter(owner_id=owner_id)

        if condition in {"new", "good", "used", "worn"}:
            queryset = queryset.filter(condition=condition)

        if availability in {"available", "borrowed", "reserved", "unavailable"}:
            queryset = queryset.filter(availability=availability)

        if segregation in {"hobby", "semi_professional", "professional"}:
            queryset = queryset.filter(segregation=segregation)

        if search:
            queryset = queryset.filter(
                Q(name__icontains=search)
                | Q(description__icontains=search)
                | Q(subcategory__name__icontains=search)
                | Q(subcategory__category__name__icontains=search)
            )

        queryset = annotate_item_rating(queryset)

        user = self.request.user
        nearby = p.get("nearby") in {"1", "true"}
        user_has_location = (
            user.is_authenticated
            and user.latitude is not None
            and user.longitude is not None
        )
        if nearby and user_has_location and not owner_id:
            try:
                return self._order_by_proximity(queryset, user)
            except Exception:
                logger.exception("Falha no ranking por proximidade; usando ordem padrão")

        return queryset.order_by("-created_at")

    def _order_by_proximity(self, queryset, user):
        ordered_ids, self.proximity = rank_by_proximity(queryset, user)
        # within=1: só o que está dentro do raio de busca.
        if self.request.query_params.get("within") in {"1", "true"}:
            ordered_ids = [i for i in ordered_ids if self.proximity[i]["within_radius"]]
        if not ordered_ids:
            return queryset.none()
        position = Case(
            *[When(id=item_id, then=Value(pos)) for pos, item_id in enumerate(ordered_ids)],
            output_field=IntegerField(),
        )
        return queryset.filter(id__in=ordered_ids).order_by(position)

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["proximity"] = getattr(self, "proximity", {})
        return context

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)


def _booked_ranges(item):
    """Períodos ocupados por empréstimos em aberto, para o calendário do pedido.

    Mesma regra do conflito de datas em loans.views: um item já retirado e
    vencido segue ocupado até voltar, então fica sem fim (end=None). Períodos
    que já passaram ficam de fora. Só datas: nada de quem pediu.
    """
    now = timezone.now()
    field = serializers.DateTimeField()
    ranges = []
    for loan in item.loans.filter(status__in=OPEN_STATUSES, is_deleted=False).order_by(
        "pickup_date"
    ):
        overdue = loan.expected_return_date <= now
        if overdue and loan.status not in IN_HAND_STATUSES:
            continue
        ranges.append(
            {
                "start": field.to_representation(loan.pickup_date),
                "end": None if overdue else field.to_representation(loan.expected_return_date),
            }
        )
    return ranges


@extend_schema(tags=["Itens"])
class ItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = ItemSerializer
    permission_classes = [permissions.IsAuthenticated, IsOwnerOrReadOnly]
    queryset = annotate_item_rating(
        Item.objects.select_related("owner", "subcategory", "subcategory__category")
        .prefetch_related("images")
        .filter(is_deleted=False)
    )

    def get_queryset(self):
        # O dono continua vendo (e reativando) o item pausado; os outros, 404.
        return super().get_queryset().filter(
            Q(is_active=True) | Q(owner=self.request.user)
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        info = proximity_for(instance, request.user)
        context = self.get_serializer_context()
        context["proximity"] = {instance.id: info} if info else {}
        data = self.get_serializer_class()(instance, context=context).data
        data["booked_ranges"] = _booked_ranges(instance)
        return Response(data)

    def update(self, request, *args, **kwargs):
        # A validação de pausa consulta os empréstimos do item; o lock na linha
        # do item serializa essa checagem com a criação de pedidos.
        with transaction.atomic():
            Item.objects.select_for_update().filter(pk=kwargs["pk"]).first()
            return super().update(request, *args, **kwargs)

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.is_deleted = True
        instance.deleted_at = timezone.now()
        instance.availability = Item.AvailabilityChoices.UNAVAILABLE
        instance.save()


@extend_schema(tags=["Itens"])
class ItemImageUploadView(generics.GenericAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ImageUploadSerializer

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        file = serializer.validated_data["file"]
        # Nome cru (com espacos/acentos/virgulas) gera URLs frageis e pode colidir.
        # Gera um nome unico e seguro, preservando apenas a extensao.
        extension = os.path.splitext(file.name)[1].lower()
        filename = f"{uuid.uuid4().hex}{extension}"
        path = default_storage.save(f"items/{request.user.id}/{filename}", file)
        url = request.build_absolute_uri(default_storage.url(path))
        return Response({"url": url}, status=status.HTTP_201_CREATED)


def _serialize_recommendations(view, pairs):
    """Serializa [(item_id, reason)] na ordem dada, com distância e motivo."""
    ids = [item_id for item_id, _ in pairs]
    items = annotate_item_rating(
        Item.objects.select_related("owner", "subcategory", "subcategory__category")
        .prefetch_related("images")
        .filter(id__in=ids)
    )
    by_id = {item.id: item for item in items}
    context = view.get_serializer_context()
    context["reasons"] = dict(pairs)
    context["proximity"] = proximity_map(score_items(items, view.request.user)) if ids else {}
    return RecommendedItemSerializer(
        [by_id[item_id] for item_id in ids], many=True, context=context
    ).data


@extend_schema(
    tags=["Itens"],
    responses=inline_serializer(
        "RecommendedItemsResponse",
        {
            "mode": serializers.ChoiceField(choices=["personal", "popular"]),
            "results": RecommendedItemSerializer(many=True),
        },
    ),
)
class RecommendedItemsView(generics.GenericAPIView):
    """Início: "Recomendados para você" ou, sem histórico, "Populares perto de você"."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = RecommendedItemSerializer

    def get(self, request):
        mode, pairs = recommended_for(request.user)
        return Response({"mode": mode, "results": _serialize_recommendations(self, pairs)})


@extend_schema(
    tags=["Itens"],
    responses=inline_serializer(
        "SimilarItemsResponse", {"results": RecommendedItemSerializer(many=True)}
    ),
)
class SimilarItemsView(generics.GenericAPIView):
    """Item: "Quem pegou isso também pegou" e "Parecidos perto de você"."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = RecommendedItemSerializer

    def get(self, request, pk):
        # Mesma visibilidade do detalhe: pausado só para o dono.
        item = get_object_or_404(
            Item.objects.select_related("subcategory").filter(is_deleted=False),
            Q(is_active=True) | Q(owner=request.user),
            pk=pk,
        )
        pairs = similar_to(item, request.user)
        return Response({"results": _serialize_recommendations(self, pairs)})
