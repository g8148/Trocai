from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import generics, permissions, serializers, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from chat.services import get_or_create_conversation
from items.models import Item
from notifications.models import Notification
from reports.models import Report
from reviews.models import Review

from .models import Loan
from .transitions import check
from .serializers import LoanSerializer


def _parties_queryset(user):
    return Loan.objects.filter(Q(borrower=user) | Q(lender=user), is_deleted=False)


def _get_party_loan(request, pk):
    # Quem não é parte do empréstimo recebe 404: nem a existência vaza.
    return get_object_or_404(
        _parties_queryset(request.user).select_for_update(of=("self",)), pk=pk
    )


OPEN_STATUSES = [
    Loan.StatusChoices.PENDING,
    Loan.StatusChoices.APPROVED,
    Loan.StatusChoices.IN_PROGRESS,
    Loan.StatusChoices.OVERDUE,
    Loan.StatusChoices.DISPUTED,
]


def _close_request_notifications(loan):
    # O pedido foi respondido ou cancelado: o aviso não pede mais ação.
    Notification.objects.filter(
        type=Notification.TypeChoices.LOAN_REQUEST,
        related_object_type="loan",
        related_object_id=loan.id,
        is_read=False,
    ).update(is_read=True)


# Com o item em mãos: retirado, atrasado, em disputa, ou aceito com a data
# de retirada já chegada.
IN_HAND_STATUSES = [
    Loan.StatusChoices.IN_PROGRESS,
    Loan.StatusChoices.OVERDUE,
    Loan.StatusChoices.DISPUTED,
]


def sync_item_availability(item):
    """Recalcula a disponibilidade do item a partir dos empréstimos em aberto.

    Com alguém usando o item, emprestado; sobrando só pedidos ou reservas
    futuras já aceitas, reservado; sem nada em aberto, disponível. O lock na
    linha do item serializa o cálculo com pedidos e outras transições.
    """
    # no_key: não trava inserts que só referenciam o item (conversa, foto).
    item = Item.objects.select_for_update(no_key=True).get(pk=item.pk)
    if item.is_deleted:
        return item
    loans = item.loans.filter(status__in=OPEN_STATUSES, is_deleted=False)
    in_hand = loans.filter(
        Q(status__in=IN_HAND_STATUSES)
        | Q(status=Loan.StatusChoices.APPROVED, pickup_date__lte=timezone.now())
    )
    if in_hand.exists():
        availability = Item.AvailabilityChoices.BORROWED
    elif loans.exists():
        availability = Item.AvailabilityChoices.RESERVED
    else:
        availability = Item.AvailabilityChoices.AVAILABLE
    if item.availability != availability:
        item.availability = availability
        item.save(update_fields=["availability", "updated_at"])
    return item


def _notify(recipient, notification_type, title, message, loan):
    Notification.objects.create(
        recipient=recipient,
        type=notification_type,
        title=title,
        message=message,
        related_object_type="loan",
        related_object_id=loan.id,
    )


