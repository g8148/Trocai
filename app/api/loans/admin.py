from django.contrib import admin

from .models import Loan


@admin.register(Loan)
class LoanAdmin(admin.ModelAdmin):
    list_display = ("id", "item", "lender", "borrower", "status", "pickup_date", "expected_return_date")
    list_filter = ("status", "pickup_date", "expected_return_date")
    search_fields = ("item__name", "lender__username", "borrower__username")
    raw_id_fields = ("item", "lender", "borrower", "conversation")
    date_hierarchy = "requested_at"
