from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.registration.views import SocialLoginView
from drf_spectacular.utils import extend_schema, inline_serializer
from django.db.models import Q
from rest_framework import generics, permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from loans.models import Loan
from loans.transitions import available_actions
from notifications.models import Notification

from .models import User
from .serializers import UserDetailSerializer, UserPublicSerializer


@extend_schema(tags=['Usuários'])
class UserMeView(generics.RetrieveUpdateAPIView):
    """Retorna ou atualiza os dados do usuário autenticado."""

    serializer_class = UserDetailSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


# Ações que esperam por quem está vendo; cancelar, recusar e abrir disputa
# são opções, não pendências.
ACTION_NEEDED = {"approve", "pickup", "return", "review"}


@extend_schema(
    tags=['Usuários'],
    responses=inline_serializer(
        'UserBadges',
        {
            'notifications_unread': serializers.IntegerField(),
            'loans_action_needed': serializers.IntegerField(),
        },
    ),
)
class UserBadgesView(APIView):
    """Contadores do sino e da aba Trocas."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        user = request.user
        unread = Notification.objects.filter(
            recipient=user, is_read=False, is_deleted=False
        ).count()
        loans = (
            Loan.objects.filter(Q(borrower=user) | Q(lender=user), is_deleted=False)
            .exclude(status__in=[Loan.StatusChoices.REJECTED, Loan.StatusChoices.CANCELLED])
        )
        action_needed = sum(
            1 for loan in loans if ACTION_NEEDED.intersection(available_actions(loan, user))
        )
        return Response({"notifications_unread": unread, "loans_action_needed": action_needed})


@extend_schema(tags=['Usuários'])
class UserPublicView(generics.RetrieveAPIView):
    """Retorna os dados públicos de um usuário pelo ID."""

    queryset = User.objects.all()
    serializer_class = UserPublicSerializer
    permission_classes = [permissions.IsAuthenticated]


@extend_schema(tags=['Autenticação'])
class GoogleLoginView(SocialLoginView):
    """Realiza login via Google OAuth2 e retorna tokens JWT."""

    adapter_class = GoogleOAuth2Adapter
    client_class = OAuth2Client
