from django.contrib import admin
from django.utils.html import format_html
from .models import Category, Product, ProductImage, Review


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ["name", "slug", "parent", "is_active", "product_count"]
    list_filter = ["is_active", "parent"]
    search_fields = ["name", "slug"]
    prepopulated_fields = {"slug": ("name",)}
    ordering = ["name"]

    def product_count(self, obj):
        return obj.products.filter(is_active=True).count()
    product_count.short_description = "Active Products"


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1
    fields = ["image", "alt_text", "is_primary", "order"]


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = [
        "name", "sku", "category", "price", "compare_price",
        "stock", "is_active", "is_featured", "thumbnail",
    ]
    list_filter = ["is_active", "is_featured", "category"]
    search_fields = ["name", "sku", "description"]
    prepopulated_fields = {"slug": ("name",)}
    list_editable = ["price", "stock", "is_active", "is_featured"]
    readonly_fields = ["id", "created_at", "updated_at"]
    inlines = [ProductImageInline]
    ordering = ["-created_at"]

    fieldsets = (
        ("Basic Info", {"fields": ("id", "name", "slug", "sku", "description", "category")}),
        ("Pricing", {"fields": ("price", "compare_price")}),
        ("Inventory", {"fields": ("stock", "weight")}),
        ("Media", {"fields": ("image",)}),
        ("Status", {"fields": ("is_active", "is_featured")}),
        ("Timestamps", {"fields": ("created_at", "updated_at"), "classes": ("collapse",)}),
    )

    def thumbnail(self, obj):
        img = obj.images.filter(is_primary=True).first()
        src = img.image.url if img else (obj.image.url if obj.image else None)
        if src:
            return format_html('<img src="{}" width="50" height="50" style="object-fit:cover;border-radius:4px" />', src)
        return "—"
    thumbnail.short_description = "Image"


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["product", "user", "rating", "is_approved", "created_at"]
    list_filter = ["is_approved", "rating"]
    search_fields = ["product__name", "user__email"]
    list_editable = ["is_approved"]
    raw_id_fields = ["product", "user"]
