"""
Order ViewSet — users manage their own orders; admins manage all.
"""

import logging
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend

from cart.services import get_or_create_cart
from ecommerce.permissions import IsAdminUser, IsOwnerOrAdmin
from .models import Order
from .serializers import (
    OrderSerializer,
    OrderListSerializer,
    CreateOrderSerializer,
    UpdateOrderStatusSerializer,
)
from .services import create_order_from_cart, update_order_status
from . import signals  # noqa – ensure signals are registered

logger = logging.getLogger("ecommerce")
SUCCESS = {"success": True}


class OrderViewSet(viewsets.GenericViewSet):
    """
    GET    /api/orders/              – user's own orders
    POST   /api/orders/              – create order from cart
    GET    /api/orders/{id}/         – retrieve single order
    POST   /api/orders/{id}/cancel/  – user cancel (if allowed)

    Admin extras:
    GET    /api/orders/all/          – all orders
    PATCH  /api/orders/{id}/status/  – update status
    """

    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["status"]
    ordering_fields = ["created_at", "total_price"]
    ordering = ["-created_at"]

    def get_queryset(self):
        qs = Order.objects.prefetch_related("items", "status_history").select_related("user")
        if self.request.user.is_admin:
            return qs
        return qs.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.action == "list":
            return OrderListSerializer
        return OrderSerializer

    # ── Standard actions ─────────────────────────────────

    def list(self, request):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = OrderListSerializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        return Response({**SUCCESS, "orders": OrderListSerializer(qs, many=True).data})

    def retrieve(self, request, pk=None):
        order = self.get_object()
        self.check_object_permissions(request, order)
        return Response({**SUCCESS, "order": OrderSerializer(order).data})

    def create(self, request):
        serializer = CreateOrderSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)

        cart = get_or_create_cart(request)

        try:
            order = create_order_from_cart(cart, request.user, serializer.validated_data)
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"code": "ORDER_ERROR", "message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {**SUCCESS, "order": OrderSerializer(order).data},
            status=status.HTTP_201_CREATED,
        )

    # ── User action: cancel ───────────────────────────────

    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        order = self.get_object()

        if order.user != request.user and not request.user.is_admin:
            return Response(
                {"success": False, "error": {"message": "Not authorised."}},
                status=status.HTTP_403_FORBIDDEN,
            )

        if not order.can_cancel():
            return Response(
                {"success": False, "error": {"message": f"Order in '{order.status}' state cannot be cancelled."}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            order = update_order_status(order, Order.Status.CANCELLED, request.user, note="Cancelled by customer.")
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({**SUCCESS, "order": OrderSerializer(order).data})

    # ── Admin actions ────────────────────────────────────

    @action(
        detail=False, methods=["get"], url_path="all",
        permission_classes=[IsAdminUser],
    )
    def all_orders(self, request):
        qs = self.filter_queryset(
            Order.objects.prefetch_related("items", "status_history").select_related("user")
        )
        page = self.paginate_queryset(qs)
        if page is not None:
            return self.get_paginated_response(OrderListSerializer(page, many=True).data)
        return Response({**SUCCESS, "orders": OrderListSerializer(qs, many=True).data})

    @action(
        detail=True, methods=["patch"], url_path="status",
        permission_classes=[IsAdminUser],
    )
    def update_status(self, request, pk=None):
        order = self.get_object()
        serializer = UpdateOrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            order = update_order_status(
                order,
                serializer.validated_data["status"],
                request.user,
                note=serializer.validated_data.get("note", ""),
            )
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({**SUCCESS, "order": OrderSerializer(order).data})
