from django.contrib import admin
from .models import Cart, CartItem


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0
    readonly_fields = ["line_total", "added_at"]
    raw_id_fields = ["product"]

    def line_total(self, obj):
        return f"${obj.line_total}"
    line_total.short_description = "Line Total"


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ["id", "user", "session_key", "total_items", "subtotal_display", "updated_at"]
    search_fields = ["user__email", "session_key"]
    readonly_fields = ["id", "created_at", "updated_at"]
    inlines = [CartItemInline]

    def subtotal_display(self, obj):
        return f"${obj.subtotal}"
    subtotal_display.short_description = "Subtotal"
