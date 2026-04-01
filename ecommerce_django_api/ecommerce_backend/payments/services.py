"""
Stripe payment service.

When STRIPE_SECRET_KEY starts with "sk_test_mock" the service operates in
**mock mode** — it returns realistic-looking but fake PaymentIntent data so
the project runs end-to-end without a real Stripe account.

Replace with your real Stripe key and the real API calls take over automatically.
"""

import uuid
import logging
from decimal import Decimal

from django.conf import settings
from django.db import transaction

from orders.models import Order
from orders.services import update_order_status
from .models import Payment

logger = logging.getLogger("ecommerce")

# ── Stripe import (graceful fallback) ─────────────────────────────────────────
try:
    import stripe

    stripe.api_key = settings.STRIPE_SECRET_KEY
    STRIPE_AVAILABLE = not settings.STRIPE_SECRET_KEY.startswith("sk_test_mock")
except ImportError:
    STRIPE_AVAILABLE = False


# ──────────────────────────────────────────────────────────────────────────────
#  Internal helpers
# ──────────────────────────────────────────────────────────────────────────────

def _dollars_to_cents(amount: Decimal) -> int:
    return int(amount * 100)


def _mock_payment_intent(order: Order) -> dict:
    """Return a fake PaymentIntent object for development / CI."""
    fake_id = f"pi_mock_{uuid.uuid4().hex[:24]}"
    fake_secret = f"{fake_id}_secret_{uuid.uuid4().hex[:16]}"
    return {
        "id": fake_id,
        "client_secret": fake_secret,
        "amount": _dollars_to_cents(order.total_price),
        "currency": "usd",
        "status": "requires_payment_method",
    }


# ──────────────────────────────────────────────────────────────────────────────
#  Public API
# ──────────────────────────────────────────────────────────────────────────────

@transaction.atomic
def create_payment_intent(order: Order, user) -> Payment:
    """
    Create a Stripe PaymentIntent for `order` and record it in the DB.
    Returns the Payment object (including client_secret for the frontend).
    """
    # Guard: don't create duplicate intents for already-paid orders
    if order.status not in (Order.Status.PENDING, Order.Status.CONFIRMED):
        raise ValueError(f"Order is already in '{order.status}' state; cannot create a new payment intent.")

    if STRIPE_AVAILABLE:
        intent = stripe.PaymentIntent.create(
            amount=_dollars_to_cents(order.total_price),
            currency="usd",
            metadata={
                "order_id": str(order.id),
                "order_number": order.order_number,
                "user_email": user.email,
            },
            receipt_email=user.email,
        )
    else:
        intent = _mock_payment_intent(order)
        logger.warning("Stripe mock mode — using fake PaymentIntent for order %s", order.order_number)

    payment = Payment.objects.create(
        order=order,
        user=user,
        stripe_payment_intent_id=intent["id"],
        stripe_client_secret=intent["client_secret"],
        amount=order.total_price,
        currency=intent["currency"],
        status=Payment.Status.PENDING,
    )

    # Link the intent ID back to the order for reference
    order.payment_intent_id = intent["id"]
    order.save(update_fields=["payment_intent_id"])

    logger.info("PaymentIntent created: %s for order %s", intent["id"], order.order_number)
    return payment


@transaction.atomic
def handle_payment_success(payment_intent_id: str, changed_by=None) -> Payment:
    """
    Called by the Stripe webhook (or the mock confirm endpoint).
    Marks the payment as succeeded and advances the order to 'paid'.
    """
    try:
        payment = Payment.objects.select_related("order__user").get(
            stripe_payment_intent_id=payment_intent_id
        )
    except Payment.DoesNotExist:
        raise ValueError(f"No payment found for intent {payment_intent_id}")

    payment.status = Payment.Status.SUCCEEDED
    payment.save(update_fields=["status", "updated_at"])

    actor = changed_by or payment.order.user
    update_order_status(
        payment.order,
        Order.Status.PAID,
        actor,
        note=f"Payment succeeded (intent: {payment_intent_id})",
    )

    logger.info("Payment succeeded: %s → order %s marked PAID", payment_intent_id, payment.order.order_number)
    return payment


@transaction.atomic
def handle_payment_failure(payment_intent_id: str, reason: str = "") -> Payment:
    """Called when Stripe reports a failed payment."""
    try:
        payment = Payment.objects.get(stripe_payment_intent_id=payment_intent_id)
    except Payment.DoesNotExist:
        raise ValueError(f"No payment found for intent {payment_intent_id}")

    payment.status = Payment.Status.FAILED
    payment.failure_reason = reason
    payment.save(update_fields=["status", "failure_reason", "updated_at"])

    logger.warning("Payment failed: %s — %s", payment_intent_id, reason)
    return payment


@transaction.atomic
def refund_payment(payment: Payment, reason: str = "", admin_user=None) -> Payment:
    """Issue a full refund via Stripe and update the order status."""
    if payment.status != Payment.Status.SUCCEEDED:
        raise ValueError("Only succeeded payments can be refunded.")

    if STRIPE_AVAILABLE:
        stripe.Refund.create(
            payment_intent=payment.stripe_payment_intent_id,
            reason="requested_by_customer" if not reason else None,
            metadata={"reason": reason},
        )
    else:
        logger.warning("Stripe mock mode — simulating refund for %s", payment.stripe_payment_intent_id)

    payment.status = Payment.Status.REFUNDED
    payment.save(update_fields=["status", "updated_at"])

    actor = admin_user or payment.user
    update_order_status(
        payment.order,
        Order.Status.REFUNDED,
        actor,
        note=f"Refund issued. Reason: {reason or 'N/A'}",
    )

    logger.info("Refund issued for payment %s", payment.stripe_payment_intent_id)
    return payment
