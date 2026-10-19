import io
import shutil
import tempfile

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework import status
from rest_framework.test import APITestCase

from items.models import Category, Item, SubCategory
from loans.models import Loan
from reviews.models import Review

User = get_user_model()


def _make_image_file(name="foto.png"):
    buffer = io.BytesIO()
    Image.new("RGB", (10, 10), color="red").save(buffer, format="PNG")
    buffer.seek(0)
    return SimpleUploadedFile(name, buffer.read(), content_type="image/png")


class ItemTests(APITestCase):

    def setUp(self):
        self.user1 = User.objects.create_user(
            username='owner',
            email='owner@test.com',
            password='senha123',
            cpf='111.111.111-11',
        )
        self.user2 = User.objects.create_user(
            username='outro',
            email='outro@test.com',
            password='senha123',
            cpf='222.222.222-22',
        )
        category = Category.objects.create(name='Ferramentas', type='tool')
        self.subcategory = SubCategory.objects.create(
            category=category, name='Elétricas'
        )
        self.item = Item.objects.create(
            owner=self.user1,
            name='Furadeira',
            description='Furadeira de impacto 600W',
            subcategory=self.subcategory,
        )
        self.list_url = '/api/items/'
        self.detail_url = f'/api/items/{self.item.id}/'

    def test_list_items_returns_200(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn('results', response.data)  # resposta paginada

    def test_create_item_authenticated_returns_201(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            'name': 'Serra Circular',
            'description': 'Serra de bancada 1200W',
            'subcategory': str(self.subcategory.id),
            'segregation': 'hobby',
            'condition': 'good',
        }
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['name'], 'Serra Circular')
        # Dados públicos do dono: sem username (é o começo do e-mail).
        self.assertNotIn('username', response.data['owner'])

    def test_create_item_unauthenticated_returns_401(self):
        data = {'name': 'Serra', 'description': 'Desc'}
        response = self.client.post(self.list_url, data, format='json')
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_update_item_owner_returns_200(self):
        # Requer: colega implementa IsOwnerOrReadOnly na ItemDetailView
        self.client.force_authenticate(user=self.user1)
        response = self.client.patch(
            self.detail_url, {'name': 'Furadeira Atualizada'}, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['name'], 'Furadeira Atualizada')

    def test_update_item_non_owner_returns_403(self):
        # Requer: colega implementa IsOwnerOrReadOnly na ItemDetailView
        self.client.force_authenticate(user=self.user2)
        response = self.client.patch(
            self.detail_url, {'name': 'Hack'}, format='json'
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_delete_item_owner_returns_204(self):
        # Requer: colega implementa IsOwnerOrReadOnly na ItemDetailView
        self.client.force_authenticate(user=self.user1)
        response = self.client.delete(self.detail_url)
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)


_TEMP_MEDIA = tempfile.mkdtemp()


