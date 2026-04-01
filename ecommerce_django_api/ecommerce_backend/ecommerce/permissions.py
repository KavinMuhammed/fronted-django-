"""
Reusable permission classes shared across all apps.
"""

from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminUser(BasePermission):
    """Allow access only to admin-role users."""

    message = "You must be an administrator to perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or request.user.role == "admin")
        )


class IsOwnerOrAdmin(BasePermission):
    """
    Object-level permission.
    The object must have a `user` FK or be the user itself.
    """

    message = "You do not have permission to access this resource."

    def has_object_permission(self, request, view, obj):
        if request.user.is_staff or getattr(request.user, "role", None) == "admin":
            return True
        # Works for objects with a `user` FK or for User objects directly
        owner = getattr(obj, "user", obj)
        return owner == request.user


class IsAdminOrReadOnly(BasePermission):
    """Allow safe (GET) requests for everyone; write access only for admins."""

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or getattr(request.user, "role", None) == "admin")
        )
