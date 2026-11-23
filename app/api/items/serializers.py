from django.contrib.auth import get_user_model
from rest_framework import serializers

from loans.models import Loan

from .models import Category, Item, ItemImage, SubCategory

User = get_user_model()


class OwnerSerializer(serializers.ModelSerializer):
    # Só a inicial do sobrenome: o perfil público nunca mostra o nome completo.
    last_initial = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "first_name", "last_initial", "avatar", "city"]

    def get_last_initial(self, obj) -> str:
        return (obj.last_name or "").strip()[:1].upper()


class ItemImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ItemImage
        fields = ["id", "image", "is_cover"]


class SubCategoryOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubCategory
        fields = ["id", "name"]


class CategorySerializer(serializers.ModelSerializer):
    subcategories = SubCategoryOptionSerializer(many=True, read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "type", "icon", "subcategories"]


class ItemSerializer(serializers.ModelSerializer):
    owner = OwnerSerializer(read_only=True)
    images = ItemImageSerializer(many=True, read_only=True)
    image_urls = serializers.ListField(
        child=serializers.URLField(max_length=500),
        write_only=True,
        required=False,
    )
    subcategory_name = serializers.CharField(source="subcategory.name", read_only=True)
    category_name = serializers.CharField(
        source="subcategory.category.name", read_only=True
    )
    category_type = serializers.CharField(
        source="subcategory.category.type", read_only=True
    )
    cover_image = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()
    distance_km = serializers.SerializerMethodField()
    within_radius = serializers.SerializerMethodField()

    class Meta:
        model = Item
        fields = [
            "id",
            "name",
            "description",
            "owner",
            "subcategory",
            "subcategory_name",
            "category_name",
            "category_type",
            "segregation",
            "condition",
            "estimated_value",
            "availability",
            "allow_reservation",
            "is_active",
            "times_borrowed",
            "cover_image",
            "average_rating",
            "review_count",
            "distance_km",
            "within_radius",
            "images",
            "image_urls",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "subcategory": {
                "error_messages": {
                    "does_not_exist": "Esse tipo não existe mais. Escolha outro.",
                    "incorrect_type": "Escolha um tipo da lista.",
                }
            }
        }
        read_only_fields = [
            "id",
            "owner",
            "availability",
            "times_borrowed",
            "created_at",
            "updated_at",
        ]

    def validate_is_active(self, value):
        # Pausar só é possível sem empréstimo em aberto: quem pediu ou está com
        # o item precisa ver a troca até o fim.
        if self.instance is not None and value is False:
            open_statuses = [
                Loan.StatusChoices.PENDING,
                Loan.StatusChoices.APPROVED,
                Loan.StatusChoices.IN_PROGRESS,
                Loan.StatusChoices.OVERDUE,
                Loan.StatusChoices.DISPUTED,
            ]
            if self.instance.loans.filter(status__in=open_statuses, is_deleted=False).exists():
                raise serializers.ValidationError(
                    "Este item tem um empréstimo em aberto. Conclua ou cancele antes de pausar."
                )
        return value

    def get_cover_image(self, obj) -> str | None:
        cover = next((image for image in obj.images.all() if image.is_cover), None)
        if cover:
            return cover.image

        first_image = next(iter(obj.images.all()), None)
        return first_image.image if first_image else None

    def get_average_rating(self, obj) -> float | None:
        value = getattr(obj, "avg_item_rating", None)
        return round(value, 1) if value is not None else None

    def get_review_count(self, obj) -> int:
        return getattr(obj, "num_reviews", 0)

    # Preenchidos na listagem com ?nearby=1 e no detalhe; null sem endereço.
    def get_distance_km(self, obj) -> float | None:
        info = self.context.get("proximity", {}).get(obj.id)
        return info["distance_km"] if info else None

    def get_within_radius(self, obj) -> bool | None:
        info = self.context.get("proximity", {}).get(obj.id)
        return info["within_radius"] if info else None

    def _sync_images(self, item, image_urls):
        ItemImage.objects.filter(item=item).delete()

        for index, image_url in enumerate(image_urls):
            ItemImage.objects.create(
                item=item,
                image=image_url,
                is_cover=index == 0,
            )

    def create(self, validated_data):
        image_urls = validated_data.pop("image_urls", [])
        if validated_data.get("is_active") is False:
            validated_data["availability"] = Item.AvailabilityChoices.UNAVAILABLE
        item = Item.objects.create(**validated_data)

        if image_urls:
            self._sync_images(item, image_urls)

        return item

    def update(self, instance, validated_data):
        image_urls = validated_data.pop("image_urls", None)

        # Pausar tira o item de circulação; reativar devolve como disponível.
        is_active = validated_data.get("is_active")
        if is_active is not None and is_active != instance.is_active:
            instance.availability = (
                Item.AvailabilityChoices.AVAILABLE
                if is_active
                else Item.AvailabilityChoices.UNAVAILABLE
            )

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        instance.save()

        if image_urls is not None:
            self._sync_images(instance, image_urls)

        return instance


class ImageUploadSerializer(serializers.Serializer):
    file = serializers.ImageField()

    def validate_file(self, file):
        if not file.content_type.startswith("image/"):
            raise serializers.ValidationError("Envie apenas imagens.")
        if file.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("Imagem deve ter no maximo 5MB.")
        return file


class RecommendedItemSerializer(ItemSerializer):
    reason = serializers.SerializerMethodField()

    class Meta(ItemSerializer.Meta):
        fields = ItemSerializer.Meta.fields + ["reason"]

    def get_reason(self, obj) -> dict:
        return self.context["reasons"][obj.id]
