from django.contrib.auth import get_user_model
from django.test import TestCase

from chat.models import Conversation, Message
from items.models import Item
from loans.models import Loan
from notifications.models import Notification
from reports.models import Report
from reviews.models import Review

User = get_user_model()


class ReportAdminTests(TestCase):

    def setUp(self):
        self.admin = User.objects.create_superuser(
            username='admin', email='admin@test.com', password='senha123', cpf='909.909.909-09',
        )
        self.user = User.objects.create_user(
            username='rep', email='rep@test.com', password='senha123', cpf='919.919.919-19',
        )
        item = Item.objects.create(owner=self.admin, name='Martelo', description='x')
        loan = Loan.objects.create(
            item=item, lender=self.admin, borrower=self.user, status='returned',
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )
        Review.objects.create(
            loan=loan, reviewer=self.user, reviewed_user=self.admin, item_rating=5, user_rating=5,
        )
        Notification.objects.create(recipient=self.user, type='system', title='t', message='m')
        conversation = Conversation.objects.create(item=item)
        conversation.participants.set([self.admin, self.user])
        Message.objects.create(conversation=conversation, sender=self.user, content='oi')
        self.report = Report.objects.create(
            reporter=self.user, target_type='emprestimo', target_loan=loan,
            reason='Item quebrado', description='Item quebrado',
        )
        self.client.force_login(self.admin)

    def test_report_admin_mark_resolved_action(self):
        response = self.client.post(
            '/admin/reports/report/',
            {'action': 'mark_resolved', '_selected_action': [str(self.report.pk)]},
        )
        self.assertEqual(response.status_code, 302)
        self.report.refresh_from_db()
        self.assertEqual(self.report.status, 'resolved')

    def test_admin_changelists_return_200(self):
        for path in (
            'reports/report', 'loans/loan', 'reviews/review',
            'notifications/notification', 'chat/conversation', 'chat/message',
        ):
            response = self.client.get(f'/admin/{path}/')
            self.assertEqual(response.status_code, 200, path)

    def test_chat_admin_is_read_only(self):
        message = Message.objects.get()
        response = self.client.post(f'/admin/chat/message/{message.pk}/delete/', {'post': 'yes'})
        self.assertEqual(response.status_code, 403)
        self.assertTrue(Message.objects.filter(pk=message.pk).exists())
