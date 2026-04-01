"""
Unit tests for the products app.
Covers: category CRUD (admin gate), product CRUD (admin gate),
search & filtering, reviews, and pagination.
"""

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from products.models import Category, Product, Review

User = get_user_model()


# ─────────────────────────────────────────────────────────────
#  Helpers
# ─────────────────────────────────────────────────────────────

def make_user(email="user@test.com", role="user"):
    u = User.objects.create_user(email=email, password="Pass1!", role=role)
    return u


def make_admin():
    return User.objects.create_user(
        email="admin@test.com", password="Pass1!", role="admin", is_staff=True
    )


def auth(user):
    t = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {t.access_token}"}


def make_category(name="Electronics"):
    from django.utils.text import slugify
    cat, _ = Category.objects.get_or_create(
        slug=slugify(name), defaults={"name": name, "is_active": True}
    )
    return cat


def make_product(name="Widget", category=None, price="19.99", stock=50, is_active=True):
    from django.utils.text import slugify
    cat = category or make_category()
    import decimal
    p, _ = Product.objects.get_or_create(
        slug=slugify(name),
        defaults={
            "name": name,
            "description": "A test product.",
            "price": decimal.Decimal(price),
            "stock": stock,
            "category": cat,
            "is_active": is_active,
        },
    )
    return p


# ─────────────────────────────────────────────────────────────
#  Category Tests
# ─────────────────────────────────────────────────────────────

class CategoryListTests(APITestCase):
    url = "/api/products/categories/"

    def setUp(self):
        make_category("Books")
        make_category("Clothing")

    def test_anonymous_can_list_categories(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["success"])
        self.assertGreaterEqual(len(res.data["categories"]), 2)

    def test_admin_can_create_category(self):
        admin = make_admin()
        self.client.credentials(**auth(admin))
        res = self.client.post(
            self.url, {"name": "New Category", "description": "Test"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)

    def test_regular_user_cannot_create_category(self):
        user = make_user()
        self.client.credentials(**auth(user))
        res = self.client.post(
            self.url, {"name": "Sneaky Category"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_anonymous_cannot_create_category(self):
        res = self.client.post(
            self.url, {"name": "Anon Category"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)


# ─────────────────────────────────────────────────────────────
#  Product CRUD Tests
# ─────────────────────────────────────────────────────────────

class ProductListTests(APITestCase):
    url = "/api/products/"

    def setUp(self):
        self.cat = make_category()
        make_product("Active Widget", category=self.cat, is_active=True)
        make_product("Inactive Widget", category=self.cat, is_active=False)

    def test_anonymous_can_list_active_products(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        names = [p["name"] for p in res.data["results"]]
        self.assertIn("Active Widget", names)
        self.assertNotIn("Inactive Widget", names)

    def test_pagination_structure(self):
        res = self.client.get(self.url)
        self.assertIn("pagination", res.data)
        self.assertIn("count", res.data["pagination"])

    def test_search_by_name(self):
        res = self.client.get(self.url + "?search=Active")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["results"]), 1)

    def test_filter_by_category(self):
        other_cat = make_category("Other Category")
        make_product("Other Product", category=other_cat)
        res = self.client.get(self.url + f"?category={self.cat.id}")
        names = [p["name"] for p in res.data["results"]]
        self.assertIn("Active Widget", names)
        self.assertNotIn("Other Product", names)

    def test_filter_by_min_price(self):
        make_product("Cheap", price="5.00")
        make_product("Expensive", price="500.00")
        res = self.client.get(self.url + "?min_price=100")
        prices = [float(p["price"]) for p in res.data["results"]]
        self.assertTrue(all(p >= 100 for p in prices))

    def test_ordering_by_price_asc(self):
        res = self.client.get(self.url + "?ordering=price")
        prices = [float(p["price"]) for p in res.data["results"]]
        self.assertEqual(prices, sorted(prices))


class ProductDetailTests(APITestCase):
    def setUp(self):
        self.product = make_product("Detail Widget")

    def test_retrieve_product_by_slug(self):
        res = self.client.get(f"/api/products/{self.product.slug}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["product"]["name"], "Detail Widget")

    def test_inactive_product_hidden_from_anonymous(self):
        p = make_product("Hidden Widget", is_active=False)
        res = self.client.get(f"/api/products/{p.slug}/")
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_admin_can_see_inactive_product(self):
        admin = make_admin()
        self.client.credentials(**auth(admin))
        p = make_product("Hidden Widget 2", is_active=False)
        res = self.client.get(f"/api/products/{p.slug}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)


class ProductWriteTests(APITestCase):
    def setUp(self):
        self.admin = make_admin()
        self.user = make_user(email="plain@test.com")
        self.cat = make_category()

    def _payload(self, **overrides):
        base = {
            "name": "New Product",
            "description": "Brand new test product.",
            "price": "29.99",
            "stock": 100,
            "category": self.cat.id,
        }
        base.update(overrides)
        return base

    def test_admin_can_create_product(self):
        self.client.credentials(**auth(self.admin))
        res = self.client.post("/api/products/", self._payload(), format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Product.objects.filter(name="New Product").exists())

    def test_regular_user_cannot_create_product(self):
        self.client.credentials(**auth(self.user))
        res = self.client.post("/api/products/", self._payload(), format="json")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_update_product(self):
        product = make_product("Old Name", category=self.cat)
        self.client.credentials(**auth(self.admin))
        res = self.client.patch(
            f"/api/products/{product.slug}/",
            {"price": "99.99"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        product.refresh_from_db()
        self.assertEqual(float(product.price), 99.99)

    def test_admin_can_delete_product(self):
        product = make_product("Delete Me", category=self.cat)
        self.client.credentials(**auth(self.admin))
        res = self.client.delete(f"/api/products/{product.slug}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(Product.objects.filter(id=product.id).exists())

    def test_negative_price_rejected(self):
        self.client.credentials(**auth(self.admin))
        res = self.client.post(
            "/api/products/", self._payload(price="-1.00"), format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_compare_price_less_than_price_rejected(self):
        self.client.credentials(**auth(self.admin))
        res = self.client.post(
            "/api/products/", self._payload(price="50.00", compare_price="40.00"), format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────
#  Reviews
# ─────────────────────────────────────────────────────────────

class ReviewTests(APITestCase):
    def setUp(self):
        self.product = make_product()
        self.user = make_user(email="reviewer@test.com")
        self.client.credentials(**auth(self.user))

    def test_authenticated_user_can_post_review(self):
        res = self.client.post(
            f"/api/products/{self.product.slug}/reviews/",
            {"rating": 5, "body": "Excellent product!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Review.objects.filter(product=self.product).count(), 1)

    def test_duplicate_review_rejected(self):
        Review.objects.create(
            product=self.product, user=self.user, rating=4, body="Good"
        )
        res = self.client.post(
            f"/api/products/{self.product.slug}/reviews/",
            {"rating": 5, "body": "Even better now!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_anonymous_cannot_post_review(self):
        self.client.credentials()
        res = self.client.post(
            f"/api/products/{self.product.slug}/reviews/",
            {"rating": 3, "body": "Meh"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_invalid_rating_rejected(self):
        res = self.client.post(
            f"/api/products/{self.product.slug}/reviews/",
            {"rating": 6, "body": "Too good!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_list_reviews_is_public(self):
        self.client.credentials()
        Review.objects.create(
            product=self.product, user=self.user, rating=5, body="Great!"
        )
        res = self.client.get(f"/api/products/{self.product.slug}/reviews/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["reviews"]), 1)
