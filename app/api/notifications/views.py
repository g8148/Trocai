from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


@extend_schema(tags=["Notificações"])
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if getattr(self, "swagger_fake_view", False):  # geração do schema OpenAPI
            return Notification.objects.none()
        return Notification.objects.filter(recipient=self.request.user, is_deleted=False)


@extend_schema(
    tags=["Notificações"],
    request=None,
    responses={200: inline_serializer("NotificationRead", {"detail": serializers.CharField()})},
)
class NotificationReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, pk):
        notification = generics.get_object_or_404(
            Notification, pk=pk, recipient=request.user, is_deleted=False
        )
        notification.is_read = True
        notification.save(update_fields=["is_read"])
        return Response(
            {"detail": "Notification marked as read"},
            status=status.HTTP_200_OK,
        )


@extend_schema(
    tags=["Notificações"],
    request=None,
    responses={200: inline_serializer("NotificationReadAll", {"updated": serializers.IntegerField()})},
)
class NotificationReadAllView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        updated = Notification.objects.filter(
            recipient=request.user, is_read=False, is_deleted=False
        ).update(is_read=True)
        return Response({"updated": updated}, status=status.HTTP_200_OK)
