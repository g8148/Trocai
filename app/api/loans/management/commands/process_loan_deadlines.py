from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from items.models import Item
from loans.models import Loan
from loans.views import sync_item_availability
from notifications.models import Notification

REMINDER_WINDOW = timedelta(hours=24)


def _notify(recipient, notification_type, title, message, loan):
    Notification.objects.create(
        recipient=recipient,
        type=notification_type,
        title=title,
        message=message,
        related_object_type="loan",
        related_object_id=loan.id,
    )


class Command(BaseCommand):
    help = (
        "Envia o lembrete de devolução (24 h antes), marca como atrasados os "
        "empréstimos vencidos, expira os aceitos que ninguém retirou e atualiza "
        "a disponibilidade dos itens com retirada no dia. Idempotente."
    )

    def handle(self, *args, **options):
        now = timezone.now()
        in_progress = Loan.objects.filter(
            status=Loan.StatusChoices.IN_PROGRESS, is_deleted=False
        )

        overdue_ids = list(
            in_progress.filter(expected_return_date__lt=now).values_list("id", flat=True)
        )
        reminder_ids = list(
            in_progress.filter(
                reminder_sent_at__isnull=True,
                expected_return_date__gte=now,
                expected_return_date__lte=now + REMINDER_WINDOW,
            ).values_list("id", flat=True)
        )

        approved = Loan.objects.filter(status=Loan.StatusChoices.APPROVED, is_deleted=False)
        expired_ids = list(
            approved.filter(expected_return_date__lt=now).values_list("id", flat=True)
        )
        due_item_ids = set(
            approved.filter(pickup_date__lte=now, expected_return_date__gte=now)
            .exclude(item__availability=Item.AvailabilityChoices.BORROWED)
            .values_list("item_id", flat=True)
        )

        overdue = sum(self._mark_overdue(pk, now) for pk in overdue_ids)
        reminders = sum(self._send_reminder(pk, now) for pk in reminder_ids)
        expired = sum(self._expire_unpicked(pk, now) for pk in expired_ids)
        for item_id in due_item_ids:
            self._sync_item(item_id)

        self.stdout.write(
            f"lembretes={reminders} atrasos={overdue} expirados={expired} "
            f"retiradas={len(due_item_ids)}"
        )

    # Cada empréstimo é relido com lock e com o filtro de novo: se outra
    # execução (ou uma devolução) chegou antes, ele simplesmente é pulado.
    @transaction.atomic
    def _mark_overdue(self, pk, now) -> int:
        loan = (
            Loan.objects.select_for_update()
            .select_related("item", "borrower", "lender")
            .filter(
                pk=pk,
                status=Loan.StatusChoices.IN_PROGRESS,
                is_deleted=False,
                expected_return_date__lt=now,
            )
            .first()
        )
        if loan is None:
            return 0

        loan.status = Loan.StatusChoices.OVERDUE
        loan.save(update_fields=["status", "updated_at"])

        _notify(
            loan.borrower,
            Notification.TypeChoices.RETURN_OVERDUE,
            "Devolução atrasada",
            f"O prazo para devolver {loan.item.name} terminou. Combine a devolução com "
            f"{loan.lender.first_name or loan.lender.username}.",
            loan,
        )
        _notify(
            loan.lender,
            Notification.TypeChoices.RETURN_OVERDUE,
            "Devolução atrasada",
            f"{loan.borrower.first_name or loan.borrower.username} ainda não devolveu "
            f"{loan.item.name}.",
            loan,
        )
        return 1

    @transaction.atomic
    def _send_reminder(self, pk, now) -> int:
        loan = (
            Loan.objects.select_for_update()
            .select_related("item")
            .filter(
                pk=pk,
                status=Loan.StatusChoices.IN_PROGRESS,
                is_deleted=False,
                reminder_sent_at__isnull=True,
            )
            .first()
        )
        if loan is None:
            return 0

        loan.reminder_sent_at = now
        loan.save(update_fields=["reminder_sent_at", "updated_at"])

        _notify(
            loan.borrower,
            Notification.TypeChoices.RETURN_REMINDER,
            "Devolução amanhã",
            f"Falta menos de um dia para devolver {loan.item.name}.",
            loan,
        )
        return 1

    # Aceito e nunca retirado até a data de devolução: o pedido expira, para o
    # item não ficar preso (o dono não tem como encerrar um aceito).
    @transaction.atomic
    def _expire_unpicked(self, pk, now) -> int:
        loan = (
            Loan.objects.select_for_update()
            .select_related("item", "borrower", "lender")
            .filter(
                pk=pk,
                status=Loan.StatusChoices.APPROVED,
                is_deleted=False,
                expected_return_date__lt=now,
            )
            .first()
        )
        if loan is None:
            return 0

        loan.status = Loan.StatusChoices.CANCELLED
        loan.save(update_fields=["status", "updated_at"])
        sync_item_availability(loan.item)

        message = (
            f"O pedido de {loan.item.name} expirou: a retirada não foi confirmada "
            "até a data de devolução."
        )
        _notify(loan.borrower, Notification.TypeChoices.SYSTEM, "Pedido expirado", message, loan)
        _notify(loan.lender, Notification.TypeChoices.SYSTEM, "Pedido expirado", message, loan)
        return 1

    # Chegou o dia de uma retirada já aceita: o item passa a constar emprestado.
    @transaction.atomic
    def _sync_item(self, item_id):
        sync_item_availability(Item(pk=item_id))
