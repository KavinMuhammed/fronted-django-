from rest_framework import serializers
from .models import Payment


class PaymentIntentCreateSerializer(serializers.Serializer):
    """Request body for creating a Stripe PaymentIntent."""
    order_id = serializers.UUIDField()


class PaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            "id", "order", "stripe_payment_intent_id",
            "stripe_client_secret", "amount", "currency",
            "status", "failure_reason", "created_at",
        ]
        read_only_fields = fields


class RefundSerializer(serializers.Serializer):
    """Admin: trigger a full refund for a payment."""
    reason = serializers.CharField(
        allow_blank=True, required=False, default="",
        help_text="Optional reason sent to Stripe.",
    )
