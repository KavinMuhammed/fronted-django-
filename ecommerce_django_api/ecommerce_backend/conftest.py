"""
Global pytest configuration.
Provides shared fixtures available to all test modules.
"""

import pytest
import decimal
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def make_user(db):
    def _make(email="fixture@test.com", password="Pass1!", role="user", **kwargs):
        return User.objects.create_user(
            email=email, password=password, role=role, **kwargs
        )
    return _make


@pytest.fixture
def admin_user(db):
    return User.objects.create_user(
        email="admin_fixture@test.com",
        password="Admin1!",
        role="admin",
        is_staff=True,
    )


@pytest.fixture
def auth_client(api_client, make_user):
    user = make_user()
    token = RefreshToken.for_user(user)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    api_client.user = user
    return api_client


@pytest.fixture
def admin_client(api_client, admin_user):
    token = RefreshToken.for_user(admin_user)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    api_client.user = admin_user
    return api_client


@pytest.fixture
def category(db):
    from products.models import Category
    cat, _ = Category.objects.get_or_create(
        slug="fixture-cat",
        defaults={"name": "Fixture Category", "is_active": True}
    )
    return cat


@pytest.fixture
def product(db, category):
    from products.models import Product
    p, _ = Product.objects.get_or_create(
        slug="fixture-product",
        defaults={
            "name": "Fixture Product",
            "description": "Used in tests",
            "price": decimal.Decimal("50.00"),
            "stock": 100,
            "category": category,
            "is_active": True,
        },
    )
    return p
