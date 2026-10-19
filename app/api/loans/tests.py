from datetime import timedelta
from io import StringIO
from unittest import mock

from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from items.models import Category, Item, ItemImage
from chat.models import Conversation
from chat.services import get_or_create_conversation
from loans.models import Loan
from loans.transitions import available_actions
from notifications.models import Notification
from reports.models import Report
from reviews.models import Review

User = get_user_model()


class LoanTestBase(APITestCase):

    def setUp(self):
        self.lender = User.objects.create_user(
            username='lender',
            email='lender@test.com',
            password='senha123',
            cpf='333.333.333-33',
        )
        self.borrower = User.objects.create_user(
            username='borrower',
            email='borrower@test.com',
            password='senha123',
            cpf='444.444.444-44',
        )
        Category.objects.create(name='Ferramentas', type='tool')
        self.item_available = Item.objects.create(
            owner=self.lender,
            name='Furadeira',
            description='Furadeira de impacto',
            availability='available',
        )
        self.item_unavailable = Item.objects.create(
            owner=self.lender,
            name='Serra',
            description='Serra emprestada',
            availability='borrowed',
        )
        self.loan = Loan.objects.create(
            item=self.item_available,
            borrower=self.borrower,
            lender=self.lender,
            status='pending',
            pickup_date='2026-04-10T10:00:00Z',
            expected_return_date='2026-04-20T10:00:00Z',
        )
        self.list_url = '/api/loans/'
        self.approve_url = f'/api/loans/{self.loan.id}/approve/'
        self.reject_url = f'/api/loans/{self.loan.id}/reject/'
        self.cancel_url = f'/api/loans/{self.loan.id}/cancel/'
        self.pickup_url = f'/api/loans/{self.loan.id}/pickup/'
        self.return_url = f'/api/loans/{self.loan.id}/return/'
        self.stranger = User.objects.create_user(
            username='stranger',
            email='stranger@test.com',
            password='senha123',
            cpf='555.555.555-55',
        )