@override_settings(MEDIA_ROOT=_TEMP_MEDIA)
class ItemImageUploadTests(APITestCase):

    @classmethod
    def tearDownClass(cls):
        shutil.rmtree(_TEMP_MEDIA, ignore_errors=True)
        super().tearDownClass()

    def setUp(self):
        self.user = User.objects.create_user(
            username='dono',
            email='dono@test.com',
            password='senha123',
            cpf='333.333.333-33',
        )
        self.upload_url = '/api/items/images/upload/'

    def test_upload_image_authenticated_returns_201(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.post(
            self.upload_url,
            {'file': _make_image_file()},
            format='multipart',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertIn('url', response.data)
        # URL absoluta para passar na validacao de image_urls do ItemSerializer
        self.assertTrue(response.data['url'].startswith('http'))
        self.assertIn('/media/', response.data['url'])

    def test_upload_image_unauthenticated_returns_401(self):
        response = self.client.post(
            self.upload_url,
            {'file': _make_image_file()},
            format='multipart',
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_upload_non_image_returns_400(self):
        self.client.force_authenticate(user=self.user)
        not_an_image = SimpleUploadedFile(
            'arquivo.txt', b'isto nao e uma imagem', content_type='text/plain'
        )
        response = self.client.post(
            self.upload_url,
            {'file': not_an_image},
            format='multipart',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class ItemRatingAggregateTests(APITestCase):

    def setUp(self):
        from loans.models import Loan
        from reviews.models import Review

        self.lender = User.objects.create_user(
            username='lr', email='lr@test.com', password='senha123', cpf='121.121.121-21',
        )
        self.borrower = User.objects.create_user(
            username='br', email='br@test.com', password='senha123', cpf='131.131.131-31',
        )
        self.item = Item.objects.create(owner=self.lender, name='Plaina', description='x')
        loan = Loan.objects.create(
            item=self.item, borrower=self.borrower, lender=self.lender, status='returned',
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )
        Review.objects.create(
            loan=loan, reviewer=self.borrower, reviewed_user=self.lender,
            item_rating=4, user_rating=5,
        )
        Review.objects.create(
            loan=loan, reviewer=self.lender, reviewed_user=self.borrower,
            item_rating=2, user_rating=5,
        )

    def test_item_detail_exposes_average_rating_and_count(self):
        # Só a nota do tomador conta: a nota 2 que o dono deu ao próprio
        # item fica de fora da média e da contagem.
        self.client.force_authenticate(user=self.borrower)
        response = self.client.get(f'/api/items/{self.item.id}/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['average_rating'], 4.0)
        self.assertEqual(response.data['review_count'], 1)

    def test_item_without_reviews_has_null_rating(self):
        item2 = Item.objects.create(owner=self.lender, name='Lixadeira', description='x')
        self.client.force_authenticate(user=self.borrower)
        response = self.client.get(f'/api/items/{item2.id}/')
        self.assertIsNone(response.data['average_rating'])
        self.assertEqual(response.data['review_count'], 0)


# Coordenadas reais do meio-oeste catarinense, a partir de Joaçaba.
JOACABA = (-27.1775, -51.5047)
HERVAL_DOESTE = (-27.1903, -51.4944)  # ~1,7 km
LUZERNA = (-27.1300, -51.4680)  # ~6,1 km
CHAPECO = (-27.1004, -52.6152)  # ~110 km


class ItemNearbyTests(APITestCase):
    """Contrato de GET /api/items/?nearby=1 (ranking por proximidade e reputação)."""

    def setUp(self):
        category = Category.objects.create(name='Ferramentas', type='tool')
        self.subcategory = SubCategory.objects.create(category=category, name='Elétricas')
        self.me = self._user('eu', JOACABA)
        self.client.force_authenticate(user=self.me)

    def _user(self, name, coords, radius=5):
        user = User.objects.create_user(
            username=name, email=f'{name}@test.com', password='senha123',
            cpf=f'{len(User.objects.all()):03d}.111.111-11',
        )
        # update() não dispara os signals de geocodificação.
        fields = {'search_radius_km': radius}
        if coords:
            fields.update(latitude=coords[0], longitude=coords[1])
        User.objects.filter(pk=user.pk).update(**fields)
        user.refresh_from_db()
        return user

    def _item(self, owner, name):
        return Item.objects.create(
            owner=owner, name=name, description='x', subcategory=self.subcategory,
        )

    def _review(self, item, item_rating, user_rating):
        borrower = self._user(f'tomador{Loan.objects.count()}', None)
        loan = Loan.objects.create(
            item=item, borrower=borrower, lender=item.owner, status='returned',
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )
        Review.objects.create(
            loan=loan, reviewer=borrower, reviewed_user=item.owner,
            item_rating=item_rating, user_rating=user_rating,
        )

    def _nearby(self):
        response = self.client.get('/api/items/?nearby=1')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data['results']

    def test_nearby_items_inside_radius_come_before_items_outside(self):
        self._item(self._user('chapeco', CHAPECO), 'Longe')
        self._item(self._user('luzerna', LUZERNA), 'Fora do raio')
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')

        results = self._nearby()

        self.assertEqual([r['name'] for r in results], ['Perto', 'Fora do raio', 'Longe'])
        self.assertEqual([r['within_radius'] for r in results], [True, False, False])

    def test_nearby_returns_distance_km(self):
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')
        self._item(self._user('chapeco', CHAPECO), 'Longe')

        distances = {r['name']: r['distance_km'] for r in self._nearby()}

        self.assertAlmostEqual(distances['Perto'], 1.7, delta=0.6)
        self.assertAlmostEqual(distances['Longe'], 110, delta=5)

    def test_nearby_distance_is_coarse(self):
        # Distância exata permitiria triangular o endereço do dono.
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')
        self._item(self._user('chapeco', CHAPECO), 'Longe')

        for result in self._nearby():
            self.assertGreaterEqual(result['distance_km'], 0.5)
            self.assertEqual(result['distance_km'] % 0.5, 0)

    def test_nearby_owners_in_same_grid_cell_share_distance(self):
        self._item(self._user('vizinho_a', (-27.1702, -51.5052)), 'A')
        self._item(self._user('vizinho_b', (-27.1748, -51.5052)), 'B')

        distances = {r['name']: r['distance_km'] for r in self._nearby()}

        self.assertEqual(distances['A'], distances['B'])

    def test_list_items_filters_by_category_returns_200(self):
        other_category = Category.objects.create(name='Jardinagem', type='tool')
        garden = SubCategory.objects.create(category=other_category, name='Roçadeira')
        owner = self._user('herval', HERVAL_DOESTE)
        self._item(owner, 'Furadeira')
        Item.objects.create(owner=owner, name='Roçadeira', description='x', subcategory=garden)

        by_category = self.client.get(f'/api/items/?category={other_category.id}')
        by_subcategory = self.client.get(f'/api/items/?subcategory={self.subcategory.id}')

        self.assertEqual(by_category.status_code, status.HTTP_200_OK)
        self.assertEqual([r['name'] for r in by_category.data['results']], ['Roçadeira'])
        self.assertEqual([r['name'] for r in by_subcategory.data['results']], ['Furadeira'])

    def test_list_items_within_only_returns_items_in_radius(self):
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')
        self._item(self._user('chapeco', CHAPECO), 'Longe')

        response = self.client.get('/api/items/?nearby=1&within=1')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([r['name'] for r in response.data['results']], ['Perto'])

    def test_item_detail_has_coarse_distance_returns_200(self):
        owner = self._user('herval', HERVAL_DOESTE)
        User.objects.filter(pk=owner.pk).update(last_name='Silva', city='Herval d\'Oeste')
        item = self._item(owner, 'Perto')

        response = self.client.get(f'/api/items/{item.id}/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        listed = {r['id']: r for r in self._nearby()}[str(item.id)]
        self.assertEqual(response.data['distance_km'], listed['distance_km'])
        self.assertTrue(response.data['within_radius'])
        self.assertEqual(response.data['owner']['last_initial'], 'S')
        self.assertEqual(response.data['owner']['city'], "Herval d'Oeste")
        self.assertNotIn('last_name', response.data['owner'])

    def test_item_detail_without_my_location_has_no_distance_returns_200(self):
        item = self._item(self._user('herval', HERVAL_DOESTE), 'Perto')
        self._update_me(latitude=None, longitude=None)

        response = self.client.get(f'/api/items/{item.id}/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIsNone(response.data['distance_km'])
        self.assertIsNone(response.data['within_radius'])

    def test_nearby_nothing_in_radius_returns_closest_outside_radius(self):
        self._item(self._user('chapeco', CHAPECO), 'Longe')
        self._item(self._user('luzerna', LUZERNA), 'Menos longe')

        results = self._nearby()

        self.assertEqual([r['name'] for r in results], ['Menos longe', 'Longe'])
        self.assertFalse(any(r['within_radius'] for r in results))

    def _update_me(self, **fields):
        User.objects.filter(pk=self.me.pk).update(**fields)
        self.me.refresh_from_db()

    def test_nearby_respects_user_search_radius(self):
        self._item(self._user('luzerna', LUZERNA), 'Luzerna')
        self._update_me(search_radius_km=10)

        self.assertTrue(self._nearby()[0]['within_radius'])

    def test_nearby_excludes_owners_without_coordinates(self):
        self._item(self._user('semcoords', None), 'Sem coordenadas')
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')

        self.assertEqual([r['name'] for r in self._nearby()], ['Perto'])

    def test_nearby_excludes_own_items(self):
        self._item(self.me, 'Meu item')
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')

        self.assertEqual([r['name'] for r in self._nearby()], ['Perto'])

    def test_nearby_well_rated_item_beats_closer_badly_rated_item(self):
        ruim = self._item(self._user('herval', HERVAL_DOESTE), 'Perto e mal avaliado')
        bom = self._item(self._user('vizinho', (-27.2100, -51.5047)), 'Mais longe e bem avaliado')
        for _ in range(5):
            self._review(ruim, item_rating=1, user_rating=1)
            self._review(bom, item_rating=5, user_rating=5)

        names = [r['name'] for r in self._nearby()]

        self.assertEqual(names, ['Mais longe e bem avaliado', 'Perto e mal avaliado'])

    def test_nearby_user_without_coordinates_gets_default_order(self):
        self._update_me(latitude=None, longitude=None)
        self._item(self._user('chapeco', CHAPECO), 'Longe')

        results = self._nearby()

        self.assertEqual([r['name'] for r in results], ['Longe'])
        self.assertIsNone(results[0]['distance_km'])
        self.assertIsNone(results[0]['within_radius'])

    def test_list_without_nearby_has_null_distance(self):
        self._item(self._user('herval', HERVAL_DOESTE), 'Perto')

        response = self.client.get('/api/items/')

        self.assertIsNone(response.data['results'][0]['distance_km'])


class ItemPauseTests(APITestCase):

    def setUp(self):
        self.owner = User.objects.create_user(
            username='pause_owner', email='po@test.com', password='senha123', cpf='181.181.181-81',
        )
        self.other = User.objects.create_user(
            username='pause_other', email='pt@test.com', password='senha123', cpf='191.191.191-91',
        )
        self.item = Item.objects.create(owner=self.owner, name='Lixadeira', description='x')
        self.detail_url = f'/api/items/{self.item.id}/'

    def _pause(self, value=False):
        self.client.force_authenticate(user=self.owner)
        return self.client.patch(self.detail_url, {'is_active': value}, format='json')

    def _open_loan(self, loan_status):
        Loan.objects.create(
            item=self.item, borrower=self.other, lender=self.owner, status=loan_status,
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )

    def test_pause_item_owner_returns_200(self):
        response = self._pause()
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.item.refresh_from_db()
        self.assertFalse(self.item.is_active)
        self.assertEqual(self.item.availability, 'unavailable')

    def test_reactivate_item_owner_returns_200(self):
        self._pause()
        response = self._pause(True)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.item.refresh_from_db()
        self.assertTrue(self.item.is_active)
        self.assertEqual(self.item.availability, 'available')

    def test_pause_item_non_owner_returns_403(self):
        self.client.force_authenticate(user=self.other)
        response = self.client.patch(self.detail_url, {'is_active': False}, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_pause_item_with_approved_loan_returns_400(self):
        self._open_loan('approved')
        response = self._pause()
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            response.data['is_active'][0],
            'Este item tem um empréstimo em aberto. Conclua ou cancele antes de pausar.',
        )
        self.item.refresh_from_db()
        self.assertTrue(self.item.is_active)

    def test_pause_item_with_overdue_loan_returns_400(self):
        for loan_status in ('pending', 'in_progress', 'overdue'):
            Loan.objects.all().delete()
            self._open_loan(loan_status)
            self.assertEqual(self._pause().status_code, status.HTTP_400_BAD_REQUEST, loan_status)

    def test_pause_item_with_disputed_loan_returns_400(self):
        self._open_loan('disputed')
        self.assertEqual(self._pause().status_code, status.HTTP_400_BAD_REQUEST)

    def test_pause_item_with_closed_loan_returns_200(self):
        self._open_loan('returned')
        self.assertEqual(self._pause().status_code, status.HTTP_200_OK)

    def test_paused_item_hidden_from_list_but_in_owner_me(self):
        self._pause()
        self.client.force_authenticate(user=self.other)
        ids = [r['id'] for r in self.client.get('/api/items/').data['results']]
        self.assertNotIn(str(self.item.id), ids)
        ids = [r['id'] for r in self.client.get(f'/api/items/?owner={self.owner.id}').data['results']]
        self.assertNotIn(str(self.item.id), ids)
        self.client.force_authenticate(user=self.owner)
        ids = [r['id'] for r in self.client.get('/api/items/?owner=me').data['results']]
        self.assertIn(str(self.item.id), ids)

    def test_create_item_paused_is_unavailable_returns_201(self):
        self.client.force_authenticate(user=self.owner)
        response = self.client.post(
            '/api/items/', {'name': 'Escada', 'description': 'x', 'is_active': False}, format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        item = Item.objects.get(pk=response.data['id'])
        self.assertFalse(item.is_active)
        self.assertEqual(item.availability, 'unavailable')

    def test_paused_item_detail_non_owner_returns_404(self):
        self._pause()
        self.assertEqual(self.client.get(self.detail_url).status_code, status.HTTP_200_OK)
        self.client.force_authenticate(user=self.other)
        self.assertEqual(self.client.get(self.detail_url).status_code, status.HTTP_404_NOT_FOUND)


class SeedDemoTests(APITestCase):
    def test_seed_demo_is_idempotent(self):
        from io import StringIO

        from django.core.management import call_command

        with override_settings(DEBUG=True):
            call_command('seed_demo', stdout=StringIO())
            counts = (User.objects.count(), Item.objects.count(), Loan.objects.count())
            call_command('seed_demo', stdout=StringIO())

        self.assertEqual((User.objects.count(), Item.objects.count(), Loan.objects.count()), counts)
        self.assertEqual(counts[0], 4)
        self.assertEqual(counts[1], 12)
        statuses = set(Loan.objects.values_list('status', flat=True))
        self.assertTrue({'pending', 'approved', 'in_progress', 'returned', 'overdue'} <= statuses)
        self.assertTrue(User.objects.get(email='ana@demo.trocai').check_password('Trocai#2026'))

    def test_seed_demo_only_pending_review_is_anas(self):
        # Trocas antigas já avaliadas pelos dois: o demo só pede uma avaliação,
        # a da Ana, para mostrar esse passo.
        from io import StringIO

        from django.core.management import call_command

        with override_settings(DEBUG=True):
            call_command('seed_demo', stdout=StringIO())

        missing = set()
        for loan in Loan.objects.filter(status='returned').select_related('item'):
            reviewers = set(loan.reviews.values_list('reviewer__email', flat=True))
            for party in (loan.borrower, loan.lender):
                if party.email not in reviewers:
                    missing.add((loan.item.name, party.email))
        self.assertEqual(missing, {('Kit de pintura residencial', 'ana@demo.trocai')})

    def test_seed_demo_without_debug_refuses(self):
        from io import StringIO

        from django.core.management import CommandError, call_command

        with override_settings(DEBUG=False), self.assertRaises(CommandError):
            call_command('seed_demo', stdout=StringIO())
        self.assertEqual(User.objects.count(), 0)


class SeedDemoSafetyTests(APITestCase):
    def test_seed_demo_keeps_trades_with_real_users(self):
        from io import StringIO

        from django.core.management import call_command

        with override_settings(DEBUG=True):
            call_command('seed_demo', stdout=StringIO())
            real = User.objects.create_user(username='real', email='real@x.com', password='senha123', cpf='321.000.000-99')
            ana = User.objects.get(email='ana@demo.trocai')
            item = Item.objects.filter(owner=ana).first()
            loan = Loan.objects.create(
                item=item, borrower=real, lender=ana, status='pending',
                pickup_date='2026-11-01T10:00:00Z', expected_return_date='2026-11-03T10:00:00Z',
            )
            call_command('seed_demo', stdout=StringIO())

        self.assertTrue(Loan.objects.filter(pk=loan.pk).exists())


class ItemPageSizeTests(APITestCase):
    def test_list_items_page_size_param_returns_more_than_default(self):
        owner = User.objects.create_user(username='muitos', email='m@x.com', password='senha123', cpf='555.000.000-01')
        for index in range(25):
            Item.objects.create(owner=owner, name=f'Item {index}', description='x')
        self.client.force_authenticate(user=owner)

        response = self.client.get('/api/items/?owner=me&page_size=100')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['count'], 25)
        self.assertEqual(len(response.data['results']), 25)


class ItemSubcategoryErrorTests(APITestCase):
    def test_create_item_missing_subcategory_returns_400_with_readable_message(self):
        owner = User.objects.create_user(username='sub', email='sub@x.com', password='senha123', cpf='555.000.000-77')
        self.client.force_authenticate(user=owner)

        response = self.client.post('/api/items/', {
            'name': 'Furadeira', 'description': 'x',
            'subcategory': '91edff11-7993-45af-a4a3-c7a8ff711210',
        }, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(
            str(response.data['subcategory'][0]),
            'Esse tipo não existe mais. Escolha outro.',
        )
