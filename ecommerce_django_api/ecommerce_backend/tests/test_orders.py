"""
Unit tests for the orders app.
Covers: order creation from cart, stock decrement, order listing,
detail retrieval, cancellation, and admin status updates.
"""

import decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from products.models import Category, Product
from cart.models import Cart, CartItem
from orders.models import Order, OrderItem, OrderStatusHistory

User = get_user_model()


def make_user(email="orders_user@test.com", role="user"):
    return User.objects.create_user(email=email, password="Pass1!", role=role)


def make_admin():
    return User.objects.create_user(
        email="orders_admin@test.com", password="Pass1!",
        role="admin", is_staff=True
    )


def auth(user):
    t = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {t.access_token}"}


def make_product(name="Order Product", price="30.00", stock=50):
    from django.utils.text import slugify
    cat, _ = Category.objects.get_or_create(name="Orders Cat", defaults={"slug": "orders-cat"})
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


SHIPPING_PAYLOAD = {
    "shipping_name": "John Doe",
    "shipping_street": "123 Main St",
    "shipping_city": "New York",
    "shipping_state": "NY",
    "shipping_postal_code": "10001",
    "shipping_country": "US",
}


def seed_cart(user, product, quantity=2):
    cart, _ = Cart.objects.get_or_create(user=user)
    CartItem.objects.update_or_create(
        cart=cart, product=product, defaults={"quantity": quantity}
    )
    return cart


class OrderCreateTests(APITestCase):
    url = "/api/orders/"

    def setUp(self):
        self.user = make_user()
        self.product = make_product(stock=20)
        self.client.credentials(**auth(self.user))
        seed_cart(self.user, self.product, quantity=3)

    def test_successful_order_creation(self):
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res.data["success"])
        order_data = res.data["order"]
        self.assertEqual(order_data["status"], "pending")
        self.assertIn("order_number", order_data)

    def test_order_decrements_stock(self):
        initial_stock = self.product.stock
        self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, initial_stock - 3)

    def test_order_clears_cart(self):
        self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.assertEqual(CartItem.objects.filter(cart__user=self.user).count(), 0)

    def test_order_creates_status_history(self):
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        order_id = res.data["order"]["id"]
        order = Order.objects.get(id=order_id)
        self.assertEqual(order.status_history.count(), 1)
        self.assertEqual(order.status_history.first().to_status, "pending")

    def test_empty_cart_cannot_create_order(self):
        # Clear the cart first
        Cart.objects.filter(user=self.user).delete()
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_insufficient_stock_blocked(self):
        self.product.stock = 1  # Less than cart quantity of 3
        self.product.save()
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        # Stock must NOT have been decremented
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 1)

    def test_missing_shipping_address_rejected(self):
        res = self.client.post(
            self.url, {"shipping_name": "John"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_total_price_calculated_correctly(self):
        """subtotal + tax (8%) + shipping (>$50 → free) = total"""
        # 3 × $30 = $90 subtotal → free shipping → $90 × 1.08 = $97.20
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        order = res.data["order"]
        subtotal = decimal.Decimal(order["subtotal"])
        tax = decimal.Decimal(order["tax"])
        shipping = decimal.Decimal(order["shipping_cost"])
        total = decimal.Decimal(order["total_price"])
        self.assertAlmostEqual(float(total), float(subtotal + tax + shipping), places=2)

    def test_unauthenticated_cannot_create_order(self):
        self.client.credentials()
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)


class OrderListRetrieveTests(APITestCase):
    url = "/api/orders/"

    def setUp(self):
        self.user = make_user()
        self.other_user = make_user(email="other_orders@test.com")
        self.product = make_product(stock=100)
        self.client.credentials(**auth(self.user))

    def _create_order(self):
        seed_cart(self.user, self.product, quantity=1)
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        return res.data["order"]

    def test_user_can_list_own_orders(self):
        self._create_order()
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["pagination"]["count"], 1)

    def test_user_cannot_see_other_user_orders(self):
        # Create an order for other_user
        self.client.credentials(**auth(self.other_user))
        seed_cart(self.other_user, self.product, quantity=1)
        self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        # Switch back to first user
        self.client.credentials(**auth(self.user))
        res = self.client.get(self.url)
        self.assertEqual(res.data["pagination"]["count"], 0)

    def test_user_can_retrieve_own_order(self):
        order_data = self._create_order()
        res = self.client.get(f"{self.url}{order_data['id']}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["order"]["id"], order_data["id"])

    def test_user_cannot_retrieve_other_users_order(self):
        self.client.credentials(**auth(self.other_user))
        seed_cart(self.other_user, self.product, quantity=1)
        other_order = self.client.post(self.url, SHIPPING_PAYLOAD, format="json").data["order"]

        self.client.credentials(**auth(self.user))
        res = self.client.get(f"{self.url}{other_order['id']}/")
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)


class OrderCancelTests(APITestCase):
    url = "/api/orders/"

    def setUp(self):
        self.user = make_user()
        self.product = make_product(stock=100)
        self.client.credentials(**auth(self.user))
        seed_cart(self.user, self.product, quantity=1)
        res = self.client.post(self.url, SHIPPING_PAYLOAD, format="json")
        self.order_id = res.data["order"]["id"]

    def test_user_can_cancel_pending_order(self):
        res = self.client.post(f"{self.url}{self.order_id}/cancel/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["order"]["status"], "cancelled")

    def test_cannot_cancel_shipped_order(self):
        order = Order.objects.get(id=self.order_id)
        order.status = Order.Status.SHIPPED
        order.save()
        res = self.client.post(f"{self.url}{self.order_id}/cancel/")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


class AdminOrderTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.user = make_user()
        self.product = make_product(stock=100)
        self.client.credentials(**auth(self.user))
        seed_cart(self.user, self.product, quantity=1)
        res = self.client.post("/api/orders/", SHIPPING_PAYLOAD, format="json")
        self.order_id = res.data["order"]["id"]

    def test_admin_can_list_all_orders(self):
        self.client.credentials(**auth(self.admin))
        res = self.client.get("/api/orders/all/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_admin_can_update_order_status(self):
        self.client.credentials(**auth(self.admin))
        res = self.client.patch(
            f"/api/orders/{self.order_id}/status/",
            {"status": "confirmed", "note": "Verified by admin."},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["order"]["status"], "confirmed")

    def test_regular_user_cannot_access_all_orders(self):
        res = self.client.get("/api/orders/all/")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_regular_user_cannot_change_order_status(self):
        res = self.client.patch(
            f"/api/orders/{self.order_id}/status/",
            {"status": "shipped"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