class LoanTests(LoanTestBase):

    def test_create_loan_request_returns_201(self):
        self.client.force_authenticate(user=self.borrower)
        pickup = timezone.now() + timedelta(days=2)
        expected = timezone.now() + timedelta(days=9)
        data = {
            'item': str(self.item_available.id),
            'pickup_date': pickup.isoformat(),
            'expected_return_date': expected.isoformat(),
            'borrower_notes': 'Preciso para reforma',
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['status'], 'pending')
        self.assertEqual(response.data['borrower']['id'], str(self.borrower.id))
        self.assertEqual(response.data['lender']['id'], str(self.lender.id))
        self.assertNotIn('username', response.data['lender'])

    def test_create_loan_missing_return_date_returns_400(self):
        self.client.force_authenticate(user=self.borrower)
        pickup = timezone.now() + timedelta(days=2)
        data = {
            'item': str(self.item_available.id),
            'pickup_date': pickup.isoformat(),
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_loan_invalid_dates_returns_400(self):
        self.client.force_authenticate(user=self.borrower)
        pickup = timezone.now() + timedelta(days=9)
        expected = timezone.now() + timedelta(days=2)
        data = {
            'item': str(self.item_available.id),
            'pickup_date': pickup.isoformat(),
            'expected_return_date': expected.isoformat(),
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_loan_past_pickup_date_returns_400(self):
        self.client.force_authenticate(user=self.borrower)
        pickup = timezone.now() - timedelta(days=1)
        expected = timezone.now() + timedelta(days=5)
        data = {
            'item': str(self.item_available.id),
            'pickup_date': pickup.isoformat(),
            'expected_return_date': expected.isoformat(),
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_loan_unavailable_item_returns_400(self):
        # Requer: colega valida item.availability == 'available' no perform_create
        self.client.force_authenticate(user=self.borrower)
        data = {
            'item': str(self.item_unavailable.id),
            'pickup_date': '2026-05-01T10:00:00Z',
            'expected_return_date': '2026-05-10T10:00:00Z',
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_loan_own_item_returns_400(self):
        # O dono nao pode solicitar emprestimo do proprio item.
        self.client.force_authenticate(user=self.lender)
        pickup = timezone.now() + timedelta(days=2)
        expected = timezone.now() + timedelta(days=9)
        data = {
            'item': str(self.item_available.id),
            'pickup_date': pickup.isoformat(),
            'expected_return_date': expected.isoformat(),
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Loan.objects.filter(borrower=self.lender).count(), 0)

    def test_approve_loan_owner_returns_200(self):
        # Requer: colega implementa LoanApproveView (stub retorna 501)
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.approve_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'approved')

    def test_approve_loan_non_owner_returns_403(self):
        # Requer: colega implementa LoanApproveView (stub retorna 501)
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.approve_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_reject_loan_owner_returns_200(self):
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.reject_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.item_available.refresh_from_db()
        self.assertEqual(self.loan.status, 'rejected')
        self.assertEqual(self.item_available.availability, 'available')

    def test_reject_loan_non_owner_returns_403(self):
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.reject_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_reject_loan_non_pending_returns_400(self):
        self.loan.status = 'approved'
        self.loan.save()
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.reject_url)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_cancel_loan_borrower_returns_200(self):
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.cancel_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.item_available.refresh_from_db()
        self.assertEqual(self.loan.status, 'cancelled')
        self.assertEqual(self.item_available.availability, 'available')

    def test_cancel_loan_non_borrower_returns_403(self):
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.cancel_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_cancel_loan_returned_returns_400(self):
        self.loan.status = 'returned'
        self.loan.save()
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.cancel_url)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_pickup_loan_borrower_returns_200(self):
        self.loan.status = 'approved'
        self.loan.save()
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.pickup_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'in_progress')

    def test_pickup_loan_non_borrower_returns_403(self):
        self.loan.status = 'approved'
        self.loan.save()
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.pickup_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_pickup_loan_not_approved_returns_400(self):
        # loan começa em 'pending' no setUp
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.pickup_url)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_return_item_updates_status(self):
        self.loan.status = 'in_progress'
        self.loan.save()
        self.item_available.availability = 'borrowed'
        self.item_available.save()
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.return_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.item_available.refresh_from_db()
        self.assertEqual(self.loan.status, 'returned')
        self.assertIsNotNone(self.loan.actual_return_date)
        self.assertEqual(self.item_available.availability, 'available')


class LoanTransitionsTests(LoanTestBase):

    def test_available_actions_pending_lender_returns_approve_reject(self):
        self.assertEqual(available_actions(self.loan, self.lender), ['approve', 'reject'])

    def test_available_actions_pending_borrower_returns_cancel(self):
        self.assertEqual(available_actions(self.loan, self.borrower), ['cancel'])

    def test_available_actions_approved_borrower_returns_pickup_cancel(self):
        self.loan.status = 'approved'
        self.assertEqual(available_actions(self.loan, self.borrower), ['pickup', 'cancel'])
        self.assertEqual(available_actions(self.loan, self.lender), [])

    def test_available_actions_in_progress_returns_return_and_dispute(self):
        self.loan.status = 'in_progress'
        self.assertEqual(available_actions(self.loan, self.lender), ['return', 'dispute'])
        self.assertEqual(available_actions(self.loan, self.borrower), ['dispute'])

    def test_available_actions_returned_hides_review_after_reviewing(self):
        self.loan.status = 'returned'
        self.loan.save()
        Review.objects.create(
            loan=self.loan, reviewer=self.borrower, reviewed_user=self.lender,
            item_rating=5, user_rating=5,
        )
        self.assertEqual(available_actions(self.loan, self.borrower), [])
        self.assertEqual(available_actions(self.loan, self.lender), ['review'])

    def test_available_actions_stranger_returns_empty(self):
        self.assertEqual(available_actions(self.loan, self.stranger), [])

    def test_return_from_approved_returns_400(self):
        self.loan.status = 'approved'
        self.loan.save()
        self.client.force_authenticate(user=self.lender)
        self.assertEqual(self.client.post(self.return_url).status_code, status.HTTP_400_BAD_REQUEST)

    def test_return_from_overdue_returns_200(self):
        self.loan.status = 'overdue'
        self.loan.save()
        self.client.force_authenticate(user=self.lender)
        self.assertEqual(self.client.post(self.return_url).status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'returned')

    def test_approve_loan_stranger_returns_404(self):
        self.client.force_authenticate(user=self.stranger)
        for url in (self.approve_url, self.reject_url, self.cancel_url, self.pickup_url, self.return_url):
            self.assertEqual(self.client.post(url).status_code, status.HTTP_404_NOT_FOUND, url)
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'pending')


