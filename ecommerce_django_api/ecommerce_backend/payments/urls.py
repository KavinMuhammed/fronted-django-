from django.urls import path
from .views import (
    CreatePaymentIntentView,
    MockPaymentConfirmView,
    StripeWebhookView,
    PaymentHistoryView,
    RefundView,
)

app_name = "payments"

urlpatterns = [
    path("create-intent/", CreatePaymentIntentView.as_view(), name="create-intent"),
    path("mock-confirm/", MockPaymentConfirmView.as_view(), name="mock-confirm"),
    path("webhook/", StripeWebhookView.as_view(), name="stripe-webhook"),
    path("history/", PaymentHistoryView.as_view(), name="payment-history"),
    path("<uuid:payment_id>/refund/", RefundView.as_view(), name="refund"),
]
