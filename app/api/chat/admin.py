from django.contrib import admin

from .models import Conversation, Message


class ReadOnlyAdmin(admin.ModelAdmin):
    """Conversas são consultadas para mediar disputas, nunca editadas."""

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Conversation)
class ConversationAdmin(ReadOnlyAdmin):
    list_display = ("id", "item", "created_at", "updated_at")
    search_fields = ("participants__username", "item__name")


@admin.register(Message)
class MessageAdmin(ReadOnlyAdmin):
    list_display = ("id", "conversation", "sender", "created_at", "is_read")
    list_filter = ("is_read", "created_at")
    search_fields = ("content", "sender__username")
