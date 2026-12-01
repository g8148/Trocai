import uuid

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Conversation, Message

User = get_user_model()


class ChatMessagesTests(APITestCase):
    def setUp(self):
        self.ana = User.objects.create_user(username='ana', email='ana@x.com', password='senha123', cpf='111.000.000-01')
        self.joel = User.objects.create_user(username='joel', email='joel@x.com', password='senha123', cpf='111.000.000-02')
        self.conversation = Conversation.objects.create()
        self.conversation.participants.set([self.ana, self.joel])
        self.client.force_authenticate(user=self.ana)
        self.url = f'/api/chat/{self.conversation.id}/messages/'

    def _messages(self, response):
        return response.data['results'] if isinstance(response.data, dict) else response.data

    def test_list_messages_beyond_page_size_returns_latest_200(self):
        for index in range(25):
            Message.objects.create(conversation=self.conversation, sender=self.joel, content=f'mensagem {index}')

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        contents = [message['content'] for message in self._messages(response)]
        self.assertIn('mensagem 24', contents)
        self.assertEqual(contents[-1], 'mensagem 24')

    def test_list_messages_hides_sender_username_returns_200(self):
        Message.objects.create(conversation=self.conversation, sender=self.joel, content='oi')

        response = self.client.get(self.url)

        self.assertNotIn('username', self._messages(response)[0]['sender'])

    def test_get_conversation_non_participant_returns_404(self):
        # Como nas trocas: quem não participa não descobre nem que ela existe.
        rita = User.objects.create_user(username='rita', email='rita@x.com', password='senha123', cpf='111.000.000-03')
        self.client.force_authenticate(user=rita)

        response = self.client.get(f'/api/chat/{self.conversation.id}/')

        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)


class ChatAPITests(APITestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(
            username="usuario1", email="usuario1@test.com", password="senha123", cpf="111.111.111-11"
        )
        self.user2 = User.objects.create_user(
            username="usuario2", email="usuario2@test.com", password="senha123", cpf="222.222.222-22"
        )
        self.user3 = User.objects.create_user(
            username="usuario3", email="usuario3@test.com", password="senha123", cpf="333.333.333-33"
        )
        self.conversation_url = "/api/chat/"
        self.conversation = Conversation.objects.create()
        self.conversation.participants.set([self.user1, self.user2])
        self.message_url = f"/api/chat/{self.conversation.id}/messages/"

    def test_list_conversations_authenticated_returns_200(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.conversation_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)

    def test_list_conversations_unauthenticated_returns_401(self):
        response = self.client.get(self.conversation_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_create_conversation_authenticated_returns_201(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(
            self.conversation_url, {"target_user": str(self.user3.id)}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Conversation.objects.count(), 2)

    def test_create_conversation_without_target_user_returns_400(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(self.conversation_url, {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_conversation_invalid_target_user_returns_400(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(
            self.conversation_url, {"target_user": str(uuid.uuid4())}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_create_conversation_existing_pair_reuses_returns_201(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(
            self.conversation_url, {"target_user": str(self.user2.id)}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Conversation.objects.count(), 1)

    def test_send_message_participant_returns_201(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(
            self.message_url, {"content": "Olá, tudo bem?"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Message.objects.count(), 1)
        self.assertEqual(Message.objects.get().sender, self.user1)

    def test_list_messages_non_participant_returns_404(self):
        self.client.force_authenticate(user=self.user3)
        response = self.client.get(self.message_url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_send_message_non_participant_returns_404(self):
        self.client.force_authenticate(user=self.user3)
        response = self.client.post(
            self.message_url, {"content": "Mensagem não autorizada"}, format="json"
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(Message.objects.count(), 0)
