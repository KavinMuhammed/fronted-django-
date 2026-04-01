"""
Cart service layer — keeps views thin and business logic testable.
"""

import logging
from django.db import transaction
from .models import Cart, CartItem

logger = logging.getLogger("ecommerce")


def get_or_create_cart(request) -> Cart:
    """
    Returns the Cart for the current request.
    - Authenticated: looks up or creates cart tied to the user.
    - Anonymous: looks up or creates cart tied to the session key.
    On login the guest cart is merged into the user cart automatically
    via the `merge_guest_cart_on_login` signal (accounts/signals.py).
    """
    if request.user.is_authenticated:
        cart, _ = Cart.objects.get_or_create(user=request.user)
        return cart

    # Ensure the session exists so we get a stable key
    if not request.session.session_key:
        request.session.create()

    session_key = request.session.session_key
    cart, _ = Cart.objects.get_or_create(session_key=session_key)
    return cart


@transaction.atomic
def add_item(cart: Cart, product, quantity: int) -> CartItem:
    """
    Add `quantity` units of `product` to `cart`.
    If the item already exists, increment its quantity (capped by stock).
    """
    item, created = CartItem.objects.select_for_update().get_or_create(
        cart=cart,
        product=product,
        defaults={"quantity": quantity},
    )

    if not created:
        new_qty = item.quantity + quantity
        if new_qty > product.stock:
            raise ValueError(f"Cannot add {quantity} more — only {product.stock - item.quantity} additional units available.")
        item.quantity = new_qty
        item.save(update_fields=["quantity", "updated_at"])

    logger.debug("Cart %s: added %d× %s", cart.id, quantity, product.name)
    return item


@transaction.atomic
def update_item(cart: Cart, item_id: int, quantity: int) -> CartItem:
    """Set the quantity of a specific cart item."""
    try:
        item = CartItem.objects.select_for_update().get(id=item_id, cart=cart)
    except CartItem.DoesNotExist:
        raise ValueError("Cart item not found.")

    if quantity > item.product.stock:
        raise ValueError(f"Only {item.product.stock} units available.")

    item.quantity = quantity
    item.save(update_fields=["quantity", "updated_at"])
    return item


@transaction.atomic
def remove_item(cart: Cart, item_id: int) -> None:
    """Remove a single item from the cart."""
    deleted, _ = CartItem.objects.filter(id=item_id, cart=cart).delete()
    if not deleted:
        raise ValueError("Cart item not found.")


def clear_cart(cart: Cart) -> None:
    """Remove all items from the cart (used after order placement)."""
    cart.items.all().delete()


@transaction.atomic
def merge_guest_cart(guest_cart: Cart, user_cart: Cart) -> None:
    """
    Merge items from `guest_cart` into `user_cart`.
    Called when a guest logs in and already has a cart.
    """
    for guest_item in guest_cart.items.select_related("product"):
        try:
            add_item(user_cart, guest_item.product, guest_item.quantity)
        except ValueError:
            # If stock is insufficient, skip that item
            pass

    guest_cart.delete()
    logger.info("Merged guest cart into user cart %s", user_cart.id)
