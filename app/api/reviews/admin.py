from django.contrib import admin

from .models import Review


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("id", "reviewer", "reviewed_user", "item_rating", "user_rating", "is_deleted", "created_at")
    list_filter = ("is_deleted", "user_rating", "item_rating", "created_at")
    search_fields = ("reviewer__username", "reviewed_user__username", "description")
    raw_id_fields = ("loan", "reviewer", "reviewed_user")
