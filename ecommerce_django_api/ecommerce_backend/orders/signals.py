"""
Signals for the orders app.
- Send confirmation email when an order is created.
- Send status-update email when an order status changes.
"""

import logging
from django.db.models.signals import post_save
from django.dispatch import receiver, Signal
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger("ecommerce")

# Custom signal fired after a successful status transition
order_status_changed = Signal()  # provides: order, from_status, to_status


@receiver(post_save, sender="orders.Order")
def send_order_confirmation(sender, instance, created, **kwargs):
    """Fire a confirmation email when a brand-new order is saved."""
    if not created:
        return

    try:
        send_mail(
            subject=f"Order Confirmed – #{instance.order_number}",
            message=(
                f"Hi {instance.user.first_name or instance.user.email},\n\n"
                f"Thank you for your order!\n\n"
                f"Order number : {instance.order_number}\n"
                f"Total        : ${instance.total_price}\n"
                f"Status       : {instance.get_status_display()}\n\n"
                f"We'll notify you when your order ships.\n\n"
                f"— The eCommerce Team"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[instance.user.email],
            fail_silently=True,
        )
        logger.info("Order confirmation email sent: %s", instance.order_number)
    except Exception as exc:
        logger.error("Failed to send order confirmation email: %s", exc)


@receiver(order_status_changed)
def send_status_update_email(sender, order, from_status, to_status, **kwargs):
    """Notify the customer whenever their order status changes."""
    status_messages = {
        "paid": "Your payment was received and your order is being processed.",
        "shipped": "Great news — your order is on its way!",
        "delivered": "Your order has been delivered. Enjoy!",
        "cancelled": "Your order has been cancelled.",
        "refunded": "Your refund has been processed.",
    }

    message_body = status_messages.get(to_status)
    if not message_body:
        return  # No email for minor status transitions (pending → confirmed, etc.)

    try:
        send_mail(
            subject=f"Order Update – #{order.order_number}",
            message=(
                f"Hi {order.user.first_name or order.user.email},\n\n"
                f"{message_body}\n\n"
                f"Order number : {order.order_number}\n"
                f"New status   : {order.get_status_display()}\n\n"
                f"— The eCommerce Team"
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[order.user.email],
            fail_silently=True,
        )
        logger.info(
            "Status update email sent: %s (%s → %s)",
            order.order_number, from_status, to_status,
        )
    except Exception as exc:
        logger.error("Failed to send status update email: %s", exc)
