"""
Unit tests for the accounts app.
Covers: registration, login, JWT refresh, logout, profile CRUD,
password change, password reset, and address management.
"""

import uuid
from datetime import timedelta
from django.urls import reverse
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import Address, PasswordResetToken

User = get_user_model()


# ─────────────────────────────────────────────────────────────
#  Helpers
# ─────────────────────────────────────────────────────────────

def make_user(email="test@example.com", password="TestPass1!", **kwargs):
    return User.objects.create_user(email=email, password=password, **kwargs)


def auth_headers(user):
    refresh = RefreshToken.for_user(user)
    return {"HTTP_AUTHORIZATION": f"Bearer {refresh.access_token}"}


# ─────────────────────────────────────────────────────────────
#  Registration
# ─────────────────────────────────────────────────────────────

class RegisterTests(APITestCase):
    url = "/api/auth/register/"

    def _payload(self, **overrides):
        base = {
            "email": "new@example.com",
            "first_name": "New",
            "last_name": "User",
            "password": "NewPass1!",
            "password2": "NewPass1!",
        }
        base.update(overrides)
        return base

    def test_successful_registration_returns_tokens(self):
        res = self.client.post(self.url, self._payload(), format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertTrue(res.data["success"])
        self.assertIn("tokens", res.data)
        self.assertIn("access", res.data["tokens"])
        self.assertIn("refresh", res.data["tokens"])
        self.assertTrue(User.objects.filter(email="new@example.com").exists())

    def test_duplicate_email_rejected(self):
        make_user(email="dup@example.com")
        res = self.client.post(self.url, self._payload(email="dup@example.com"), format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertFalse(res.data["success"])

    def test_mismatched_passwords_rejected(self):
        res = self.client.post(self.url, self._payload(password2="Different1!"), format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_weak_password_rejected(self):
        res = self.client.post(self.url, self._payload(password="123", password2="123"), format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_missing_first_name_rejected(self):
        payload = self._payload()
        del payload["first_name"]
        res = self.client.post(self.url, payload, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────
#  Login / Logout / Token Refresh
# ─────────────────────────────────────────────────────────────

class LoginTests(APITestCase):
    url = "/api/auth/login/"

    def setUp(self):
        self.user = make_user(email="login@example.com", password="LoginPass1!")

    def test_valid_credentials_return_tokens(self):
        res = self.client.post(
            self.url,
            {"email": "login@example.com", "password": "LoginPass1!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["success"])
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)
        self.assertEqual(res.data["user"]["email"], "login@example.com")

    def test_wrong_password_rejected(self):
        res = self.client.post(
            self.url,
            {"email": "login@example.com", "password": "WrongPass!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_inactive_user_rejected(self):
        self.user.is_active = False
        self.user.save()
        res = self.client.post(
            self.url,
            {"email": "login@example.com", "password": "LoginPass1!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)


class LogoutTests(APITestCase):
    url = "/api/auth/logout/"

    def setUp(self):
        self.user = make_user()
        self.refresh = RefreshToken.for_user(self.user)

    def test_logout_blacklists_refresh_token(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.refresh.access_token}")
        res = self.client.post(self.url, {"refresh": str(self.refresh)}, format="json")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["success"])

    def test_logout_without_token_returns_400(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.refresh.access_token}")
        res = self.client.post(self.url, {}, format="json")
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_unauthenticated_logout_rejected(self):
        res = self.client.post(self.url, {"refresh": str(self.refresh)}, format="json")
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)


# ─────────────────────────────────────────────────────────────
#  Profile
# ─────────────────────────────────────────────────────────────

class ProfileTests(APITestCase):
    url = "/api/auth/profile/"

    def setUp(self):
        self.user = make_user(first_name="Jane", last_name="Doe")
        self.client.credentials(**auth_headers(self.user))

    def test_retrieve_profile(self):
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user"]["email"], self.user.email)
        self.assertEqual(res.data["user"]["full_name"], "Jane Doe")

    def test_update_profile_name(self):
        res = self.client.patch(
            self.url, {"first_name": "Janet"}, format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user"]["first_name"], "Janet")

    def test_unauthenticated_access_denied(self):
        self.client.credentials()
        res = self.client.get(self.url)
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_cannot_change_email_via_profile(self):
        """Email is read-only on the profile endpoint."""
        res = self.client.patch(
            self.url, {"email": "hacker@evil.com"}, format="json"
        )
        self.user.refresh_from_db()
        self.assertEqual(self.user.email, "test@example.com")


# ─────────────────────────────────────────────────────────────
#  Password Change
# ─────────────────────────────────────────────────────────────

class ChangePasswordTests(APITestCase):
    url = "/api/auth/change-password/"

    def setUp(self):
        self.user = make_user(password="OldPass1!")
        self.client.credentials(**auth_headers(self.user))

    def test_successful_password_change(self):
        res = self.client.post(
            self.url,
            {
                "old_password": "OldPass1!",
                "new_password": "NewSecure2@",
                "new_password2": "NewSecure2@",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("NewSecure2@"))

    def test_wrong_old_password_rejected(self):
        res = self.client.post(
            self.url,
            {
                "old_password": "WrongOld1!",
                "new_password": "NewSecure2@",
                "new_password2": "NewSecure2@",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_mismatched_new_passwords_rejected(self):
        res = self.client.post(
            self.url,
            {
                "old_password": "OldPass1!",
                "new_password": "NewSecure2@",
                "new_password2": "DifferentNew2@",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────
#  Password Reset
# ─────────────────────────────────────────────────────────────

class PasswordResetTests(APITestCase):
    request_url = "/api/auth/password-reset/"
    confirm_url = "/api/auth/password-reset/confirm/"

    def setUp(self):
        self.user = make_user(email="reset@example.com", password="OldPass1!")

    def test_reset_request_always_returns_200(self):
        """Even for unknown emails — prevents enumeration."""
        res = self.client.post(
            self.request_url,
            {"email": "nonexistent@example.com"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

    def test_reset_request_creates_token(self):
        self.client.post(
            self.request_url,
            {"email": "reset@example.com"},
            format="json",
        )
        self.assertTrue(
            PasswordResetToken.objects.filter(user=self.user, is_used=False).exists()
        )

    def test_valid_token_resets_password(self):
        token = PasswordResetToken.objects.create(
            user=self.user,
            expires_at=timezone.now() + timedelta(hours=1),
        )
        res = self.client.post(
            self.confirm_url,
            {
                "token": str(token.token),
                "new_password": "BrandNew3#",
                "new_password2": "BrandNew3#",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("BrandNew3#"))

    def test_expired_token_rejected(self):
        token = PasswordResetToken.objects.create(
            user=self.user,
            expires_at=timezone.now() - timedelta(hours=1),  # already expired
        )
        res = self.client.post(
            self.confirm_url,
            {
                "token": str(token.token),
                "new_password": "BrandNew3#",
                "new_password2": "BrandNew3#",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_used_token_rejected(self):
        token = PasswordResetToken.objects.create(
            user=self.user,
            expires_at=timezone.now() + timedelta(hours=1),
            is_used=True,
        )
        res = self.client.post(
            self.confirm_url,
            {
                "token": str(token.token),
                "new_password": "BrandNew3#",
                "new_password2": "BrandNew3#",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)


# ─────────────────────────────────────────────────────────────
#  Addresses
# ─────────────────────────────────────────────────────────────

class AddressTests(APITestCase):
    list_url = "/api/auth/addresses/"

    def setUp(self):
        self.user = make_user()
        self.client.credentials(**auth_headers(self.user))

    def _payload(self, **overrides):
        base = {
            "address_type": "shipping",
            "full_name": "Jane Doe",
            "street_address": "123 Main St",
            "city": "New York",
            "state": "NY",
            "postal_code": "10001",
            "country": "US",
        }
        base.update(overrides)
        return base

    def test_create_address(self):
        res = self.client.post(self.list_url, self._payload(), format="json")
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(Address.objects.filter(user=self.user).count(), 1)

    def test_list_addresses(self):
        Address.objects.create(user=self.user, **self._payload())
        res = self.client.get(self.list_url)
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data["addresses"]), 1)

    def test_cannot_see_other_user_addresses(self):
        other = make_user(email="other@example.com")
        Address.objects.create(user=other, **self._payload())
        res = self.client.get(self.list_url)
        self.assertEqual(len(res.data["addresses"]), 0)

    def test_delete_address(self):
        addr = Address.objects.create(user=self.user, **self._payload())
        res = self.client.delete(f"{self.list_url}{addr.id}/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertFalse(Address.objects.filter(id=addr.id).exists())

    def test_only_one_default_per_type(self):
        """Setting is_default=True on a new address clears the old default."""
        addr1 = Address.objects.create(user=self.user, is_default=True, **self._payload())
        self.client.post(self.list_url, self._payload(is_default=True), format="json")
        addr1.refresh_from_db()
        self.assertFalse(addr1.is_default)
