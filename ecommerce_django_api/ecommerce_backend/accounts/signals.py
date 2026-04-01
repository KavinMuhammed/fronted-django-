"""
Account signals.
- After a user logs in (token issued), merge any guest cart into their user cart.
"""

# import logging
# from rest_framework_simplejwt.signals import token_obtained

# logger = logging.getLogger("ecommerce")


def merge_guest_cart_on_login(sender, user=None, request=None, **kwargs):
    """
    When a JWT access token is issued (= user logged in), check whether the
    current session has a guest cart and merge it into the user's cart.
    """
    # NOTE: This feature is temporarily disabled due to a missing signal in simplejwt.
    # To re-enable, you may need a custom signal triggered from your login view.
    return
