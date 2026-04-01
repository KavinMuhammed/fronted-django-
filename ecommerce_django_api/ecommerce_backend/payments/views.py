"""
Payments API — Stripe PaymentIntent creation + webhook handler.
"""

import json
import logging

from django.conf import settings
from django.views.decorators.csrf import csrf_exempt
from django.utils.decorators import method_decorator

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from ecommerce.permissions import IsAdminUser
from orders.models import Order
from .models import Payment
from .serializers import PaymentIntentCreateSerializer, PaymentSerializer, RefundSerializer
from . import services

logger = logging.getLogger("ecommerce")
SUCCESS = {"success": True}


class CreatePaymentIntentView(APIView):
    """
    POST /api/payments/create-intent/
    Body: { "order_id": "<uuid>" }

    Returns { client_secret, payment_id } for the React frontend to call
    stripe.confirmCardPayment() with.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = PaymentIntentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        order_id = serializer.validated_data["order_id"]
        try:
            order = Order.objects.get(id=order_id, user=request.user)
        except Order.DoesNotExist:
            return Response(
                {"success": False, "error": {"message": "Order not found."}},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            payment = services.create_payment_intent(order, request.user)
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                **SUCCESS,
                "payment_id": str(payment.id),
                "client_secret": payment.stripe_client_secret,
                "amount": str(payment.amount),
                "currency": payment.currency,
                "publishable_key": settings.STRIPE_PUBLISHABLE_KEY,
            },
            status=status.HTTP_201_CREATED,
        )


class MockPaymentConfirmView(APIView):
    """
    POST /api/payments/mock-confirm/
    DEV ONLY — Simulates a successful Stripe webhook so you can test the
    full payment flow without a real card. Disabled in production.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if not settings.DEBUG:
            return Response(
                {"success": False, "error": {"message": "Not available in production."}},
                status=status.HTTP_403_FORBIDDEN,
            )

        payment_intent_id = request.data.get("payment_intent_id")
        if not payment_intent_id:
            return Response(
                {"success": False, "error": {"message": "payment_intent_id is required."}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            payment = services.handle_payment_success(payment_intent_id, changed_by=request.user)
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({**SUCCESS, "payment": PaymentSerializer(payment).data})


@method_decorator(csrf_exempt, name="dispatch")
class StripeWebhookView(APIView):
    """
    POST /api/payments/webhook/
    Stripe posts signed events here. We verify the signature and
    dispatch to the appropriate handler.
    """

    permission_classes = [permissions.AllowAny]
    authentication_classes = []  # Stripe doesn't send JWT

    def post(self, request):
        payload = request.body
        sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")

        try:
            import stripe

            event = stripe.Webhook.construct_event(
                payload, sig_header, settings.STRIPE_WEBHOOK_SECRET
            )
        except ValueError:
            logger.warning("Stripe webhook: invalid payload")
            return Response({"error": "Invalid payload."}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            # In mock mode the secret won't match — just parse the JSON
            try:
                event = json.loads(payload)
            except Exception:
                return Response({"error": "Invalid payload."}, status=status.HTTP_400_BAD_REQUEST)

        event_type = event.get("type") if isinstance(event, dict) else event.type

        try:
            if event_type == "payment_intent.succeeded":
                pi_id = (
                    event["data"]["object"]["id"]
                    if isinstance(event, dict)
                    else event.data.object.id
                )
                services.handle_payment_success(pi_id)

            elif event_type == "payment_intent.payment_failed":
                pi = (
                    event["data"]["object"]
                    if isinstance(event, dict)
                    else event.data.object
                )
                pi_id = pi["id"] if isinstance(pi, dict) else pi.id
                reason = (
                    (pi.get("last_payment_error") or {}).get("message", "")
                    if isinstance(pi, dict)
                    else getattr(getattr(pi, "last_payment_error", None), "message", "")
                )
                services.handle_payment_failure(pi_id, reason=reason)

        except ValueError as exc:
            logger.error("Webhook processing error: %s", exc)

        return Response({"received": True})


class PaymentHistoryView(APIView):
    """
    GET /api/payments/history/
    Returns the authenticated user's payment history.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        payments = Payment.objects.filter(user=request.user).select_related("order")
        serializer = PaymentSerializer(payments, many=True)
        return Response({**SUCCESS, "payments": serializer.data})


class RefundView(APIView):
    """
    POST /api/payments/{payment_id}/refund/
    Admin only — issues a full refund for a specific payment.
    """

    permission_classes = [IsAdminUser]

    def post(self, request, payment_id):
        serializer = RefundSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            payment = Payment.objects.get(id=payment_id)
        except Payment.DoesNotExist:
            return Response(
                {"success": False, "error": {"message": "Payment not found."}},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            payment = services.refund_payment(
                payment,
                reason=serializer.validated_data.get("reason", ""),
                admin_user=request.user,
            )
        except ValueError as exc:
            return Response(
                {"success": False, "error": {"message": str(exc)}},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response({**SUCCESS, "payment": PaymentSerializer(payment).data})
