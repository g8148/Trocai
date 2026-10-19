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
