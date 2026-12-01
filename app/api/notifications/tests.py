from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Notification

User = get_user_model()


class NotificationReadAllTests(APITestCase):
    def setUp(self):
        self.me = User.objects.create_user(
            username='eu', email='eu@test.com', password='senha123', cpf='111.111.111-11'
        )
        self.other = User.objects.create_user(
            username='outro', email='outro@test.com', password='senha123', cpf='222.222.222-22'
        )
        for user in (self.me, self.me, self.other):
            Notification.objects.create(recipient=user, type='system', title='Aviso', message='x')
        self.client.force_authenticate(user=self.me)

    def test_read_all_notifications_returns_200(self):
        response = self.client.post('/api/notifications/read-all/')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data, {'updated': 2})
        self.assertFalse(Notification.objects.filter(recipient=self.me, is_read=False).exists())
        self.assertTrue(Notification.objects.filter(recipient=self.other, is_read=False).exists())

    def test_read_all_notifications_unauthenticated_returns_401(self):
        self.client.force_authenticate(user=None)

        response = self.client.post('/api/notifications/read-all/')

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)


class NotificationAPITests(APITestCase):
    def setUp(self):
        self.user1 = User.objects.create_user(
            username="usuario1", email="usuario1@test.com", password="senha123", cpf="111.111.111-11"
        )
        self.user2 = User.objects.create_user(
            username="usuario2", email="usuario2@test.com", password="senha123", cpf="222.222.222-22"
        )
        self.notification1 = Notification.objects.create(
            recipient=self.user1,
            type=Notification.TypeChoices.LOAN_REQUEST,
            title="Nova solicitação",
            message="Você recebeu uma solicitação de empréstimo.",
        )
        self.notification2 = Notification.objects.create(
            recipient=self.user2,
            type=Notification.TypeChoices.NEW_MESSAGE,
            title="Nova mensagem",
            message="Você recebeu uma nova mensagem.",
        )
        self.list_url = "/api/notifications/"

    def test_list_notifications_authenticated_returns_200(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(response.data["results"][0]["id"], str(self.notification1.id))

    def test_list_notifications_unauthenticated_returns_401(self):
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_read_notification_recipient_returns_200(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(f"/api/notifications/{self.notification1.id}/read/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.notification1.refresh_from_db()
        self.assertTrue(self.notification1.is_read)

    def test_read_notification_other_user_returns_404(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.post(f"/api/notifications/{self.notification2.id}/read/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.notification2.refresh_from_db()
        self.assertFalse(self.notification2.is_read)

    def test_read_notification_unauthenticated_returns_401(self):
        response = self.client.post(f"/api/notifications/{self.notification1.id}/read/")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