class LoanConversationTests(LoanTestBase):

    def _post_loan(self):
        self.client.force_authenticate(user=self.borrower)
        pickup = timezone.now() + timedelta(days=2)
        return self.client.post(self.list_url, {
            'item': str(self.item_available.id),
            'pickup_date': pickup.isoformat(),
            'expected_return_date': (pickup + timedelta(days=7)).isoformat(),
        }, format='json')

    def test_create_loan_links_conversation_returns_201(self):
        response = self._post_loan()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIsNotNone(response.data['conversation'])
        conversation = Conversation.objects.get(pk=response.data['conversation'])
        self.assertEqual(set(conversation.participants.all()), {self.borrower, self.lender})
        self.assertEqual(conversation.item, self.item_available)

    def test_create_loan_reuses_existing_conversation(self):
        conv = get_or_create_conversation(self.item_available, self.borrower, self.lender)
        response = self._post_loan()
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(str(response.data['conversation']), str(conv.id))
        self.assertEqual(Conversation.objects.count(), 1)

    def test_second_request_after_cancel_reuses_conversation(self):
        first = self._post_loan()
        self.client.post(f"/api/loans/{first.data['id']}/cancel/")
        second = self._post_loan()
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.data['conversation'], first.data['conversation'])
        self.assertEqual(Conversation.objects.count(), 1)

    def test_loan_detail_exposes_actions_and_role(self):
        self.client.force_authenticate(user=self.lender)
        data = self.client.get(f'/api/loans/{self.loan.id}/').data
        self.assertEqual(data['available_actions'], ['approve', 'reject'])
        self.assertEqual(data['my_role'], 'lender')

    def test_loan_list_query_count_does_not_grow_with_loans(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        self.client.force_authenticate(user=self.borrower)
        with CaptureQueriesContext(connection) as few:
            self.client.get(self.list_url)
        for _ in range(4):
            Loan.objects.create(
                item=self.item_available, borrower=self.borrower, lender=self.lender,
                status='returned', pickup_date='2026-04-10T10:00:00Z',
                expected_return_date='2026-04-20T10:00:00Z',
            )
        with CaptureQueriesContext(connection) as many:
            self.client.get(self.list_url)
        self.assertEqual(len(few), len(many))

    def test_loan_detail_stranger_returns_404(self):
        self.client.force_authenticate(user=self.stranger)
        response = self.client.get(f'/api/loans/{self.loan.id}/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class LoanDeadlineTests(LoanTestBase):

    def setUp(self):
        super().setUp()
        self.now = timezone.now()
        patcher = mock.patch('django.utils.timezone.now', return_value=self.now)
        patcher.start()
        self.addCleanup(patcher.stop)

    def _set(self, loan_status, due_in):
        self.loan.status = loan_status
        self.loan.expected_return_date = self.now + due_in
        self.loan.save()

    def _run(self, times=1):
        for _ in range(times):
            call_command('process_loan_deadlines', stdout=StringIO())

    def test_deadlines_sends_reminder_once(self):
        self._set('in_progress', timedelta(hours=20))
        self._run(times=2)
        self.assertEqual(
            Notification.objects.filter(type='return_reminder', recipient=self.borrower).count(), 1
        )
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'in_progress')
        self.assertIsNotNone(self.loan.reminder_sent_at)

    def test_deadlines_no_reminder_when_far(self):
        self._set('in_progress', timedelta(days=3))
        self._run()
        self.assertEqual(Notification.objects.count(), 0)

    def test_deadlines_marks_overdue_and_notifies_both(self):
        self._set('in_progress', -timedelta(hours=1))
        self._run()
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'overdue')
        overdue = Notification.objects.filter(type='return_overdue')
        self.assertEqual({n.recipient for n in overdue}, {self.borrower, self.lender})
        self.assertEqual(overdue.count(), 2)

    def test_deadlines_is_idempotent_for_overdue(self):
        self._set('in_progress', -timedelta(hours=1))
        self._run(times=2)
        self.assertEqual(Notification.objects.filter(type='return_overdue').count(), 2)

    def test_deadlines_ignores_returned_and_cancelled(self):
        for loan_status in ('returned', 'cancelled'):
            self._set(loan_status, -timedelta(hours=1))
            self._run()
            self.loan.refresh_from_db()
            self.assertEqual(self.loan.status, loan_status)
        self.assertEqual(Notification.objects.count(), 0)

    def test_deadlines_expires_unpicked_approved_loan(self):
        # Aceito e nunca retirado: passou a data de devolução, o pedido expira
        # e o item volta a receber pedidos.
        self._set('approved', -timedelta(hours=1))
        self.item_available.availability = 'reserved'
        self.item_available.save()

        self._run(times=2)

        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'cancelled')
        expired = Notification.objects.filter(type='system', title='Pedido expirado')
        self.assertEqual({n.recipient for n in expired}, {self.borrower, self.lender})
        self.assertEqual(expired.count(), 2)
        self.item_available.refresh_from_db()
        self.assertEqual(self.item_available.availability, 'available')

    def test_deadlines_marks_item_borrowed_when_pickup_due(self):
        self.loan.status = 'approved'
        self.loan.pickup_date = self.now - timedelta(hours=1)
        self.loan.expected_return_date = self.now + timedelta(days=2)
        self.loan.save()
        self.item_available.availability = 'reserved'
        self.item_available.save()

        self._run()

        self.item_available.refresh_from_db()
        self.assertEqual(self.item_available.availability, 'borrowed')
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'approved')

    def test_deadlines_prints_counts(self):
        self._set('in_progress', -timedelta(hours=1))
        out = StringIO()
        call_command('process_loan_deadlines', stdout=out)
        self.assertIn('lembretes=0 atrasos=1', out.getvalue())


