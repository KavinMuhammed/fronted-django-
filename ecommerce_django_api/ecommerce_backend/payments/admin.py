from django.contrib import admin
from .models import Payment


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        "stripe_payment_intent_id", "order_number", "user_email",
        "amount", "currency", "status", "created_at",
    ]
    list_filter = ["status", "currency"]
    search_fields = [
        "stripe_payment_intent_id", "order__order_number", "user__email",
    ]
    readonly_fields = [
        "id", "stripe_payment_intent_id", "stripe_client_secret",
        "amount", "currency", "created_at", "updated_at",
    ]
    ordering = ["-created_at"]

    def order_number(self, obj):
        return obj.order.order_number
    order_number.short_description = "Order"
    order_number.admin_order_field = "order__order_number"

    def user_email(self, obj):
        return obj.user.email
    user_email.short_description = "Customer"