@extend_schema(tags=["Empréstimos"])
class LoanListCreateView(generics.ListCreateAPIView):
    """Lista os empréstimos do usuário ou solicita um novo empréstimo."""

    serializer_class = LoanSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # geração do schema OpenAPI
            return Loan.objects.none()
        return (
            _parties_queryset(self.request.user)
            .select_related("item", "borrower", "lender")
            .prefetch_related("item__images")
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        if self.request.user.is_authenticated:
            context["reviewed_loan_ids"] = set(
                Review.objects.filter(reviewer=self.request.user, is_deleted=False)
                .values_list("loan_id", flat=True)
            )
        return context

    @transaction.atomic
    def perform_create(self, serializer):
        # Lock na linha do item: um pedido e uma pausa simultâneos não podem
        # deixar um item pausado com pedido em aberto.
        item = Item.objects.select_for_update().get(pk=serializer.validated_data["item"].pk)
        serializer.validated_data["item"] = item

        if item.owner == self.request.user:
            raise ValidationError("Você não pode solicitar o empréstimo do próprio item.")

        if item.is_deleted or not item.is_active:
            raise ValidationError("Item indisponível")

        # Com reserva, dá para pedir um item já emprestado para datas livres.
        if item.availability != Item.AvailabilityChoices.AVAILABLE and not (
            item.allow_reservation and item.availability != Item.AvailabilityChoices.UNAVAILABLE
        ):
            raise ValidationError("Item não disponível")

        pickup = serializer.validated_data["pickup_date"]
        expected = serializer.validated_data["expected_return_date"]
        # Item já retirado e vencido continua ocupando o item até voltar. Um
        # aceito que ninguém retirou vale só pelas próprias datas.
        overlaps = (
            item.loans.filter(status__in=OPEN_STATUSES, is_deleted=False, pickup_date__lt=expected)
            .filter(
                Q(expected_return_date__gt=pickup)
                | Q(status__in=IN_HAND_STATUSES, expected_return_date__lte=timezone.now())
            )
            .exists()
        )
        if overlaps:
            raise ValidationError("Este item já está reservado nessas datas.")

        loan = serializer.save(
            borrower=self.request.user,
            lender=item.owner,
            conversation=get_or_create_conversation(item, self.request.user, item.owner),
        )
        if item.availability == Item.AvailabilityChoices.AVAILABLE:
            item.availability = Item.AvailabilityChoices.RESERVED
            item.save()

        _notify(
            recipient=item.owner,
            notification_type=Notification.TypeChoices.LOAN_REQUEST,
            title="Nova solicitação de empréstimo",
            message=f"{self.request.user.first_name or self.request.user.username} quer pegar emprestado: {item.name}.",
            loan=loan,
        )


@extend_schema(tags=["Empréstimos"])
class LoanDetailView(generics.RetrieveAPIView):
    """Retorna os detalhes de um empréstimo específico."""

    serializer_class = LoanSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return _parties_queryset(self.request.user).select_related(
            "item", "borrower", "lender"
        ).prefetch_related("item__images")


@extend_schema(tags=["Empréstimos"], request=None, responses={200: None})
class LoanApproveView(APIView):
    """Aprova uma solicitação de empréstimo."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        loan = _get_party_loan(request, pk)

        check(loan, request.user, "approve")

        loan.status = Loan.StatusChoices.APPROVED
        _close_request_notifications(loan)
        loan.save()
        sync_item_availability(loan.item)

        _notify(
            recipient=loan.borrower,
            notification_type=Notification.TypeChoices.LOAN_APPROVED,
            title="Empréstimo aprovado",
            message=f"{loan.lender.first_name or loan.lender.username} aprovou seu pedido de empréstimo de {loan.item.name}.",
            loan=loan,
        )

        return Response(status=status.HTTP_200_OK)


@extend_schema(tags=["Empréstimos"], request=None, responses={200: None})
class LoanReturnView(APIView):
    """Registra a devolução de um item emprestado."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        loan = _get_party_loan(request, pk)

        check(loan, request.user, "return")

        loan.status = Loan.StatusChoices.RETURNED
        loan.actual_return_date = timezone.now()
        loan.save()
        sync_item_availability(loan.item)

        _notify(
            recipient=loan.borrower,
            notification_type=Notification.TypeChoices.RETURN_REMINDER,
            title="Devolução confirmada",
            message=f"A devolução de {loan.item.name} foi registrada. Não esqueça de deixar uma avaliação!",
            loan=loan,
        )

        return Response(status=status.HTTP_200_OK)


@extend_schema(tags=["Empréstimos"], request=None, responses={200: None})
class LoanRejectView(APIView):
    """Rejeita uma solicitação de empréstimo (somente o dono do item)."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        loan = _get_party_loan(request, pk)

        check(loan, request.user, "reject")

        loan.status = Loan.StatusChoices.REJECTED
        loan.save()
        _close_request_notifications(loan)
        sync_item_availability(loan.item)

        _notify(
            recipient=loan.borrower,
            notification_type=Notification.TypeChoices.LOAN_REJECTED,
            title="Solicitação recusada",
            message=f"{loan.lender.first_name or loan.lender.username} não pôde atender seu pedido de empréstimo de {loan.item.name}.",
            loan=loan,
        )

        return Response(status=status.HTTP_200_OK)


@extend_schema(tags=["Empréstimos"], request=None, responses={200: None})
class LoanCancelView(APIView):
    """Cancela um empréstimo antes da retirada (somente o solicitante)."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        loan = _get_party_loan(request, pk)

        check(loan, request.user, "cancel")

        loan.status = Loan.StatusChoices.CANCELLED
        loan.save()
        _close_request_notifications(loan)
        sync_item_availability(loan.item)

        _notify(
            recipient=loan.lender,
            notification_type=Notification.TypeChoices.SYSTEM,
            title="Solicitação cancelada",
            message=f"{loan.borrower.first_name or loan.borrower.username} cancelou o pedido de empréstimo de {loan.item.name}.",
            loan=loan,
        )

        return Response(status=status.HTTP_200_OK)


@extend_schema(tags=["Empréstimos"], request=None, responses={200: None})
class LoanPickupView(APIView):
    """Confirma a retirada do item pelo solicitante (somente o solicitante)."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        loan = _get_party_loan(request, pk)

        check(loan, request.user, "pickup")

        loan.status = Loan.StatusChoices.IN_PROGRESS
        loan.save()
        sync_item_availability(loan.item)

        _notify(
            recipient=loan.lender,
            notification_type=Notification.TypeChoices.LOAN_APPROVED,
            title="Item retirado",
            message=f"{loan.borrower.first_name or loan.borrower.username} confirmou a retirada de {loan.item.name}.",
            loan=loan,
        )

        return Response(status=status.HTTP_200_OK)


@extend_schema(
    tags=["Empréstimos"],
    request=inline_serializer("LoanDisputeRequest", {"reason": serializers.CharField()}),
    responses={200: None},
)
class LoanDisputeView(APIView):
    """Abre uma disputa (qualquer parte, com o empréstimo em andamento ou atrasado)."""

    permission_classes = [permissions.IsAuthenticated]

    @transaction.atomic
    def post(self, request, pk):
        loan = _get_party_loan(request, pk)
        check(loan, request.user, "dispute")

        reason = str(request.data.get("reason", "")).strip()
        if not reason:
            raise ValidationError({"reason": "Conte o que aconteceu para abrir a disputa."})

        loan.status = Loan.StatusChoices.DISPUTED
        loan.save()

        Report.objects.create(
            reporter=request.user,
            target_type=Report.TargetTypeChoices.LOAN,
            target_loan=loan,
            reason=reason,
            description=reason,
        )

        other = loan.borrower if request.user == loan.lender else loan.lender
        _notify(
            recipient=other,
            notification_type=Notification.TypeChoices.SYSTEM,
            title="Empréstimo em disputa",
            message=f"{request.user.first_name or request.user.username} abriu uma disputa sobre {loan.item.name}. A equipe do Trocai vai analisar.",
            loan=loan,
        )

        return Response(status=status.HTTP_200_OK)