class LoanDisputeTests(LoanTestBase):

    def setUp(self):
        super().setUp()
        self.dispute_url = f'/api/loans/{self.loan.id}/dispute/'
        self.loan.status = 'in_progress'
        self.loan.save()

    def test_dispute_in_progress_creates_report_returns_200(self):
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.dispute_url, {'reason': 'Item veio quebrado'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'disputed')
        report = Report.objects.get()
        self.assertEqual(report.target_loan, self.loan)
        self.assertEqual(report.target_type, 'emprestimo')
        self.assertEqual(report.reporter, self.borrower)
        self.assertEqual(report.reason, 'Item veio quebrado')
        notification = Notification.objects.get(type='system')
        self.assertEqual(notification.recipient, self.lender)
        self.assertEqual(notification.title, 'Empréstimo em disputa')

    def test_dispute_overdue_by_lender_returns_200(self):
        self.loan.status = 'overdue'
        self.loan.save()
        self.client.force_authenticate(user=self.lender)
        response = self.client.post(self.dispute_url, {'reason': 'Não devolveu'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(Notification.objects.get(type='system').recipient, self.borrower)

    def test_dispute_pending_returns_400(self):
        self.loan.status = 'pending'
        self.loan.save()
        self.client.force_authenticate(user=self.borrower)
        response = self.client.post(self.dispute_url, {'reason': 'x'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(Report.objects.count(), 0)

    def test_dispute_without_reason_returns_400(self):
        self.client.force_authenticate(user=self.borrower)
        for body in ({}, {'reason': '   '}):
            response = self.client.post(self.dispute_url, body, format='json')
            self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.loan.refresh_from_db()
        self.assertEqual(self.loan.status, 'in_progress')

    def test_dispute_stranger_returns_404(self):
        self.client.force_authenticate(user=self.stranger)
        response = self.client.post(self.dispute_url, {'reason': 'x'}, format='json')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class LoanSchemaTests(LoanTestBase):

    def test_schema_documents_new_endpoints(self):
        from drf_spectacular.generators import SchemaGenerator
        schema = SchemaGenerator().get_schema(request=None, public=True)
        dispute = schema['paths']['/api/loans/{id}/dispute/']['post']
        components = schema['components']['schemas']
        self.assertIn('LoanDisputeRequest', str(dispute['requestBody']))
        self.assertIn('reason', components['LoanDisputeRequest']['properties'])
        badges = schema['paths']['/api/accounts/me/badges/']['get']
        self.assertIn('UserBadges', str(badges['responses']))
        self.assertIn('loans_action_needed', components['UserBadges']['properties'])


class LoanReservationTests(LoanTestBase):
    """Reserva por período: pedir um item já emprestado para datas livres."""

    def setUp(self):
        super().setUp()
        self.loan.delete()
        now = timezone.now()
        self.current = Loan.objects.create(
            item=self.item_available, borrower=self.stranger, lender=self.lender,
            status='approved', pickup_date=now + timedelta(days=2),
            expected_return_date=now + timedelta(days=9),
        )
        Item.objects.filter(pk=self.item_available.pk).update(availability='borrowed')
        self.client.force_authenticate(user=self.borrower)

    def _request(self, item, start, end):
        now = timezone.now()
        return self.client.post(self.list_url, {
            'item': str(item.id),
            'pickup_date': (now + timedelta(days=start)).isoformat(),
            'expected_return_date': (now + timedelta(days=end)).isoformat(),
        }, format='json')

    def test_create_loan_reservation_without_overlap_returns_201(self):
        response = self._request(self.item_available, 12, 15)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.item_available.refresh_from_db()
        self.assertEqual(self.item_available.availability, 'borrowed')

    def test_create_loan_reservation_overlap_returns_400(self):
        response = self._request(self.item_available, 5, 11)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Este item já está reservado nessas datas.', str(response.data))

    def test_create_loan_borrowed_item_without_reservation_returns_400(self):
        Item.objects.filter(pk=self.item_available.pk).update(allow_reservation=False)

        response = self._request(self.item_available, 12, 15)

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('Item não disponível', str(response.data))

    def test_create_loan_available_item_marks_reserved_returns_201(self):
        response = self._request(self.item_unavailable_free(), 2, 4)

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Item.objects.get(pk=response.data['item']).availability, 'reserved')

    def item_unavailable_free(self):
        return Item.objects.create(owner=self.lender, name='Escada', description='x')

    def test_cancel_with_other_open_loan_keeps_item_reserved(self):
        item = self.item_unavailable_free()
        first = self._request(item, 2, 4).data['id']
        self.client.force_authenticate(user=self.stranger)
        self._request(item, 6, 8)
        self.client.force_authenticate(user=self.borrower)

        response = self.client.post(f'/api/loans/{first}/cancel/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        item.refresh_from_db()
        self.assertEqual(item.availability, 'reserved')

    def test_return_with_reservation_waiting_keeps_item_reserved(self):
        self._request(self.item_available, 12, 15)
        Loan.objects.filter(pk=self.current.pk).update(status='in_progress')
        self.client.force_authenticate(user=self.lender)

        response = self.client.post(f'/api/loans/{self.current.id}/return/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.item_available.refresh_from_db()
        self.assertEqual(self.item_available.availability, 'reserved')

    def test_reject_last_open_loan_frees_item(self):
        item = self.item_unavailable_free()
        loan_id = self._request(item, 2, 4).data['id']
        self.client.force_authenticate(user=self.lender)

        self.client.post(f'/api/loans/{loan_id}/reject/')

        item.refresh_from_db()
        self.assertEqual(item.availability, 'available')

    def test_loan_exposes_item_cover(self):
        ItemImage.objects.create(item=self.item_available, image='https://exemplo.com/capa.png', is_cover=True)

        response = self.client.get(f'/api/loans/{self.current.id}/')
        self.client.force_authenticate(user=self.stranger)
        response = self.client.get(f'/api/loans/{self.current.id}/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['item_cover'], 'https://exemplo.com/capa.png')
        self.assertEqual(str(response.data['item_owner_id']), str(self.lender.id))


class LoanReviewFixesTests(LoanTestBase):
    """Correções da revisão final: datas com item ainda fora e avisos de pedido."""

    def test_create_loan_while_overdue_loan_still_out_returns_400(self):
        now = timezone.now()
        Loan.objects.filter(pk=self.loan.pk).update(
            status='overdue', pickup_date=now - timedelta(days=10), expected_return_date=now - timedelta(days=2)
        )
        Item.objects.filter(pk=self.item_available.pk).update(availability='borrowed')
        self.client.force_authenticate(user=self.stranger)

        response = self.client.post(self.list_url, {
            'item': str(self.item_available.id),
            'pickup_date': (now + timedelta(days=1)).isoformat(),
            'expected_return_date': (now + timedelta(days=3)).isoformat(),
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def _request_notification(self):
        return Notification.objects.create(
            recipient=self.lender, type='loan_request', title='Nova solicitação', message='x',
            related_object_type='loan', related_object_id=self.loan.id,
        )

    def test_approve_marks_request_notification_read_returns_200(self):
        notification = self._request_notification()
        self.client.force_authenticate(user=self.lender)

        response = self.client.post(self.approve_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        notification.refresh_from_db()
        self.assertTrue(notification.is_read)

    def test_reject_marks_request_notification_read_returns_200(self):
        notification = self._request_notification()
        self.client.force_authenticate(user=self.lender)

        self.client.post(self.reject_url)

        notification.refresh_from_db()
        self.assertTrue(notification.is_read)

    def test_cancel_marks_request_read_and_notifies_without_request_type(self):
        notification = self._request_notification()
        self.client.force_authenticate(user=self.borrower)

        response = self.client.post(self.cancel_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        notification.refresh_from_db()
        self.assertTrue(notification.is_read)
        # O aviso de cancelamento não pode parecer um pedido a responder.
        self.assertFalse(
            Notification.objects.filter(recipient=self.lender, type='loan_request', is_read=False).exists()
        )


class LoanAvailabilitySyncTests(LoanTestBase):
    def _future_pending(self, borrower=None, days=10):
        start = timezone.now() + timedelta(days=days)
        return Loan.objects.create(
            item=self.item_available, borrower=borrower or self.borrower,
            lender=self.lender, status='pending',
            pickup_date=start, expected_return_date=start + timedelta(days=2),
        )

    def _availability(self):
        self.item_available.refresh_from_db()
        return self.item_available.availability

    def test_approve_future_reservation_keeps_item_reserved_returns_200(self):
        self.loan.delete()
        future = self._future_pending()
        self.client.force_authenticate(user=self.lender)

        response = self.client.post(f'/api/loans/{future.id}/approve/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._availability(), 'reserved')

    def test_approve_due_pickup_marks_item_borrowed_returns_200(self):
        self.client.force_authenticate(user=self.lender)

        response = self.client.post(self.approve_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._availability(), 'borrowed')

    def test_pickup_future_reservation_marks_item_borrowed_returns_200(self):
        self.loan.delete()
        future = self._future_pending()
        Loan.objects.filter(pk=future.pk).update(status='approved')
        self.client.force_authenticate(user=self.borrower)

        response = self.client.post(f'/api/loans/{future.id}/pickup/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(self._availability(), 'borrowed')

    def test_sync_item_availability_locks_item_row(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        if not connection.features.has_select_for_update:
            self.skipTest('Banco sem SELECT ... FOR UPDATE (rodar em Postgres).')
        self.client.force_authenticate(user=self.lender)

        with CaptureQueriesContext(connection) as queries:
            self.client.post(f'/api/loans/{self.loan.id}/reject/')

        locked = [
            q['sql'] for q in queries.captured_queries
            if 'FOR NO KEY UPDATE' in q['sql'] and '"items_item"' in q['sql'].split('FROM')[1]
        ]
        self.assertTrue(locked)


class ItemBookedRangesTests(LoanTestBase):
    def test_item_detail_lists_booked_ranges_returns_200(self):
        other = User.objects.create_user(
            username='terceiro', email='t@test.com', password='senha123', cpf='777.777.777-71',
        )
        Loan.objects.create(
            item=self.item_available, borrower=other, lender=self.lender, status='cancelled',
            pickup_date='2026-05-01T10:00:00Z', expected_return_date='2026-05-03T10:00:00Z',
        )
        Loan.objects.filter(pk=self.loan.pk).update(
            pickup_date='2099-04-10T10:00:00Z', expected_return_date='2099-04-20T10:00:00Z',
        )
        self.client.force_authenticate(user=other)

        response = self.client.get(f'/api/items/{self.item_available.id}/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data['booked_ranges']), 1)
        booked = response.data['booked_ranges'][0]
        self.assertEqual(set(booked), {'start', 'end'})
        self.assertTrue(booked['start'].startswith('2099-04-10'))
        self.assertTrue(booked['end'].startswith('2099-04-20'))

    def test_item_detail_overdue_loan_is_open_ended(self):
        Loan.objects.filter(pk=self.loan.pk).update(status='overdue')
        self.client.force_authenticate(user=self.borrower)

        response = self.client.get(f'/api/items/{self.item_available.id}/')

        self.assertIsNone(response.data['booked_ranges'][0]['end'])

    def test_item_list_omits_booked_ranges(self):
        self.client.force_authenticate(user=self.borrower)
        response = self.client.get('/api/items/')
        self.assertNotIn('booked_ranges', response.data['results'][0])



class StaleApprovedLoanTests(LoanTestBase):
    def test_create_loan_after_stale_approved_loan_returns_201(self):
        # Aceito, nunca retirado e com a data já passada: não ocupa o futuro.
        past = timezone.now() - timedelta(days=3)
        Loan.objects.filter(pk=self.loan.pk).update(
            status='approved', pickup_date=past, expected_return_date=past + timedelta(days=1),
        )
        other = User.objects.create_user(
            username='outro2', email='o2@test.com', password='senha123', cpf='777.777.777-72',
        )
        self.client.force_authenticate(user=other)
        start = timezone.now() + timedelta(days=2)

        response = self.client.post('/api/loans/', {
            'item': str(self.item_available.id),
            'pickup_date': start.isoformat(),
            'expected_return_date': (start + timedelta(days=1)).isoformat(),
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.data)

    def test_booked_ranges_skip_past_and_stale_approved(self):
        past = timezone.now() - timedelta(days=3)
        Loan.objects.filter(pk=self.loan.pk).update(
            status='approved', pickup_date=past, expected_return_date=past + timedelta(days=1),
        )
        self.client.force_authenticate(user=self.borrower)

        response = self.client.get(f'/api/items/{self.item_available.id}/')

        self.assertEqual(response.data['booked_ranges'], [])

    def test_sync_item_availability_skips_save_when_unchanged(self):
        from loans.views import sync_item_availability

        Item.objects.filter(pk=self.item_available.pk).update(availability='reserved')
        self.item_available.refresh_from_db()
        before = self.item_available.updated_at

        sync_item_availability(self.item_available)

        self.item_available.refresh_from_db()
        self.assertEqual(self.item_available.updated_at, before)
