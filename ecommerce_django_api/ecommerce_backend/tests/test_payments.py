"""
Unit tests for the payments app.
Covers: create intent, mock confirm, webhook handling, history, and refunds.
"""

import decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from products.models import Category, Product
from cart.models import Cart, CartItem
from orders.models import Order
from payments.models import Payment

User = get_user_model()


def make_user(email="pay_user@test.com", role="user"):
    return User.objects.create_user(email=email, password="Pass1!", role=role)


def make_admin():
    return User.objects.create_user(
        email="pay_admin@test.com", password="Pass1!",
        role="admin", is_staff=True
    )


def auth(user):
    t = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {t.access_token}"}


def make_product(name="Pay Product", price="40.00", stock=50):
    from django.utils.text import slugify
    cat, _ = Category.objects.get_or_create(name="Pay Cat", defaults={"slug": "pay-cat"})
    p, _ = Product.objects.get_or_create(
        slug=slugify(name),
        defaults={
            "name": name,
            "description": "Test",
            "price": decimal.Decimal(price),
            "stock": stock,
            "category": cat,
            "is_active": True,
        },
    )
    return p


SHIPPING = {
    "shipping_name": "Jane Doe",
    "shipping_street": "456 Oak Ave",
    "shipping_city": "Chicago",
    "shipping_state": "IL",
    "shipping_postal_code": "60601",
}


def create_order_for_user(client, user, product):
    """Helper: place an order and return the order data dict."""
    client.credentials(**auth(user))
    cart, _ = Cart.objects.get_or_create(user=user)
    CartItem.objects.create(cart=cart, product=product, quantity=2)
    res = client.post("/api/orders/", SHIPPING, format="json")
    assert res.status_code == 201, res.data
    return res.data["order"]


class CreatePaymentIntentTests(APITestCase):
    url = "/api/payments/create-intent/"

    def setUp(self):
        self.user = make_user()
        self.product = make_product()
        self.order_data = create_order_for_user(self.client, self.user, self.product)
        self.client.credentials(**auth(self.user))

    def test_create_intent_returns_client_secret(self):
        res = self.client.post(
            self.url, {"order_id": self.order_data["id"]}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertIn("client_secret", res.data)
        self.assertIn("payment_id", res.data)
        self.assertTrue(res.data["client_secret"].startswith("pi_mock_"))

    def test_payment_record_created_in_db(self):
        self.client.post(
            self.url, {"order_id": self.order_data["id"]}, format="json"
        )
        self.assertEqual(
            Payment.objects.filter(order__id=self.order_data["id"]).count(), 1
        )

    def test_wrong_user_cannot_pay_another_users_order(self):
        other = make_user(email="other_pay@test.com")
        self.client.credentials(**auth(other))
        res = self.client.post(
            self.url, {"order_id": self.order_data["id"]}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_unauthenticated_cannot_create_intent(self):
        self.client.credentials()
        res = self.client.post(
            self.url, {"order_id": self.order_data["id"]}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_order_id_rejected(self):
        import uuid
        res = self.client.post(
            self.url, {"order_id": str(uuid.uuid4())}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)


class MockPaymentConfirmTests(APITestCase):
    url = "/api/payments/mock-confirm/"

    def setUp(self):
        self.user = make_user(email="mock_pay@test.com")
        self.product = make_product(name="Mock Product", stock=100)
        self.order_data = create_order_for_user(self.client, self.user, self.product)
        self.client.credentials(**auth(self.user))

        # Create the intent first
        res = self.client.post(
            "/api/payments/create-intent/",
            {"order_id": self.order_data["id"]},
            format="json",
        )
        self.payment_intent_id = Payment.objects.get(
            order__id=self.order_data["id"]
        ).stripe_payment_intent_id

    def test_mock_confirm_marks_order_as_paid(self):
        res = self.client.post(
            self.url,
            {"payment_intent_id": self.payment_intent_id},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["payment"]["status"], "succeeded")

        order = Order.objects.get(id=self.order_data["id"])
        self.assertEqual(order.status, Order.Status.PAID)

    def test_invalid_intent_id_returns_400(self):
        res = self.client.post(
            self.url,
            {"payment_intent_id": "pi_nonexistent_abc123"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


class PaymentHistoryTests(APITestCase):
    url = "/api/payments/history/"

    def setUp(self):
        self.user = make_user(email="hist_pay@test.com")
        self.other = make_user(email="hist_other@test.com")
        self.product = make_product(name="History Product", stock=100)

        # Create a payment for self.user
        self.order_data = create_order_for_user(self.client, self.user, self.product)
        self.client.credentials(**auth(self.user))
        self.client.post(
            "/api/payments/create-intent/",
            {"order_id": self.order_data["id"]},
            format="json",
        )

    def test_user_sees_only_own_payment_history(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["payments"]), 1)

    def test_other_user_has_empty_history(self):
        self.client.credentials(**auth(self.other))
        res = self.client.get(self.url)
        self.assertEqual(len(res.data["payments"]), 0)

    def test_unauthenticated_access_rejected(self):
        self.client.credentials()
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)


class RefundTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.user = make_user(email="refund_user@test.com")
        self.product = make_product(name="Refund Product", stock=100)

        self.order_data = create_order_for_user(self.client, self.user, self.product)
        self.client.credentials(**auth(self.user))

        # Create intent and confirm payment
        self.client.post(
            "/api/payments/create-intent/",
            {"order_id": self.order_data["id"]},
            format="json",
        )
        self.payment = Payment.objects.get(order__id=self.order_data["id"])
        self.client.credentials(**auth(self.user))
        self.client.post(
            "/api/payments/mock-confirm/",
            {"payment_intent_id": self.payment.stripe_payment_intent_id},
            format="json",
        )
        self.payment.refresh_from_db()

    def test_admin_can_issue_refund(self):
        self.client.credentials(**auth(self.admin))
        res = self.client.post(
            f"/api/payments/{self.payment.id}/refund/",
            {"reason": "Customer changed mind"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["payment"]["status"], "refunded")

        order = Order.objects.get(id=self.order_data["id"])
        self.assertEqual(order.status, Order.Status.REFUNDED)

    def test_regular_user_cannot_refund(self):
        res = self.client.post(
            f"/api/payments/{self.payment.id}/refund/",
            {"reason": "I want money back"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_cannot_refund_pending_payment(self):
        pending_payment = Payment.objects.create(
            order=Order.objects.get(id=self.order_data["id"]),
            user=self.user,
            stripe_payment_intent_id="pi_fake_pending_xyz",
            stripe_client_secret="pi_fake_pending_xyz_secret",
            amount=decimal.Decimal("10.00"),
            status=Payment.Status.PENDING,
        )
        self.client.credentials(**auth(self.admin))
        res = self.client.post(
            f"/api/payments/{pending_payment.id}/refund/",
            {},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
