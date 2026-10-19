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
