
import uuid

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from chat.models import Conversation, Message

User = get_user_model()

class ChatAPITests(APITestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(
            username="usuario1",
            email="usuario1@test.com",
            password="senha123",
            cpf="111.111.111-11",
        )
        self.user2 = User.objects.create_user(
            username="usuario2",
            email="usuario2@test.com",
            password="senha123",
            cpf="222.222.222-22",
        )
        self.user3 = User.objects.create_user(
            username="usuario3",
            email="usuario3@test.com",
            password="senha123",
            cpf="333.333.333-33",
        )
        self.conversation_url = "/api/chat/"
        self.conversation = Conversation.objects.create()
        self.conversation.participants.set([self.user1, self.user2])
        self.message_url = (
            f"/api/chat/{self.conversation.id}/messages/"
        )
    def test_list_conversations_authenticated(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.conversation_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
    def test_create_conversation_authenticated(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "target_user": str(self.user3.id),
        }
        response = self.client.post(
            self.conversation_url,
            data,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Conversation.objects.count(), 2)
    def test_create_conversation_without_target_user(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(
            self.conversation_url,
            {},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    def test_create_conversation_with_invalid_target_user(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "target_user": str(uuid.uuid4()),
        }
        response = self.client.post(
            self.conversation_url,
            data,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
    def test_prevent_duplicate_conversation(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "target_user": str(self.user2.id),
        }
        response = self.client.post(
            self.conversation_url,
            data,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Conversation.objects.count(), 1)
    def test_user_cannot_access_other_users_conversation(self):
        self.client.force_authenticate(user=self.user3)
        url = f"/api/chat/{self.conversation.id}/"
        response = self.client.get(url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
    def test_send_message_authenticated(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "conversation": str(self.conversation.id),
            "content": "Olá, tudo bem?",
        }
        response = self.client.post(
            self.message_url,
            data,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Message.objects.count(), 1)
        self.assertEqual(
            Message.objects.first().sender,
            self.user1,
        )
    def test_user_cannot_access_messages_from_other_conversation(self):
        self.client.force_authenticate(user=self.user3)
        response = self.client.get(self.message_url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
    def test_user_cannot_send_message_to_other_conversation(self):
        self.client.force_authenticate(user=self.user3)
        data = {
            "conversation": str(self.conversation.id),
            "content": "Mensagem não autorizada",
        }
        response = self.client.post(
            self.message_url,
            data,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(Message.objects.count(), 0)