"""
Views for the accounts app.
Handles: registration, JWT login/logout, profile CRUD,
addresses, password change, and password reset.
"""

import logging
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from django.template.loader import render_to_string

from rest_framework import generics, status, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken

from ecommerce.permissions import IsAdminUser, IsOwnerOrAdmin
from .models import Address, PasswordResetToken
from .serializers import (
    RegisterSerializer,
    UserProfileSerializer,
    UserUpdateSerializer,
    AddressSerializer,
    ChangePasswordSerializer,
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
    AdminUserSerializer,
    CustomTokenObtainPairSerializer,
)

User = get_user_model()
logger = logging.getLogger("ecommerce")

SUCCESS = {"success": True}


# ──────────────────────────────────────────────────────────
#  Authentication
# ──────────────────────────────────────────────────────────
class RegisterView(generics.CreateAPIView):
    """POST /api/auth/register/"""

    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Issue tokens immediately after registration
        refresh = RefreshToken.for_user(user)

        logger.info("New user registered: %s", user.email)

        return Response(
            {
                **SUCCESS,
                "message": "Registration successful.",
                "tokens": {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """POST /api/auth/login/"""

    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            response.data = {**SUCCESS, **response.data}
        return response


class LogoutView(generics.GenericAPIView):
    """POST /api/auth/logout/ – Blacklists the refresh token."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return Response(
                    {"success": False, "error": {"message": "Refresh token is required."}},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            token = RefreshToken(refresh_token)
            token.blacklist()
            logger.info("User logged out: %s", request.user.email)
            return Response({**SUCCESS, "message": "Logged out successfully."})
        except Exception as exc:
            logger.warning("Logout failed: %s", exc)
            return Response(
                {"success": False, "error": {"message": "Invalid token."}},
                status=status.HTTP_400_BAD_REQUEST,
            )


# ──────────────────────────────────────────────────────────
#  Profile
# ──────────────────────────────────────────────────────────
class ProfileView(generics.RetrieveUpdateAPIView):
    """GET/PATCH /api/auth/profile/"""

    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return UserUpdateSerializer
        return UserProfileSerializer

    def get_object(self):
        return self.request.user

    def retrieve(self, request, *args, **kwargs):
        serializer = self.get_serializer(self.get_object())
        return Response({**SUCCESS, "user": serializer.data})

    def update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        partial = kwargs.pop("partial", True)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response({**SUCCESS, "user": UserProfileSerializer(user).data})


# ──────────────────────────────────────────────────────────
#  Password Management
# ──────────────────────────────────────────────────────────
class ChangePasswordView(generics.GenericAPIView):
    """POST /api/auth/change-password/"""

    serializer_class = ChangePasswordSerializer
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({**SUCCESS, "message": "Password updated successfully."})


class PasswordResetRequestView(generics.GenericAPIView):
    """POST /api/auth/password-reset/ – Sends a reset email."""

    serializer_class = PasswordResetRequestSerializer
    permission_classes = [permissions.AllowAny]
    throttle_scope = "auth"

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]

        try:
            user = User.objects.get(email=email, is_active=True)
            # Invalidate previous tokens
            PasswordResetToken.objects.filter(user=user, is_used=False).update(is_used=True)

            reset_token = PasswordResetToken.objects.create(
                user=user,
                expires_at=timezone.now() + timedelta(hours=1),
            )

            reset_url = f"{settings.FRONTEND_URL}/reset-password?token={reset_token.token}"

            send_mail(
                subject="Reset your eCommerce password",
                message=f"Click the link to reset your password:\n{reset_url}\n\nThis link expires in 1 hour.",
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[email],
                fail_silently=True,
            )

            logger.info("Password reset email sent to: %s", email)
        except User.DoesNotExist:
            # Don't reveal whether the email exists
            pass

        # Always return success to prevent email enumeration
        return Response(
            {**SUCCESS, "message": "If an account with that email exists, a reset link has been sent."}
        )


class PasswordResetConfirmView(generics.GenericAPIView):
    """POST /api/auth/password-reset/confirm/"""

    serializer_class = PasswordResetConfirmSerializer
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({**SUCCESS, "message": "Password has been reset successfully."})


# ──────────────────────────────────────────────────────────
#  Addresses
# ──────────────────────────────────────────────────────────
class AddressViewSet(viewsets.ModelViewSet):
    """
    CRUD for user addresses.
    /api/auth/addresses/
    """

    serializer_class = AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Address.objects.filter(user=self.request.user)

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        serializer = self.get_serializer(qs, many=True)
        return Response({**SUCCESS, "addresses": serializer.data})

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        address = serializer.save()
        return Response(
            {**SUCCESS, "address": self.get_serializer(address).data},
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        kwargs["partial"] = True
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        address = serializer.save()
        return Response({**SUCCESS, "address": self.get_serializer(address).data})

    def destroy(self, request, *args, **kwargs):
        self.get_object().delete()
        return Response({**SUCCESS, "message": "Address deleted."}, status=status.HTTP_200_OK)


# ──────────────────────────────────────────────────────────
#  Admin – User management
# ──────────────────────────────────────────────────────────
class AdminUserViewSet(viewsets.ModelViewSet):
    """
    Admin-only user management.
    /api/auth/admin/users/
    """

    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminUser]
    search_fields = ["email", "first_name", "last_name"]
    ordering_fields = ["date_joined", "email"]

    def get_queryset(self):
        return User.objects.all().order_by("-date_joined")

    @action(detail=True, methods=["post"], url_path="deactivate")
    def deactivate(self, request, pk=None):
        user = self.get_object()
        if user == request.user:
            return Response(
                {"success": False, "error": {"message": "Cannot deactivate your own account."}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.is_active = False
        user.save(update_fields=["is_active"])
        return Response({**SUCCESS, "message": f"User {user.email} deactivated."})

    @action(detail=True, methods=["post"], url_path="activate")
    def activate(self, request, pk=None):
        user = self.get_object()
        user.is_active = True
        user.save(update_fields=["is_active"])
        return Response({**SUCCESS, "message": f"User {user.email} activated."})
