from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework import serializers

from .models import Loan
from .transitions import available_actions, role_of

User = get_user_model()


class ParticipantSerializer(serializers.ModelSerializer):
    # Sem username: ele é o começo do e-mail de quem se cadastrou.
    class Meta:
        model = User
        fields = ["id", "first_name", "avatar"]


class LoanSerializer(serializers.ModelSerializer):
    borrower = ParticipantSerializer(read_only=True)
    lender = ParticipantSerializer(read_only=True)
    item_name = serializers.CharField(source="item.name", read_only=True)
    expected_return_date = serializers.DateTimeField(required=True)
    item_cover = serializers.SerializerMethodField()
    item_owner_id = serializers.UUIDField(source="item.owner_id", read_only=True)
    available_actions = serializers.SerializerMethodField()
    my_role = serializers.SerializerMethodField()

    class Meta:
        model = Loan
        fields = [
            "id",
            "item",
            "item_name",
            "item_cover",
            "item_owner_id",
            "borrower",
            "lender",
            "status",
            "pickup_date",
            "expected_return_date",
            "actual_return_date",
            "borrower_notes",
            "lender_notes",
            "requested_at",
            "updated_at",
            "conversation",
            "available_actions",
            "my_role",
        ]
        read_only_fields = [
            "conversation",
            "id",
            "item_name",
            "borrower",
            "lender",
            "status",
            "actual_return_date",
            "requested_at",
            "updated_at",
        ]

    def _user(self):
        request = self.context.get("request")
        return getattr(request, "user", None)

    def get_item_cover(self, obj) -> str | None:
        images = list(obj.item.images.all())
        cover = next((image for image in images if image.is_cover), None) or next(iter(images), None)
        return cover.image if cover else None

    def get_available_actions(self, obj) -> list[str]:
        user = self._user()
        if not (user and user.is_authenticated):
            return []
        return available_actions(obj, user, self.context.get("reviewed_loan_ids"))

    def get_my_role(self, obj) -> str | None:
        user = self._user()
        return role_of(obj, user) if user and user.is_authenticated else None

    def validate(self, attrs):
        pickup = attrs.get("pickup_date")
        expected = attrs.get("expected_return_date")

        if pickup and pickup < timezone.now():
            raise serializers.ValidationError(
                {"pickup_date": "A data de retirada não pode estar no passado."}
            )
        if pickup and expected and expected <= pickup:
            raise serializers.ValidationError(
                {"expected_return_date": "A devolução deve ser depois da retirada."}
            )
        return attrs
