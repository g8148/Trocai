from drf_spectacular.utils import extend_schema
from rest_framework import generics, permissions

from .models import Report
from .serializers import ReportSerializer


@extend_schema(tags=["Denúncias"])
class ReportListCreateView(generics.ListCreateAPIView):
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # geração do schema OpenAPI
            return Report.objects.none()
        return Report.objects.filter(reporter=self.request.user, is_deleted=False)

    def perform_create(self, serializer):
        serializer.save(reporter=self.request.user)
