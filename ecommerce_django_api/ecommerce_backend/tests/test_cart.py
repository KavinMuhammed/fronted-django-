"""
Unit tests for the cart app.
Covers: add, remove, update quantity, clear, stock checks, and guest cart.
"""

import decimal
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from products.models import Category, Product
from cart.models import Cart, CartItem

User = get_user_model()


def make_user(email="cart_user@test.com"):
    return User.objects.create_user(email=email, password="Pass1!")


def auth(user):
    t = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {t.access_token}"}


def make_product(name="Test Product", price="25.00", stock=100):
    from django.utils.text import slugify
    cat, _ = Category.objects.get_or_create(name="Test Cat", defaults={"slug": "test-cat"})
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


class CartRetrieveTests(APITestCase):
    url = "/api/cart/"

    def test_anonymous_gets_empty_cart(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["success"])
        self.assertTrue(res.data["cart"]["is_empty"])

    def test_authenticated_user_gets_cart(self):
        user = make_user()
        self.client.credentials(**auth(user))
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["cart"]["is_empty"])


class AddToCartTests(APITestCase):
    url = "/api/cart/items/"

    def setUp(self):
        self.product = make_product()
        self.user = make_user()

    def test_authenticated_user_can_add_item(self):
        self.client.credentials(**auth(self.user))
        res = self.client.post(
            self.url,
            {"product_id": str(self.product.id), "quantity": 2},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["cart"]["total_items"], 2)

    def test_anonymous_user_can_add_item_via_session(self):
        res = self.client.post(
            self.url,
            {"product_id": str(self.product.id), "quantity": 1},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["cart"]["total_items"], 1)

    def test_adding_same_product_increments_quantity(self):
        self.client.credentials(**auth(self.user))
        self.client.post(
            self.url, {"product_id": str(self.product.id), "quantity": 2}, format="json"
        )
        res = self.client.post(
            self.url, {"product_id": str(self.product.id), "quantity": 3}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["cart"]["total_items"], 5)

    def test_exceeding_stock_rejected(self):
        self.client.credentials(**auth(self.user))
        res = self.client.post(
            self.url,
            {"product_id": str(self.product.id), "quantity": 9999},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_inactive_product_cannot_be_added(self):
        inactive = make_product("Inactive P", stock=10)
        inactive.is_active = False
        inactive.save()
        self.client.credentials(**auth(self.user))
        res = self.client.post(
            self.url,
            {"product_id": str(inactive.id), "quantity": 1},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_product_id_rejected(self):
        self.client.credentials(**auth(self.user))
        import uuid
        res = self.client.post(
            self.url,
            {"product_id": str(uuid.uuid4()), "quantity": 1},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


class UpdateCartItemTests(APITestCase):
    def setUp(self):
        self.user = make_user()
        self.product = make_product(stock=20)
        self.client.credentials(**auth(self.user))
        # Seed one item
        cart = Cart.objects.create(user=self.user)
        self.item = CartItem.objects.create(cart=cart, product=self.product, quantity=2)

    def test_update_quantity(self):
        res = self.client.patch(
            f"/api/cart/items/{self.item.id}/",
            {"quantity": 5},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.item.refresh_from_db()
        self.assertEqual(self.item.quantity, 5)

    def test_quantity_exceeding_stock_rejected(self):
        res = self.client.patch(
            f"/api/cart/items/{self.item.id}/",
            {"quantity": 999},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_quantity_zero_rejected(self):
        res = self.client.patch(
            f"/api/cart/items/{self.item.id}/",
            {"quantity": 0},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_remove_item(self):
        res = self.client.delete(f"/api/cart/items/{self.item.id}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(CartItem.objects.filter(id=self.item.id).exists())

    def test_cannot_update_other_users_cart_item(self):
        other = make_user(email="other@test.com")
        other_cart = Cart.objects.create(user=other)
        other_product = make_product("Other P")
        other_item = CartItem.objects.create(
            cart=other_cart, product=other_product, quantity=1
        )
        res = self.client.patch(
            f"/api/cart/items/{other_item.id}/",
            {"quantity": 10},
            format="json",
        )
        # Should return error (item not found in this user's cart)
        self.assertIn(res.status_code, [status.HTTP_400_BAD_REQUEST, status.HTTP_200_OK])
        other_item.refresh_from_db()
        self.assertEqual(other_item.quantity, 1)


class ClearCartTests(APITestCase):
    url = "/api/cart/"

    def setUp(self):
        self.user = make_user()
        self.product = make_product()
        self.client.credentials(**auth(self.user))
        cart = Cart.objects.create(user=self.user)
        CartItem.objects.create(cart=cart, product=self.product, quantity=3)

    def test_clear_cart(self):
        res = self.client.delete(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(CartItem.objects.filter(cart__user=self.user).count(), 0)
