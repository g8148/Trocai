from django.contrib import admin

from .models import Report


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("id", "target_type", "reason", "reporter", "status", "created_at")
    list_filter = ("status", "target_type")
    search_fields = ("reason", "description", "reporter__username", "reporter__email")
    raw_id_fields = ("reporter", "target_user", "target_item", "target_loan")
    date_hierarchy = "created_at"
    actions = ("mark_reviewing", "mark_resolved", "mark_dismissed")

    def _set_status(self, request, queryset, new_status):
        updated = queryset.update(status=new_status)
        self.message_user(request, f"{updated} denúncia(s) atualizada(s).")

    @admin.action(description="Marcar como em análise")
    def mark_reviewing(self, request, queryset):
        self._set_status(request, queryset, Report.StatusChoices.REVIEWING)

    @admin.action(description="Marcar como resolvida")
    def mark_resolved(self, request, queryset):
        self._set_status(request, queryset, Report.StatusChoices.RESOLVED)

    @admin.action(description="Descartar")
    def mark_dismissed(self, request, queryset):
        self._set_status(request, queryset, Report.StatusChoices.DISMISSED)
