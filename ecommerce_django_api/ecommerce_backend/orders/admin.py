from django.contrib import admin
from django.utils.html import format_html
from .models import Order, OrderItem, OrderStatusHistory


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ["product_name", "product_sku", "unit_price", "quantity", "line_total_display"]
    exclude = ["product"]

    def line_total_display(self, obj):
        return f"${obj.line_total}"
    line_total_display.short_description = "Line Total"


class OrderStatusHistoryInline(admin.TabularInline):
    model = OrderStatusHistory
    extra = 0
    readonly_fields = ["from_status", "to_status", "changed_by", "note", "created_at"]
    can_delete = False
    ordering = ["-created_at"]


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = [
        "order_number", "user_email", "status_badge", "total_price",
        "item_count", "created_at",
    ]
    list_filter = ["status", "created_at"]
    search_fields = ["order_number", "user__email", "shipping_name"]
    readonly_fields = [
        "id", "order_number", "subtotal", "shipping_cost", "tax",
        "total_price", "created_at", "updated_at",
    ]
    ordering = ["-created_at"]
    inlines = [OrderItemInline, OrderStatusHistoryInline]
    date_hierarchy = "created_at"

    fieldsets = (
        ("Order Info", {"fields": ("id", "order_number", "user", "status", "notes")}),
        ("Shipping", {
            "fields": (
                "shipping_name", "shipping_street", "shipping_city",
                "shipping_state", "shipping_postal_code", "shipping_country",
            )
        }),
        ("Pricing", {"fields": ("subtotal", "shipping_cost", "tax", "total_price")}),
        ("Payment", {"fields": ("payment_intent_id",)}),
        ("Timestamps", {"fields": ("created_at", "updated_at"), "classes": ("collapse",)}),
    )

    def user_email(self, obj):
        return obj.user.email
    user_email.short_description = "Customer"
    user_email.admin_order_field = "user__email"

    def status_badge(self, obj):
        colors = {
            "pending": "#f59e0b",
            "confirmed": "#3b82f6",
            "paid": "#10b981",
            "processing": "#6366f1",
            "shipped": "#8b5cf6",
            "delivered": "#22c55e",
            "cancelled": "#ef4444",
            "refunded": "#6b7280",
        }
        color = colors.get(obj.status, "#9ca3af")
        return format_html(
            '<span style="background:{};color:#fff;padding:3px 8px;border-radius:12px;'
            'font-size:11px;font-weight:600">{}</span>',
            color,
            obj.get_status_display(),
        )
    status_badge.short_description = "Status"
    status_badge.admin_order_field = "status"


@admin.register(OrderStatusHistory)
class OrderStatusHistoryAdmin(admin.ModelAdmin):
    list_display = ["order", "from_status", "to_status", "changed_by", "created_at"]
    list_filter = ["to_status"]
    search_fields = ["order__order_number", "changed_by__email"]
    readonly_fields = ["created_at"]
