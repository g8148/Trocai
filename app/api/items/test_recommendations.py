from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from items.models import Category, Item, SubCategory
from items.ranking import score_items
from items.tests import CHAPECO, HERVAL_DOESTE, JOACABA
from items.ranking import annotate_item_rating
from loans.models import Loan

User = get_user_model()

# ~3,9 km ao sul de Joaçaba, ainda dentro do raio de 5 km.
SUL = (-27.2130, -51.5047)


class RecommendationTestCase(APITestCase):
    def setUp(self):
        self.cat_a = Category.objects.create(name='Ferramentas', type='tool')
        self.cat_b = Category.objects.create(name='Jardim', type='tool')
        self.a1 = SubCategory.objects.create(category=self.cat_a, name='Furadeiras')
        self.a2 = SubCategory.objects.create(category=self.cat_a, name='Serras')
        self.b1 = SubCategory.objects.create(category=self.cat_b, name='Cortadores')
        self.ana = self._user('ana', JOACABA)
        self.marina = self._user('marina', HERVAL_DOESTE)
        self.client.force_authenticate(user=self.ana)

    def _user(self, name, coords, radius=5):
        user = User.objects.create_user(
            username=name, email=f'{name}@test.com', password='senha123',
            cpf=f'{User.objects.count():03d}.222.222-22',
        )
        # update() não dispara os signals de geocodificação.
        fields = {'search_radius_km': radius}
        if coords:
            fields.update(latitude=coords[0], longitude=coords[1])
        User.objects.filter(pk=user.pk).update(**fields)
        user.refresh_from_db()
        return user

    def _item(self, owner, name, sub, **extra):
        return Item.objects.create(
            owner=owner, name=name, description='x', subcategory=sub, **extra
        )

    def _loan(self, item, borrower, loan_status='returned'):
        return Loan.objects.create(
            item=item, borrower=borrower, lender=item.owner, status=loan_status,
            pickup_date='2026-03-01T10:00:00Z', expected_return_date='2026-03-10T10:00:00Z',
        )

    def _names(self, results):
        return [r['name'] for r in results]


class ScoreItemsTests(RecommendationTestCase):
    def _scores(self):
        return score_items(annotate_item_rating(Item.objects.all()), self.ana)

    def test_score_items_closer_item_scores_higher_returns_200(self):
        perto = self._item(self.marina, 'Perto', self.a1)
        longe = self._item(self._user('sul', SUL), 'Longe', self.a1)

        scores = self._scores()

        self.assertGreater(scores[perto.id].score, scores[longe.id].score)
        self.assertTrue(scores[perto.id].within_radius)
        self.assertTrue(scores[longe.id].within_radius)

    def test_score_items_skips_own_items(self):
        mine = self._item(self.ana, 'Meu', self.a1)
        far = self._item(self._user('chapeco', CHAPECO), 'Longe', self.a1)

        scores = self._scores()

        self.assertNotIn(mine.id, scores)
        self.assertFalse(scores[far.id].within_radius)


