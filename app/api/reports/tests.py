
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from reports.models import Report

User = get_user_model()

class ReportAPITests(APITestCase):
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
        self.list_url = "/api/reports/"
    def test_list_reports_authenticated(self):
        Report.objects.create(
            reporter=self.user1,
            target_type="usuario",
            target_user=self.user2,
            reason="Comportamento inadequado",
            description="Descrição da denúncia.",
        )
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
    def test_user_only_sees_own_reports(self):
        Report.objects.create(
            reporter=self.user1,
            target_type="usuario",
            target_user=self.user2,
            reason="Denúncia do usuário 1",
            description="Primeira denúncia.",
        )
        Report.objects.create(
            reporter=self.user2,
            target_type="usuario",
            target_user=self.user1,
            reason="Denúncia do usuário 2",
            description="Segunda denúncia.",
        )
        self.client.force_authenticate(user=self.user1)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data["results"]), 1)
    def test_create_report_authenticated(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "target_type": "usuario",
            "target_user": str(self.user2.id),
            "reason": "Comportamento inadequado",
            "description": "Descrição detalhada da denúncia.",
        }
        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Report.objects.count(), 1)
        self.assertEqual(Report.objects.first().reporter, self.user1)
    def test_create_report_unauthenticated(self):
        data = {
            "target_type": "usuario",
            "target_user": str(self.user2.id),
            "reason": "Comportamento inadequado",
            "description": "Descrição da denúncia.",
        }
        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )
        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
    def test_create_report_without_target(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "target_type": "usuario",
            "reason": "Comportamento inadequado",
            "description": "Descrição da denúncia.",
        }
        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )
        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
    def test_create_report_with_mismatched_target_type(self):
        self.client.force_authenticate(user=self.user1)
        data = {
            "target_type": "item",
            "target_user": str(self.user2.id),
            "reason": "Comportamento inadequado",
            "description": "Descrição da denúncia.",
        }
        response = self.client.post(
            self.list_url,
            data,
            format="json",
        )
        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )