
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from notifications.models import Notification

User = get_user_model()

class NotificationAPITests(APITestCase):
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
    def test_list_notifications_authenticated(self):
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
        self.assertEqual(
            response.data["results"][0]["id"],
            str(self.notification1.id),
        )
    def test_list_notifications_unauthenticated(self):
        response = self.client.get(self.list_url)
        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    def test_mark_notification_as_read(self):
        self.client.force_authenticate(user=self.user1)
        url = f"/api/notifications/{self.notification1.id}/read/"
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.notification1.refresh_from_db()
        self.assertTrue(self.notification1.is_read)
    def test_user_cannot_mark_other_users_notification_as_read(self):
        self.client.force_authenticate(user=self.user1)
        url = f"/api/notifications/{self.notification2.id}/read/"
        response = self.client.post(url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.notification2.refresh_from_db()
        self.assertFalse(self.notification2.is_read)
    def test_mark_notification_as_read_unauthenticated(self):
        url = f"/api/notifications/{self.notification1.id}/read/"
        response = self.client.post(url)
        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    def test_notification_remains_unread_after_unauthorized_access(self):
        self.client.force_authenticate(user=self.user2)
        url = f"/api/notifications/{self.notification1.id}/read/"
        response = self.client.post(url)
        self.notification1.refresh_from_db()
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertFalse(self.notification1.is_read)