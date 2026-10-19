from datetime import timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from loans.models import Loan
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
        "Envia o lembrete de devolução (24 h antes) e marca como atrasados os "
        "empréstimos vencidos. Idempotente: pode rodar quantas vezes quiser."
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

        overdue = sum(self._mark_overdue(pk, now) for pk in overdue_ids)
        reminders = sum(self._send_reminder(pk, now) for pk in reminder_ids)

        self.stdout.write(f"lembretes={reminders} atrasos={overdue}")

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
