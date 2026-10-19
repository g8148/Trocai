import re
from unittest import mock

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core import mail
from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()

# Endereço é obrigatório no cadastro (é dele que sai a geolocalização).
ADDRESS = {
    'zip_code': '89600-000',
    'street': 'Rua Frei Rogério, 100',
    'city': 'Joaçaba',
    'state': 'SC',
}


class AccountsTests(APITestCase):

    def setUp(self):
        # O cadastro dispara a geocodificação (Nominatim) em background;
        # nos testes ela é substituída por um mock para não sair para a rede.
        patcher = mock.patch('accounts.geocoding.geocode_user_async')
        self.geocode = patcher.start()
        self.addCleanup(patcher.stop)

        self.user = User.objects.create_user(
            username='existing',
            email='existing@test.com',
            password='senha123',
            cpf='777.777.777-77',
        )
        self.register_url = '/api/auth/registration/'
        self.login_url = '/api/auth/login/'
        self.me_url = '/api/accounts/me/'

    def test_register_valid_data_returns_201(self):
        data = {
            'username': 'novousuario',
            'email': 'novo@test.com',
            'cpf': '123.456.789-09',
            'first_name': 'Novo',
            'last_name': 'Usuario',
            'password1': 'senha_segura_123',
            'password2': 'senha_segura_123',
            **ADDRESS,
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_register_same_email_prefix_generates_unique_usernames(self):
        # Dois emails com o mesmo prefixo nao podem colidir no username
        # (username e gerado pelo backend, com sufixo unico).
        first = {
            'email': 'joao@gmail.com',
            'cpf': '111.222.333-44',
            'first_name': 'Joao', 'last_name': 'Silva',
            'password1': 'senha123', 'password2': 'senha123',
            **ADDRESS,
        }
        second = {
            'email': 'joao@hotmail.com',
            'cpf': '555.666.777-88',
            'first_name': 'Joao', 'last_name': 'Souza',
            'password1': 'senha123', 'password2': 'senha123',
            **ADDRESS,
        }
        r1 = self.client.post(self.register_url, first, format='json')
        r2 = self.client.post(self.register_url, second, format='json')
        self.assertEqual(r1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(r2.status_code, status.HTTP_201_CREATED)
        u1 = User.objects.get(email='joao@gmail.com')
        u2 = User.objects.get(email='joao@hotmail.com')
        self.assertTrue(u1.username)
        self.assertNotEqual(u1.username, u2.username)

    def test_register_client_username_is_ignored(self):
        # Mesmo que o cliente envie um username ja existente, o cadastro
        # nao deve falhar: o backend gera o seu proprio.
        data = {
            'username': 'existing',  # ja existe no setUp, mas deve ser ignorado
            'email': 'ignora@test.com',
            'cpf': '999.000.111-22',
            'first_name': 'Ignora', 'last_name': 'Username',
            'password1': 'senha123', 'password2': 'senha123',
            **ADDRESS,
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertNotEqual(
            User.objects.get(email='ignora@test.com').username, 'existing'
        )

    def test_register_simple_password_returns_201(self):
        # Senha simples/curta (6 chars, so numeros) deve ser aceita no MVP.
        data = {
            'email': 'simples@test.com',
            'cpf': '222.333.444-55',
            'first_name': 'Senha', 'last_name': 'Simples',
            'password1': '123456', 'password2': '123456',
            **ADDRESS,
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_register_without_address_returns_400(self):
        data = {
            'email': 'semendereco@test.com',
            'cpf': '333.444.555-66',
            'first_name': 'Sem', 'last_name': 'Endereco',
            'password1': 'senha123', 'password2': 'senha123',
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        for field in ('zip_code', 'street', 'city', 'state'):
            self.assertIn(field, response.data)

    def test_register_with_address_triggers_geocoding(self):
        data = {
            'email': 'geo@test.com',
            'cpf': '444.555.666-77',
            'first_name': 'Geo', 'last_name': 'Codificado',
            'password1': 'senha123', 'password2': 'senha123',
            **ADDRESS,
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        user = User.objects.get(email='geo@test.com')
        self.geocode.assert_called_once_with(str(user.pk))

    def test_login_does_not_retrigger_geocoding(self):
        # Usuário com endereço mas sem coordenadas (geocodificação falhou):
        # o save de last_login no login não pode chamar o Nominatim de novo.
        User.objects.filter(pk=self.user.pk).update(city='Joaçaba', state='SC')
        response = self.client.post(
            self.login_url,
            {'email': 'existing@test.com', 'password': 'senha123'},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.geocode.assert_not_called()

    def test_register_duplicate_cpf_returns_400(self):
        data = {
            'username': 'outro',
            'email': 'outro@test.com',
            'cpf': '777.777.777-77',  # CPF já cadastrado no setUp
            'first_name': 'Outro',
            'last_name': 'Usuario',
            'password1': 'senha_segura_123',
            'password2': 'senha_segura_123',
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_register_duplicate_email_returns_400(self):
        data = {
            'username': 'outro2',
            'email': 'existing@test.com',  # email já cadastrado no setUp
            'cpf': '888.888.888-88',
            'first_name': 'Outro',
            'last_name': 'Usuario',
            'password1': 'senha_segura_123',
            'password2': 'senha_segura_123',
        }
        response = self.client.post(self.register_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_valid_credentials_returns_tokens(self):
        data = {'username': 'existing', 'password': 'senha123'}
        response = self.client.post(self.login_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('access', response.data)
        self.assertIn('refresh', response.data)

    def test_login_invalid_credentials_returns_400(self):
        # dj-rest-auth retorna 400 (ValidationError) para credenciais inválidas
        data = {'username': 'existing', 'password': 'senha_errada'}
        response = self.client.post(self.login_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_get_profile_authenticated_returns_200(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['username'], 'existing')
        self.assertIn('cpf', response.data)
        self.assertIn('email_verified', response.data)

    def test_get_profile_unauthenticated_returns_401(self):
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class MeAverageRatingTests(APITestCase):

    def test_me_exposes_average_rating(self):
        from items.models import Category, Item
        from loans.models import Loan
        from reviews.models import Review

        lender = User.objects.create_user(
            username='lm', email='lm@test.com', password='senha123', cpf='141.141.141-41',
        )
        borrower = User.objects.create_user(
            username='bm', email='bm@test.com', password='senha123', cpf='151.151.151-51',
        )
        Category.objects.create(name='Cat M', type='tool')
        item = Item.objects.create(owner=lender, name='Item M', description='x')
        loan = Loan.objects.create(
            item=item, borrower=borrower, lender=lender, status='returned',
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )
        Review.objects.create(
            loan=loan, reviewer=borrower, reviewed_user=lender,
            item_rating=4, user_rating=5,
        )
        self.client.force_authenticate(user=lender)
        response = self.client.get('/api/accounts/me/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['average_rating'], 5.0)


class BadgesTests(APITestCase):
    url = '/api/accounts/me/badges/'

    def setUp(self):
        from items.models import Item
        from loans.models import Loan
        from notifications.models import Notification

        self.lender = User.objects.create_user(
            username='lb', email='lb@test.com', password='senha123', cpf='161.161.161-61',
        )
        self.borrower = User.objects.create_user(
            username='bb', email='bb@test.com', password='senha123', cpf='171.171.171-71',
        )
        item = Item.objects.create(owner=self.lender, name='Item B', description='x')
        Loan.objects.create(
            item=item, borrower=self.borrower, lender=self.lender, status='pending',
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )
        Notification.objects.create(recipient=self.lender, type='loan_request', title='a', message='a')
        Notification.objects.create(
            recipient=self.lender, type='loan_request', title='b', message='b', is_read=True,
        )

    def test_badges_counts_unread_and_pending_returns_200(self):
        self.client.force_authenticate(user=self.lender)
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {'notifications_unread': 1, 'loans_action_needed': 1})

    def test_badges_cancel_only_does_not_count_returns_200(self):
        # O tomador de um pedido pendente só pode cancelar: não é pendência dele.
        self.client.force_authenticate(user=self.borrower)
        response = self.client.get(self.url)
        self.assertEqual(response.data, {'notifications_unread': 0, 'loans_action_needed': 0})

    def _returned_loans(self, n, days_ago):
        from datetime import timedelta

        from django.utils import timezone

        from items.models import Item
        from loans.models import Loan

        returned_at = timezone.now() - timedelta(days=days_ago)
        for i in range(n):
            item = Item.objects.create(owner=self.lender, name=f'Devolvido {days_ago}-{i}', description='x')
            Loan.objects.create(
                item=item, borrower=self.borrower, lender=self.lender, status='returned',
                pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
                actual_return_date=returned_at,
            )

    def test_badges_old_unreviewed_loan_does_not_count_returns_200(self):
        # Avaliação esquecida há mais de 30 dias não deixa o contador aceso para sempre.
        self._returned_loans(1, days_ago=40)
        self._returned_loans(1, days_ago=2)
        self.client.force_authenticate(user=self.borrower)
        self.assertEqual(self.client.get(self.url).data['loans_action_needed'], 1)

    def test_badges_query_count_does_not_grow_with_loans(self):
        from django.db import connection
        from django.test.utils import CaptureQueriesContext

        self.client.force_authenticate(user=self.borrower)
        self._returned_loans(1, days_ago=1)
        with CaptureQueriesContext(connection) as few:
            self.client.get(self.url)
        self._returned_loans(5, days_ago=1)
        with CaptureQueriesContext(connection) as many:
            self.client.get(self.url)
        self.assertEqual(len(few), len(many))

    def test_badges_unauthenticated_returns_401(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class PublicProfileTests(APITestCase):

    def setUp(self):
        patcher = mock.patch('accounts.geocoding.geocode_user_async')
        patcher.start()
        self.addCleanup(patcher.stop)

        from items.models import Item
        from loans.models import Loan

        self.viewer = User.objects.create_user(
            username='viewer', email='viewer@test.com', password='senha123', cpf='202.202.202-02',
        )
        self.other = User.objects.create_user(
            username='other', email='other@test.com', password='senha123', cpf='212.212.212-12',
            first_name='Marina', last_name='Souza', city='Joaçaba', state='SC',
            phone='49999990000', street='Rua X', zip_code='89600-000',
        )
        self.partner = User.objects.create_user(
            username='partner', email='partner@test.com', password='senha123', cpf='222.222.000-22',
        )
        item_other = Item.objects.create(owner=self.other, name='A', description='x')
        item_partner = Item.objects.create(owner=self.partner, name='B', description='x')
        dates = {'pickup_date': '2026-03-01T10:00:00Z', 'expected_return_date': '2026-03-10T10:00:00Z'}
        self.as_lender = Loan.objects.create(
            item=item_other, lender=self.other, borrower=self.partner, status='returned', **dates,
        )
        self.as_borrower = Loan.objects.create(
            item=item_partner, lender=self.partner, borrower=self.other, status='returned', **dates,
        )
        self.url = f'/api/accounts/{self.other.id}/'
        self.client.force_authenticate(user=self.viewer)

    def _review(self, loan, rating, **extra):
        from reviews.models import Review
        return Review.objects.create(
            loan=loan, reviewer=self.partner, reviewed_user=self.other,
            item_rating=5, user_rating=rating, **extra,
        )

    def test_public_profile_hides_sensitive_fields_returns_200(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        data = response.data
        self.assertEqual(set(data), {
            'id', 'first_name', 'last_initial', 'avatar', 'city', 'state', 'date_joined',
            'status', 'lender_rating', 'lender_review_count', 'borrower_rating',
            'borrower_review_count',
        })
        self.assertEqual(data['first_name'], 'Marina')
        self.assertEqual(data['last_initial'], 'S.')
        self.assertIsNone(data['lender_rating'])
        self.assertEqual(data['lender_review_count'], 0)

    def test_public_profile_splits_lender_and_borrower_ratings(self):
        self._review(self.as_lender, 5)
        self._review(self.as_borrower, 3)
        data = self.client.get(self.url).data
        self.assertEqual((data['lender_rating'], data['lender_review_count']), (5.0, 1))
        self.assertEqual((data['borrower_rating'], data['borrower_review_count']), (3.0, 1))

    def test_public_profile_ignores_deleted_reviews(self):
        self._review(self.as_lender, 1, is_deleted=True)
        data = self.client.get(self.url).data
        self.assertIsNone(data['lender_rating'])
        self.assertEqual(data['lender_review_count'], 0)

    def test_public_profile_without_last_name_returns_empty_initial(self):
        data = self.client.get(f'/api/accounts/{self.partner.id}/').data
        self.assertEqual(data['last_initial'], '')


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class PasswordResetTests(APITestCase):

    def setUp(self):
        self.user = User.objects.create_user(
            username='reset', email='reset@test.com', password='senha123', cpf='232.232.232-32',
        )

    def test_password_reset_email_points_to_frontend(self):
        response = self.client.post('/api/auth/password/reset/', {'email': 'reset@test.com'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(mail.outbox), 1)
        prefix = f'{settings.FRONTEND_URL}/reset-password/'
        body = mail.outbox[0].body
        self.assertIn(prefix, body)

        match = re.search(re.escape(prefix) + r'([^/\s]+)/([^/\s]+)', body)
        uid, token = match.group(1), match.group(2)
        response = self.client.post('/api/auth/password/reset/confirm/', {
            'uid': uid, 'token': token,
            'new_password1': 'NovaSenha#2026', 'new_password2': 'NovaSenha#2026',
        })
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('NovaSenha#2026'))


class PasswordChangeTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username='senha', email='senha@test.com', password='SenhaAntiga#1', cpf='123.123.123-12'
        )
        self.client.force_authenticate(user=self.user)

    def test_change_password_without_old_password_returns_400(self):
        response = self.client.post('/api/auth/password/change/', {
            'new_password1': 'NovaSenha#2026', 'new_password2': 'NovaSenha#2026',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('old_password', response.data)

    def test_change_password_with_old_password_returns_200(self):
        response = self.client.post('/api/auth/password/change/', {
            'old_password': 'SenhaAntiga#1',
            'new_password1': 'NovaSenha#2026', 'new_password2': 'NovaSenha#2026',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password('NovaSenha#2026'))