class RecommendedTests(RecommendationTestCase):
    url = '/api/items/recommended/'

    def _get(self):
        response = self.client.get(self.url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data

    def _history(self):
        self.borrowed = self._item(self.marina, 'Já peguei', self.a1)
        self._loan(self.borrowed, self.ana)

    def test_recommended_same_subcategory_ranks_first_returns_200(self):
        self._history()
        self._item(self.marina, 'Serra', self.a2)
        self._item(self.marina, 'Outra furadeira', self.a1)
        self._item(self.marina, 'Cortador', self.b1)

        data = self._get()

        self.assertEqual(data['mode'], 'personal')
        self.assertEqual(self._names(data['results']), ['Outra furadeira', 'Serra'])
        self.assertEqual(data['results'][0]['reason'], {
            'code': 'because_borrowed', 'label': 'Parecido com o que você pegou',
        })
        self.assertIsNotNone(data['results'][0]['distance_km'])

    def test_recommended_excludes_history_own_paused_and_active_loan(self):
        self._history()
        self._item(self.ana, 'Meu', self.a1)
        self._item(self.marina, 'Pausado', self.a1, is_active=False)
        self._item(self.marina, 'Excluído', self.a1, is_deleted=True)
        self._item(self.marina, 'Indisponível', self.a1, availability='unavailable')
        pedido = self._item(self.marina, 'Pedido aberto', self.a1)
        self._loan(pedido, self.ana, 'pending')
        self._item(self.marina, 'Ok', self.a1)

        self.assertEqual(self._names(self._get()['results']), ['Ok'])

    def test_recommended_borrowed_after_available(self):
        self._history()
        self._item(self.marina, 'Emprestado', self.a1, availability='borrowed')
        self._item(self._user('sul', SUL), 'Disponível', self.a1)

        self.assertEqual(
            self._names(self._get()['results']), ['Disponível', 'Emprestado']
        )

    def test_recommended_conversation_counts_as_history(self):
        from chat.models import Conversation

        conversa = self._item(self.marina, 'Conversei', self.a1)
        conversation = Conversation.objects.create(item=conversa)
        conversation.participants.add(self.ana, self.marina)
        self._item(self.marina, 'Furadeira', self.a1)

        data = self._get()

        self.assertEqual(data['mode'], 'personal')
        self.assertEqual(self._names(data['results']), ['Furadeira'])
        self.assertEqual(
            data['results'][0]['reason']['label'], 'Parecido com o que você procurou'
        )

    def test_recommended_without_history_returns_popular(self):
        joel, rita = self._user('joel', None), self._user('rita', None)
        dois = self._item(self.marina, 'Dois empréstimos', self.b1)
        self._loan(dois, joel)
        self._loan(dois, rita)
        um = self._item(self.marina, 'Um empréstimo', self.a2)
        self._loan(um, joel)
        nunca = self._item(self.marina, 'Nunca saiu', self.a1)
        self._loan(nunca, rita, 'rejected')
        longe = self._item(self._user('chapeco', CHAPECO), 'Longe', self.a1)
        self._loan(longe, joel)

        data = self._get()

        self.assertEqual(data['mode'], 'popular')
        self.assertEqual(
            self._names(data['results']), ['Dois empréstimos', 'Um empréstimo']
        )
        self.assertEqual(data['results'][0]['reason'], {
            'code': 'popular_nearby', 'label': 'Popular perto de você',
        })

    def test_recommended_lender_only_falls_back_to_popular(self):
        joel = self._user('joel', None)
        dela = self._item(self.marina, 'Da Marina', self.a1)
        self._loan(dela, joel)
        outro = self._item(self.ana, 'Da Ana', self.a1)
        self._loan(outro, joel)
        self.client.force_authenticate(user=self.marina)

        data = self._get()

        self.assertEqual(data['mode'], 'popular')
        self.assertEqual(self._names(data['results']), ['Da Ana'])

    def test_recommended_without_location_returns_empty(self):
        self._history()
        self._item(self.marina, 'Outra', self.a1)
        self.client.force_authenticate(user=self._user('semendereco', None))

        self.assertEqual(self._get()['results'], [])

    def test_recommended_limit_12(self):
        self._history()
        for n in range(15):
            self._item(self.marina, f'Furadeira {n}', self.a1)

        self.assertEqual(len(self._get()['results']), 12)

    def test_recommended_short_personal_topped_up_with_popular(self):
        self._history()
        self._item(self.marina, 'Afim', self.a1)
        joel = self._user('joel', None)
        popular = self._item(self.marina, 'Popular', self.b1)
        self._loan(popular, joel)

        data = self._get()

        self.assertEqual(data['mode'], 'personal')
        self.assertEqual(self._names(data['results']), ['Afim', 'Popular'])
        self.assertEqual(
            [r['reason']['code'] for r in data['results']],
            ['because_borrowed', 'popular_nearby'],
        )

    def test_recommended_top_up_keeps_available_first(self):
        self._history()
        self._item(self.marina, 'Afim emprestado', self.a1, availability='borrowed')
        joel = self._user('joel', None)
        popular = self._item(self.marina, 'Popular livre', self.b1)
        self._loan(popular, joel)

        self.assertEqual(
            self._names(self._get()['results']), ['Popular livre', 'Afim emprestado']
        )

    def test_recommended_unauthenticated_returns_401(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(
            self.client.get(self.url).status_code, status.HTTP_401_UNAUTHORIZED
        )


class SimilarTests(RecommendationTestCase):
    def setUp(self):
        super().setUp()
        self.joel = self._user('joel', None)
        self.rita = self._user('rita', None)
        self.x = self._item(self.marina, 'X', self.a1)
        self._loan(self.x, self.joel)
        self._loan(self.x, self.rita)
        self.vizinho = self._user('vizinho', SUL)

    def _get(self, item=None):
        response = self.client.get(f'/api/items/{(item or self.x).id}/similar/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return response.data['results']

    def test_similar_cooccurrence_first_returns_200(self):
        y = self._item(self.vizinho, 'Y', self.b1)
        z = self._item(self.vizinho, 'Z', self.b1)
        self._loan(y, self.joel)
        self._loan(y, self.rita)
        self._loan(z, self.joel)
        self._loan(z, self.rita)
        lia = self._user('lia', None)
        self._loan(self.x, lia)
        self._loan(y, lia)
        self._item(self.vizinho, 'Mesma sub', self.a1)

        results = self._get()

        self.assertEqual(self._names(results), ['Y', 'Z', 'Mesma sub'])
        self.assertEqual(
            [r['reason']['code'] for r in results],
            ['also_borrowed', 'also_borrowed', 'similar_nearby'],
        )

    def test_similar_single_borrower_cooccurrence_hidden(self):
        # Um vizinho só: mostrar o item revelaria o histórico dele a quem
        # sabe quem pegou o item (o dono, por exemplo).
        y = self._item(self.vizinho, 'Y', self.b1)
        self._loan(y, self.joel)

        self.assertEqual(self._get(), [])

    def test_similar_cooccurrence_ignores_open_loans(self):
        # Só troca encerrada conta: em andamento revelaria com quem o item está.
        y = self._item(self.vizinho, 'Y', self.b1)
        self._loan(y, self.joel, 'in_progress')
        self._loan(y, self.rita, 'overdue')

        self.assertEqual(self._get(), [])

    def test_similar_dedupes_cooccurrence_and_subcategory(self):
        y = self._item(self.vizinho, 'Y', self.a1)
        self._loan(y, self.joel)
        self._loan(y, self.rita)

        results = self._get()

        self.assertEqual(self._names(results), ['Y'])
        self.assertEqual(results[0]['reason']['code'], 'also_borrowed')

    def test_similar_skips_paused_deleted_cooccurrence(self):
        pausado = self._item(self.vizinho, 'Pausado', self.b1, is_active=False)
        excluido = self._item(self.vizinho, 'Excluído', self.b1, is_deleted=True)
        self._loan(pausado, self.joel)
        self._loan(excluido, self.joel)

        self.assertEqual(self._get(), [])

    def test_similar_owner_view_excludes_own_items(self):
        self._item(self.marina, 'Outro da Marina', self.a1)
        y = self._item(self.marina, 'Também da Marina', self.b1)
        self._loan(y, self.joel)
        self._item(self.vizinho, 'Do vizinho', self.a1)
        self.client.force_authenticate(user=self.marina)

        self.assertEqual(self._names(self._get()), ['Do vizinho'])

    def test_similar_paused_item_other_user_returns_404(self):
        Item.objects.filter(pk=self.x.pk).update(is_active=False)
        response = self.client.get(f'/api/items/{self.x.id}/similar/')
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_similar_nearby_outside_radius_excluded(self):
        self._item(self._user('chapeco', CHAPECO), 'Longe', self.a1)
        self.assertEqual(self._get(), [])

    def test_similar_falls_back_to_category(self):
        self._item(self.vizinho, 'Mesma categoria', self.a2)
        self._item(self.vizinho, 'Outra categoria', self.b1)
        self._item(self.vizinho, 'Mesma sub', self.a1)

        self.assertEqual(self._names(self._get()), ['Mesma sub', 'Mesma categoria'])

    def test_similar_viewer_own_cooccurrence_ignored(self):
        self._loan(self.x, self.ana)
        y = self._item(self.vizinho, 'Y', self.b1)
        self._loan(y, self.ana)

        self.assertEqual(self._get(), [])


    def test_similar_excludes_viewer_history(self):
        ja = self._item(self.vizinho, 'Já peguei', self.a1)
        self._loan(ja, self.ana)
        self._item(self.vizinho, 'Mesma sub', self.a1)

        self.assertEqual(self._names(self._get()), ['Mesma sub'])

    def test_similar_owner_view_hides_cooccurrence(self):
        # O dono sabe para quem emprestou: a coocorrência entregaria o
        # histórico dessas pessoas.
        y = self._item(self.vizinho, 'Y', self.b1)
        self._loan(y, self.joel)
        self._loan(y, self.rita)
        self._item(self.vizinho, 'Mesma sub', self.a1)
        self.client.force_authenticate(user=self.marina)

        results = self._get()

        self.assertEqual(self._names(results), ['Mesma sub'])
        self.assertEqual(results[0]['reason']['code'], 'similar_nearby')

    def test_similar_limit_applies_per_section(self):
        for n in range(13):
            y = self._item(self.vizinho, f'Y{n}', self.b1)
            self._loan(y, self.joel)
            self._loan(y, self.rita)
        self._item(self.vizinho, 'Mesma sub', self.a1)

        codes = [r['reason']['code'] for r in self._get()]

        self.assertEqual(codes.count('also_borrowed'), 12)
        self.assertEqual(codes.count('similar_nearby'), 1)

class SeedRecommendationTests(APITestCase):
    def test_seed_demo_feeds_recommendations(self):
        from io import StringIO

        from django.core.management import call_command
        from django.test import override_settings

        from items.recommendations import recommended_for, similar_to

        with override_settings(DEBUG=True):
            call_command('seed_demo', stdout=StringIO())

        ana = User.objects.get(email='ana@demo.trocai')
        furadeira = Item.objects.get(name='Furadeira de impacto Bosch 700 W')
        similar = similar_to(furadeira, ana)
        codes = [reason['code'] for _, reason in similar]
        self.assertIn('also_borrowed', codes)
        self.assertEqual(
            Item.objects.get(pk=similar[0][0]).name, 'Nível a laser'
        )
        mode, results = recommended_for(ana)
        self.assertEqual(mode, 'personal')
        self.assertTrue(results)


class RecommendationSchemaTests(APITestCase):
    def test_schema_documents_wrapped_responses(self):
        from drf_spectacular.generators import SchemaGenerator

        schema = SchemaGenerator().get_schema(request=None, public=True)
        paths = schema['paths']

        def body(path):
            content = paths[path]['get']['responses']['200']['content']
            ref = content['application/json']['schema']['$ref'].split('/')[-1]
            return schema['components']['schemas'][ref]

        recommended = body('/api/items/recommended/')
        similar = body('/api/items/{id}/similar/')
        self.assertIn('mode', recommended.get('properties', {}))
        self.assertIn('results', recommended.get('properties', {}))
        self.assertIn('results', similar.get('properties', {}))
