from rest_framework import serializers
from accounts.serializers import AddressSerializer
from .models import Order, OrderItem, OrderStatusHistory


class OrderItemSerializer(serializers.ModelSerializer):
    line_total = serializers.ReadOnlyField()

    class Meta:
        model = OrderItem
        fields = ["id", "product", "product_name", "product_sku",
                  "unit_price", "quantity", "line_total"]


class OrderStatusHistorySerializer(serializers.ModelSerializer):
    changed_by_email = serializers.ReadOnlyField(source="changed_by.email")

    class Meta:
        model = OrderStatusHistory
        fields = ["from_status", "to_status", "changed_by_email", "note", "created_at"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = OrderStatusHistorySerializer(many=True, read_only=True)
    item_count = serializers.ReadOnlyField()
    can_cancel = serializers.ReadOnlyField()

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "status", "subtotal", "shipping_cost",
            "tax", "total_price", "shipping_name", "shipping_street",
            "shipping_city", "shipping_state", "shipping_postal_code",
            "shipping_country", "notes", "payment_intent_id",
            "item_count", "can_cancel", "items", "status_history",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "order_number", "subtotal", "shipping_cost", "tax",
            "total_price", "payment_intent_id", "created_at", "updated_at",
        ]


class OrderListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for order lists."""
    item_count = serializers.ReadOnlyField()

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "status", "total_price",
            "item_count", "created_at",
        ]


class CreateOrderSerializer(serializers.Serializer):
    """Validates the shipping address before creating an order from cart."""
    shipping_address_id = serializers.IntegerField(required=False)

    # Manual address fields (used when no saved address is provided)
    shipping_name = serializers.CharField(max_length=200, required=False)
    shipping_street = serializers.CharField(max_length=255, required=False)
    shipping_city = serializers.CharField(max_length=100, required=False)
    shipping_state = serializers.CharField(max_length=100, required=False)
    shipping_postal_code = serializers.CharField(max_length=20, required=False)
    shipping_country = serializers.CharField(max_length=100, required=False, default="US")
    notes = serializers.CharField(allow_blank=True, required=False)

    def validate(self, attrs):
        user = self.context["request"].user

        if attrs.get("shipping_address_id"):
            from accounts.models import Address
            try:
                addr = Address.objects.get(id=attrs["shipping_address_id"], user=user)
                attrs["resolved_address"] = addr
            except Address.DoesNotExist:
                raise serializers.ValidationError(
                    {"shipping_address_id": "Address not found."}
                )
        else:
            required = ["shipping_name", "shipping_street", "shipping_city",
                        "shipping_state", "shipping_postal_code"]
            missing = [f for f in required if not attrs.get(f)]
            if missing:
                raise serializers.ValidationError(
                    {f: "This field is required." for f in missing}
                )
            attrs["resolved_address"] = None

        return attrs


class UpdateOrderStatusSerializer(serializers.Serializer):
    """Admin-only: change the status of an order."""
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(allow_blank=True, required=False, default="")
