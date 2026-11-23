from allauth.account.utils import user_pk_to_url_str
from dj_rest_auth.registration.serializers import RegisterSerializer
from dj_rest_auth.serializers import PasswordResetSerializer as BasePasswordResetSerializer
from django.conf import settings
from django.db.models import Avg, Count
from rest_framework import serializers

from .models import User

VALID_STATES = {
    "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO",
    "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR",
    "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
}


class UserDetailSerializer(serializers.ModelSerializer):
    """Serializer para detalhes do usuario (usado pelo dj-rest-auth)."""

    average_rating = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "cpf",
            "phone",
            "avatar",
            "zip_code",
            "street",
            "neighborhood",
            "city",
            "state",
            "latitude",
            "longitude",
            "geocoding_failed",
            "search_radius_km",
            "status",
            "email_verified",
            "phone_verified",
            "average_rating",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "latitude",
            "longitude",
            "geocoding_failed",
            "email_verified",
            "phone_verified",
            "average_rating",
            "created_at",
            "updated_at",
        ]

    def get_average_rating(self, obj) -> float | None:
        reviews = obj.reviews_received.all()
        if not reviews.exists():
            return None
        return round(sum(r.user_rating for r in reviews) / reviews.count(), 1)

    def validate_avatar(self, value):
        if value and value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("A imagem deve ter no máximo 5MB.")
        return value

    def validate_city(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Cidade é obrigatória.")
        return value.strip()

    def validate_state(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Estado é obrigatório.")
        if value.upper() not in VALID_STATES:
            raise serializers.ValidationError("Informe uma sigla de estado brasileira válida (ex: SC, SP, RJ).")
        return value.upper()


class CustomRegisterSerializer(RegisterSerializer):
    """Serializer customizado para registro com campos extras."""

    cpf = serializers.CharField(max_length=14, required=True)
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    first_name = serializers.CharField(max_length=150, required=True)
    last_name = serializers.CharField(max_length=150, required=True)
    zip_code = serializers.CharField(max_length=9, required=True)
    street = serializers.CharField(max_length=255, required=True)
    neighborhood = serializers.CharField(max_length=255, required=False, allow_blank=True)
    city = serializers.CharField(max_length=255, required=True)
    state = serializers.CharField(max_length=2, required=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # O username e gerado pelo backend (ver AccountAdapter). Removemos o
        # campo para que nenhum username enviado pelo cliente seja validado nem
        # gere o confuso erro de "nome de usuario ja existe".
        self.fields.pop("username", None)

    def validate_cpf(self, value):
        from .models import User
        if User.objects.filter(cpf=value).exists():
            raise serializers.ValidationError("CPF já cadastrado.")
        return value

    def validate_state(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError("Estado é obrigatório.")
        if value.upper() not in VALID_STATES:
            raise serializers.ValidationError("Informe uma sigla de estado brasileira válida (ex: SC, SP, RJ).")
        return value.upper()

    def validate_email(self, value):
        from .models import User
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Email já cadastrado.")
        return value

    def get_cleaned_data(self):
        data = super().get_cleaned_data()
        data.update(
            {
                "cpf": self.validated_data.get("cpf", ""),
                "phone": self.validated_data.get("phone", ""),
                "first_name": self.validated_data.get("first_name", ""),
                "last_name": self.validated_data.get("last_name", ""),
                "zip_code": self.validated_data.get("zip_code", ""),
                "street": self.validated_data.get("street", ""),
                "neighborhood": self.validated_data.get("neighborhood", ""),
                "city": self.validated_data.get("city", ""),
                "state": self.validated_data.get("state", ""),
            }
        )
        return data

    def save(self, request):
        user = super().save(request)
        user.cpf = self.validated_data.get("cpf", "")
        user.phone = self.validated_data.get("phone", "")
        user.zip_code = self.validated_data.get("zip_code", "")
        user.street = self.validated_data.get("street", "")
        user.neighborhood = self.validated_data.get("neighborhood", "")
        user.city = self.validated_data.get("city", "")
        user.state = self.validated_data.get("state", "")
        user.save()
        return user


class UserPublicSerializer(serializers.ModelSerializer):
    """Dados públicos de outro usuário: nunca sobrenome completo, endereço,
    coordenadas, CPF, telefone ou e-mail. A reputação vem separada por papel
    (como quem empresta e como quem pega emprestado)."""

    last_initial = serializers.SerializerMethodField()
    date_joined = serializers.DateTimeField(source="created_at", read_only=True)
    lender_rating = serializers.SerializerMethodField()
    lender_review_count = serializers.SerializerMethodField()
    borrower_rating = serializers.SerializerMethodField()
    borrower_review_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "first_name",
            "last_initial",
            "avatar",
            "city",
            "state",
            "date_joined",
            "status",
            "lender_rating",
            "lender_review_count",
            "borrower_rating",
            "borrower_review_count",
        ]

    def get_last_initial(self, obj) -> str:
        last_name = (obj.last_name or "").strip()
        return f"{last_name[0].upper()}." if last_name else ""

    def _stats(self, obj, role):
        cache = getattr(self, "_rating_cache", None)
        if cache is None:
            cache = self._rating_cache = {}
        key = (obj.pk, role)
        if key not in cache:
            stats = obj.reviews_received.filter(
                is_deleted=False, **{f"loan__{role}": obj}
            ).aggregate(avg=Avg("user_rating"), count=Count("id"))
            avg = stats["avg"]
            cache[key] = (round(avg, 1) if avg is not None else None, stats["count"])
        return cache[key]

    def get_lender_rating(self, obj) -> float | None:
        return self._stats(obj, "lender")[0]

    def get_lender_review_count(self, obj) -> int:
        return self._stats(obj, "lender")[1]

    def get_borrower_rating(self, obj) -> float | None:
        return self._stats(obj, "borrower")[0]

    def get_borrower_review_count(self, obj) -> int:
        return self._stats(obj, "borrower")[1]


def frontend_password_reset_url(request, user, temp_key):
    return f"{settings.FRONTEND_URL}/reset-password/{user_pk_to_url_str(user)}/{temp_key}"


class PasswordResetSerializer(BasePasswordResetSerializer):
    """O link do e-mail abre a tela do front, que confirma em
    /api/auth/password/reset/confirm/."""

    def get_email_options(self):
        return {"url_generator": frontend_password_reset_url}
