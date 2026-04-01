"""
Order service — encapsulates the cart-to-order conversion logic.
"""

import logging
from decimal import Decimal
from django.db import transaction
from django.conf import settings
from cart.models import Cart
from cart.services import clear_cart
from .models import Order, OrderItem, OrderStatusHistory

logger = logging.getLogger("ecommerce")

# Simple shipping / tax calculation — replace with real logic as needed
SHIPPING_THRESHOLD = Decimal("50.00")  # Free shipping above this subtotal
FLAT_SHIPPING_COST = Decimal("5.99")
TAX_RATE = Decimal("0.08")             # 8% tax


@transaction.atomic
def create_order_from_cart(cart: Cart, user, validated_data: dict) -> Order:
    """
    Convert a Cart into an Order.
    1. Validates stock for every item.
    2. Decrements stock.
    3. Creates Order + OrderItems.
    4. Clears the cart.
    """
    items = list(cart.items.select_related("product").select_for_update())

    if not items:
        raise ValueError("Your cart is empty.")

    # --- Stock validation ---
    errors = []
    for item in items:
        if item.product.stock < item.quantity:
            errors.append(
                f"'{item.product.name}': only {item.product.stock} left in stock."
            )
    if errors:
        raise ValueError("Stock issues: " + " | ".join(errors))

    # --- Price calculation ---
    subtotal = sum(item.line_total for item in items)
    shipping_cost = Decimal("0") if subtotal >= SHIPPING_THRESHOLD else FLAT_SHIPPING_COST
    tax = (subtotal * TAX_RATE).quantize(Decimal("0.01"))
    total_price = subtotal + shipping_cost + tax

    # --- Resolve shipping address ---
    addr = validated_data.get("resolved_address")
    if addr:
        shipping_kwargs = {
            "shipping_name": addr.full_name,
            "shipping_street": addr.street_address,
            "shipping_city": addr.city,
            "shipping_state": addr.state,
            "shipping_postal_code": addr.postal_code,
            "shipping_country": addr.country,
        }
    else:
        shipping_kwargs = {
            "shipping_name": validated_data["shipping_name"],
            "shipping_street": validated_data["shipping_street"],
            "shipping_city": validated_data["shipping_city"],
            "shipping_state": validated_data["shipping_state"],
            "shipping_postal_code": validated_data["shipping_postal_code"],
            "shipping_country": validated_data.get("shipping_country", "US"),
        }

    # --- Create Order ---
    order = Order.objects.create(
        user=user,
        subtotal=subtotal,
        shipping_cost=shipping_cost,
        tax=tax,
        total_price=total_price,
        notes=validated_data.get("notes", ""),
        **shipping_kwargs,
    )

    # --- Create OrderItems & decrement stock ---
    order_items = []
    for item in items:
        order_items.append(
            OrderItem(
                order=order,
                product=item.product,
                product_name=item.product.name,
                product_sku=item.product.sku,
                unit_price=item.product.price,
                quantity=item.quantity,
            )
        )
        # Decrement stock
        item.product.__class__.objects.filter(pk=item.product.pk).update(
            stock=item.product.stock - item.quantity
        )

    OrderItem.objects.bulk_create(order_items)

    # --- Initial status history entry ---
    OrderStatusHistory.objects.create(
        order=order,
        from_status="",
        to_status=Order.Status.PENDING,
        changed_by=user,
        note="Order created.",
    )

    # --- Clear cart ---
    clear_cart(cart)

    logger.info("Order %s created for user %s (total: %s)", order.order_number, user.email, total_price)
    return order


@transaction.atomic
def update_order_status(order: Order, new_status: str, changed_by, note: str = "") -> Order:
    """Transition an order to a new status and record the history."""
    from_status = order.status

    valid_transitions = {
        Order.Status.PENDING: [Order.Status.CONFIRMED, Order.Status.CANCELLED],
        Order.Status.CONFIRMED: [Order.Status.PAID, Order.Status.CANCELLED],
        Order.Status.PAID: [Order.Status.PROCESSING, Order.Status.REFUNDED],
        Order.Status.PROCESSING: [Order.Status.SHIPPED],
        Order.Status.SHIPPED: [Order.Status.DELIVERED],
        Order.Status.DELIVERED: [Order.Status.REFUNDED],
        Order.Status.CANCELLED: [],
        Order.Status.REFUNDED: [],
    }

    allowed = valid_transitions.get(from_status, [])
    # Admins can force any transition
    if not getattr(changed_by, "is_admin", False) and new_status not in allowed:
        raise ValueError(f"Cannot transition from '{from_status}' to '{new_status}'.")

    order.status = new_status
    order.save(update_fields=["status", "updated_at"])

    OrderStatusHistory.objects.create(
        order=order,
        from_status=from_status,
        to_status=new_status,
        changed_by=changed_by,
        note=note,
    )

    logger.info(
        "Order %s: %s → %s by %s",
        order.order_number, from_status, new_status, changed_by.email,
    )
    return order
