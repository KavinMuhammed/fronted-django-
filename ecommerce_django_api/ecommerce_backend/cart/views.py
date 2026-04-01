"""
Cart API — works for both authenticated users and anonymous guests.
Guest identity is based on Django session key.
"""

import logging
from rest_framework import permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import CartItem
from .serializers import CartSerializer, AddToCartSerializer, UpdateCartItemSerializer
from . import services

logger = logging.getLogger("ecommerce")
SUCCESS = {"success": True}


class CartView(APIView):
    """
    GET  /api/cart/  – retrieve the current cart (auth or guest)
    DELETE /api/cart/ – clear all items
    """

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        cart = services.get_or_create_cart(request)
        serializer = CartSerializer(cart, context={"request": request})
        return Response({**SUCCESS, "cart": serializer.data})

    def delete(self, request):
        cart = services.get_or_create_cart(request)
        services.clear_cart(cart)
        return Response({**SUCCESS, "message": "Cart cleared."})


class CartItemAddView(APIView):
    """
    POST /api/cart/items/ – add a product to the cart
    Body: { "product_id": "<uuid>", "quantity": 1 }
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = AddToCartSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = services.get_or_create_cart(request)
        product = serializer.validated_data["product"]
        quantity = serializer.validated_data["quantity"]

        try:
            item = services.add_item(cart, product, quantity)
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"code": "STOCK_ERROR", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart.refresh_from_db()
        return Response(
            {
                **SUCCESS,
                "message": f"Added {quantity}× '{product.name}' to cart.",
                "cart": CartSerializer(cart, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class CartItemDetailView(APIView):
    """
    PATCH  /api/cart/items/{item_id}/ – update quantity
    DELETE /api/cart/items/{item_id}/ – remove item
    """

    permission_classes = [permissions.AllowAny]

    def _get_cart(self, request):
        return services.get_or_create_cart(request)

    def patch(self, request, item_id):
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cart = self._get_cart(request)
        try:
            services.update_item(cart, item_id, serializer.validated_data["quantity"])
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"code": "CART_ERROR", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart.refresh_from_db()
        return Response({**SUCCESS, "cart": CartSerializer(cart, context={"request": request}).data})

    def delete(self, request, item_id):
        cart = self._get_cart(request)
        try:
            services.remove_item(cart, item_id)
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"code": "CART_ERROR", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart.refresh_from_db()
        return Response({**SUCCESS, "message": "Item removed.", "cart": CartSerializer(cart).data})
