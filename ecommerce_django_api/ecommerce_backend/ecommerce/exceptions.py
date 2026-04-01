"""
Custom exception handler that returns consistent JSON error responses
across the entire API.
"""

import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger("ecommerce")


def custom_exception_handler(exc, context):
    """
    Returns errors in a consistent envelope:
    {
        "success": false,
        "error": {
            "code": "...",
            "message": "...",
            "details": { ... }   # optional field-level errors
        }
    }
    """
    response = exception_handler(exc, context)

    if response is not None:
        error_payload = {
            "success": False,
            "error": {
                "code": _get_error_code(response.status_code),
                "message": _get_error_message(response.data),
                "details": _get_error_details(response.data),
            },
        }

        logger.warning(
            "API error | status=%s | view=%s | error=%s",
            response.status_code,
            context.get("view").__class__.__name__ if context.get("view") else "unknown",
            error_payload["error"]["message"],
        )

        response.data = error_payload

    return response


def _get_error_code(status_code: int) -> str:
    codes = {
        400: "BAD_REQUEST",
        401: "UNAUTHORIZED",
        403: "FORBIDDEN",
        404: "NOT_FOUND",
        405: "METHOD_NOT_ALLOWED",
        409: "CONFLICT",
        422: "UNPROCESSABLE_ENTITY",
        429: "THROTTLED",
        500: "INTERNAL_SERVER_ERROR",
    }
    return codes.get(status_code, "ERROR")


def _get_error_message(data) -> str:
    if isinstance(data, dict):
        # DRF often wraps messages in {"detail": "..."}
        if "detail" in data:
            return str(data["detail"])
        # Return first field error as the top-level message
        first_key = next(iter(data))
        first_val = data[first_key]
        if isinstance(first_val, list):
            return f"{first_key}: {first_val[0]}"
        return str(first_val)
    if isinstance(data, list) and data:
        return str(data[0])
    return "An error occurred."


def _get_error_details(data) -> dict | None:
    """Return field-level validation errors, if any."""
    if isinstance(data, dict) and "detail" not in data:
        return {
            field: [str(e) for e in errors] if isinstance(errors, list) else [str(errors)]
            for field, errors in data.items()
        }
    return None


class APIError(Exception):
    """Raise from business-logic code to surface a clean JSON error."""

    def __init__(self, message: str, code: str = "ERROR", status_code: int = 400):
        self.message = message
        self.code = code
        self.status_code = status_code
        super().__init__(message)

    def to_response(self) -> Response:
        return Response(
            {
                "success": False,
                "error": {
                    "code": self.code,
                    "message": self.message,
                    "details": None,
                },
            },
            status=self.status_code,
        )
