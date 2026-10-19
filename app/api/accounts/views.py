from datetime import timedelta

from allauth.socialaccount.providers.google.views import GoogleOAuth2Adapter
from allauth.socialaccount.providers.oauth2.client import OAuth2Client
from dj_rest_auth.registration.views import SocialLoginView
from drf_spectacular.utils import extend_schema, inline_serializer
from django.db.models import Q
from django.utils import timezone
from rest_framework import generics, permissions, serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from loans.models import Loan
from loans.transitions import available_actions
from notifications.models import Notification
from reviews.models import Review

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
# Depois disso, uma avaliação esquecida deixa de acender o contador (a ação
# continua disponível na própria troca).
REVIEW_BADGE_WINDOW = timedelta(days=30)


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
        review_cutoff = timezone.now() - REVIEW_BADGE_WINDOW
        loans = (
            Loan.objects.filter(Q(borrower=user) | Q(lender=user), is_deleted=False)
            .exclude(status__in=[Loan.StatusChoices.REJECTED, Loan.StatusChoices.CANCELLED])
            .exclude(
                Q(status=Loan.StatusChoices.RETURNED)
                & (Q(actual_return_date__lt=review_cutoff) | Q(actual_return_date__isnull=True))
            )
        )
        reviewed = set(
            Review.objects.filter(reviewer=user, is_deleted=False).values_list("loan_id", flat=True)
        )
        action_needed = sum(
            1
            for loan in loans
            if ACTION_NEEDED.intersection(available_actions(loan, user, reviewed))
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
