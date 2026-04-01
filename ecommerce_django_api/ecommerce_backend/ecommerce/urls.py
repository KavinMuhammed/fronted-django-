"""
Root URL configuration for the eCommerce API.
All routes are namespaced under /api/
"""

from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularSwaggerView,
    SpectacularRedocView,
)

urlpatterns = [
    # ── Django Admin ──────────────────────────────────────────
    path("admin/", admin.site.urls),

    # ── API Apps ──────────────────────────────────────────────
    path("api/auth/", include("accounts.urls", namespace="accounts")),
    path("api/products/", include("products.urls", namespace="products")),
    path("api/cart/", include("cart.urls", namespace="cart")),
    path("api/orders/", include("orders.urls", namespace="orders")),
    path("api/payments/", include("payments.urls", namespace="payments")),

    # ── API Schema & Docs ─────────────────────────────────────
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
    urlpatterns += static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# Customize admin headers
admin.site.site_header = "eCommerce Administration"
admin.site.site_title = "eCommerce Admin"
admin.site.index_title = "Dashboard"
