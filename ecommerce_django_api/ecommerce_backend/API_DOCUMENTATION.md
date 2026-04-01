# eCommerce API — Complete Documentation

## Base URL
```
http://localhost:8000/api/
```
All responses are JSON. Authentication uses Bearer tokens (JWT).

---

## Authentication

All protected endpoints require:
```
Authorization: Bearer <access_token>
```

---

## 🔐 Auth Endpoints `/api/auth/`

### POST `/api/auth/register/`
Register a new user account.

**Request:**
```json
{
  "email": "user@example.com",
  "first_name": "Jane",
  "last_name": "Doe",
  "password": "SecurePass1!",
  "password2": "SecurePass1!",
  "phone": "+1-555-0100"
}
```
**Response `201`:**
```json
{
  "success": true,
  "message": "Registration successful.",
  "tokens": {
    "access": "<jwt_access_token>",
    "refresh": "<jwt_refresh_token>"
  },
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "Jane Doe",
    "role": "user"
  }
}
```

---

### POST `/api/auth/login/`
Login with email and password.

**Request:**
```json
{
  "email": "user@example.com",
  "password": "SecurePass1!"
}
```
**Response `200`:**
```json
{
  "success": true,
  "access": "<jwt_access_token>",
  "refresh": "<jwt_refresh_token>",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "full_name": "Jane Doe",
    "role": "user",
    "avatar": null
  }
}
```

---

### POST `/api/auth/logout/`
🔒 *Authenticated*. Blacklists the refresh token.

**Request:**
```json
{ "refresh": "<jwt_refresh_token>" }
```
**Response `200`:**
```json
{ "success": true, "message": "Logged out successfully." }
```

---

### POST `/api/auth/token/refresh/`
Get a new access token using a refresh token.

**Request:**
```json
{ "refresh": "<jwt_refresh_token>" }
```
**Response `200`:**
```json
{ "access": "<new_jwt_access_token>" }
```

---

### GET `/api/auth/profile/`
🔒 *Authenticated*. Retrieve authenticated user profile.

**Response `200`:**
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "first_name": "Jane",
    "last_name": "Doe",
    "full_name": "Jane Doe",
    "phone": "",
    "avatar": null,
    "role": "user",
    "is_email_verified": false,
    "date_joined": "2024-01-15T10:00:00Z"
  }
}
```

---

### PATCH `/api/auth/profile/`
🔒 *Authenticated*. Update name, phone, or avatar.

**Request:**
```json
{ "first_name": "Janet", "phone": "+1-555-0101" }
```

---

### POST `/api/auth/change-password/`
🔒 *Authenticated*.

**Request:**
```json
{
  "old_password": "OldPass1!",
  "new_password": "NewPass2@",
  "new_password2": "NewPass2@"
}
```

---

### POST `/api/auth/password-reset/`
Request a password reset email. Always returns `200` (prevents email enumeration).

**Request:**
```json
{ "email": "user@example.com" }
```

---

### POST `/api/auth/password-reset/confirm/`
Confirm the reset using the emailed token.

**Request:**
```json
{
  "token": "uuid-from-email",
  "new_password": "NewPass2@",
  "new_password2": "NewPass2@"
}
```

---

### GET `/api/auth/addresses/`
🔒 *Authenticated*. List user's saved addresses.

### POST `/api/auth/addresses/`
🔒 *Authenticated*. Create a new address.

**Request:**
```json
{
  "address_type": "shipping",
  "full_name": "Jane Doe",
  "street_address": "123 Main St",
  "apartment": "Apt 4B",
  "city": "New York",
  "state": "NY",
  "postal_code": "10001",
  "country": "US",
  "phone": "+1-555-0100",
  "is_default": true
}
```

### PATCH `/api/auth/addresses/{id}/`
🔒 *Authenticated*. Update an address.

### DELETE `/api/auth/addresses/{id}/`
🔒 *Authenticated*. Delete an address.

---

## 🛍️ Product Endpoints `/api/products/`

### GET `/api/products/`
Public. List all active products with search, filter, and pagination.

**Query Parameters:**

| Param | Type | Description |
|-------|------|-------------|
| `search` | string | Search name, description, SKU, category |
| `category` | int | Filter by category ID |
| `category_slug` | string | Filter by category slug |
| `min_price` | decimal | Minimum price |
| `max_price` | decimal | Maximum price |
| `in_stock` | boolean | Only in-stock items |
| `is_featured` | boolean | Featured products only |
| `ordering` | string | `price`, `-price`, `created_at`, `-created_at`, `name` |
| `page` | int | Page number |
| `page_size` | int | Results per page (max 100) |

**Response `200`:**
```json
{
  "success": true,
  "pagination": {
    "count": 150,
    "total_pages": 8,
    "current_page": 1,
    "next": "http://localhost:8000/api/products/?page=2",
    "previous": null,
    "page_size": 20
  },
  "results": [
    {
      "id": "uuid",
      "name": "iPhone 15 Pro",
      "slug": "iphone-15-pro",
      "price": "1199.99",
      "compare_price": "1299.99",
      "discount_percentage": 7.7,
      "category": 1,
      "category_name": "Electronics",
      "primary_image": "http://localhost:8000/media/products/iphone.jpg",
      "in_stock": true,
      "stock": 45,
      "is_featured": true,
      "average_rating": 4.7,
      "review_count": 23
    }
  ]
}
```

---

### GET `/api/products/{slug}/`
Public. Full product detail.

**Response `200`:**
```json
{
  "success": true,
  "product": {
    "id": "uuid",
    "name": "iPhone 15 Pro",
    "slug": "iphone-15-pro",
    "description": "Latest Apple flagship...",
    "price": "1199.99",
    "compare_price": "1299.99",
    "discount_percentage": 7.7,
    "sku": "SKU-ABCD1234",
    "stock": 45,
    "in_stock": true,
    "category": 1,
    "category_name": "Electronics",
    "image": "http://...",
    "images": [{ "id": 1, "image": "http://...", "is_primary": true }],
    "weight": "0.19",
    "is_active": true,
    "is_featured": true,
    "average_rating": 4.7,
    "review_count": 23,
    "reviews": [...],
    "created_at": "2024-01-01T00:00:00Z"
  }
}
```

---

### POST `/api/products/` 🔒 Admin only
Create a product.

**Request:**
```json
{
  "name": "New Product",
  "description": "Description text",
  "price": "49.99",
  "compare_price": "59.99",
  "stock": 100,
  "category": 1,
  "weight": "0.5",
  "is_active": true,
  "is_featured": false
}
```

### PATCH `/api/products/{slug}/` 🔒 Admin only
Update any fields on a product.

### DELETE `/api/products/{slug}/` 🔒 Admin only
Delete a product.

---

### GET `/api/products/{slug}/reviews/`
Public. List approved reviews for a product.

### POST `/api/products/{slug}/reviews/` 🔒 Authenticated
Submit a review (one per user per product).

**Request:**
```json
{
  "rating": 5,
  "title": "Excellent!",
  "body": "Best product I've ever bought."
}
```

---

### GET `/api/products/featured/`
Public. Returns up to 12 featured products.

---

### GET `/api/products/categories/`
Public. Full category tree with nested children.

### POST `/api/products/categories/` 🔒 Admin only
### PATCH `/api/products/categories/{slug}/` 🔒 Admin only
### DELETE `/api/products/categories/{slug}/` 🔒 Admin only

---

## 🛒 Cart Endpoints `/api/cart/`

Cart works for both authenticated users and anonymous guests.
Guest identity is maintained by a Django session cookie.

### GET `/api/cart/`
Get the current cart (auth or guest).

**Response `200`:**
```json
{
  "success": true,
  "cart": {
    "id": "uuid",
    "items": [
      {
        "id": 1,
        "product": "uuid",
        "product_detail": { "name": "...", "price": "...", ... },
        "quantity": 2,
        "line_total": "99.98"
      }
    ],
    "total_items": 2,
    "subtotal": "99.98",
    "is_empty": false
  }
}
```

---

### POST `/api/cart/items/`
Add a product to the cart. Works for guests and auth users.

**Request:**
```json
{
  "product_id": "product-uuid",
  "quantity": 2
}
```
**Response `201`:**
```json
{
  "success": true,
  "message": "Added 2× 'iPhone 15 Pro' to cart.",
  "cart": { ... }
}
```

---

### PATCH `/api/cart/items/{item_id}/`
Update item quantity.

**Request:**
```json
{ "quantity": 5 }
```

---

### DELETE `/api/cart/items/{item_id}/`
Remove a specific item.

### DELETE `/api/cart/`
Clear all items from the cart.

---

## 📦 Order Endpoints `/api/orders/`

### POST `/api/orders/` 🔒 Authenticated
Create an order from the current cart.

**Request (with saved address):**
```json
{
  "shipping_address_id": 7,
  "notes": "Please leave at door."
}
```

**Request (manual address):**
```json
{
  "shipping_name": "Jane Doe",
  "shipping_street": "123 Main St",
  "shipping_city": "New York",
  "shipping_state": "NY",
  "shipping_postal_code": "10001",
  "shipping_country": "US",
  "notes": "Ring bell twice."
}
```

**Response `201`:**
```json
{
  "success": true,
  "order": {
    "id": "uuid",
    "order_number": "ORD-AB12CD34",
    "status": "pending",
    "subtotal": "90.00",
    "shipping_cost": "0.00",
    "tax": "7.20",
    "total_price": "97.20",
    "item_count": 3,
    "can_cancel": true,
    "items": [
      {
        "id": 1,
        "product_name": "iPhone 15 Pro",
        "product_sku": "SKU-ABCD1234",
        "unit_price": "30.00",
        "quantity": 3,
        "line_total": "90.00"
      }
    ],
    "status_history": [
      {
        "from_status": "",
        "to_status": "pending",
        "changed_by_email": "user@example.com",
        "note": "Order created.",
        "created_at": "2024-01-15T12:00:00Z"
      }
    ],
    "created_at": "2024-01-15T12:00:00Z"
  }
}
```

---

### GET `/api/orders/` 🔒 Authenticated
List the authenticated user's own orders.

**Query Parameters:** `status`, `ordering`

---

### GET `/api/orders/{id}/` 🔒 Authenticated
Retrieve a single order. Users can only access their own orders.

---

### POST `/api/orders/{id}/cancel/` 🔒 Authenticated
Cancel an order (only works when status is `pending` or `confirmed`).

---

### GET `/api/orders/all/` 🔒 Admin only
List all orders across all users.

---

### PATCH `/api/orders/{id}/status/` 🔒 Admin only
Update the order status.

**Request:**
```json
{
  "status": "shipped",
  "note": "Shipped via FedEx. Tracking: 123456789."
}
```

**Order Status Flow:**
```
pending → confirmed → paid → processing → shipped → delivered
    ↓          ↓        ↓
 cancelled  cancelled  refunded                         ↓
                                                     refunded
```

---

## 💳 Payment Endpoints `/api/payments/`

### POST `/api/payments/create-intent/` 🔒 Authenticated
Create a Stripe PaymentIntent for an order.

**Request:**
```json
{ "order_id": "order-uuid" }
```

**Response `201`:**
```json
{
  "success": true,
  "payment_id": "uuid",
  "client_secret": "pi_mock_xxx_secret_yyy",
  "amount": "97.20",
  "currency": "usd",
  "publishable_key": "pk_test_..."
}
```

**Frontend usage (React):**
```js
const { error } = await stripe.confirmCardPayment(client_secret, {
  payment_method: { card: cardElement }
});
```

---

### POST `/api/payments/mock-confirm/` 🔒 Authenticated
*(Development only — disabled in production)*
Simulate a successful Stripe payment without a real card.

**Request:**
```json
{ "payment_intent_id": "pi_mock_xxx..." }
```

---

### POST `/api/payments/webhook/`
Stripe webhook endpoint. Stripe sends signed events here automatically.
No authentication needed (Stripe signature is verified internally).

**Handled events:**
- `payment_intent.succeeded` → marks order as **paid**
- `payment_intent.payment_failed` → marks payment as **failed**

---

### GET `/api/payments/history/` 🔒 Authenticated
List the user's payment history.

---

### POST `/api/payments/{payment_id}/refund/` 🔒 Admin only
Issue a full refund for a succeeded payment.

**Request:**
```json
{ "reason": "Customer returned the item." }
```

---

## ❌ Error Response Format

All errors follow this envelope:

```json
{
  "success": false,
  "error": {
    "code": "BAD_REQUEST",
    "message": "price: Price must be greater than zero.",
    "details": {
      "price": ["Price must be greater than zero."]
    }
  }
}
```

**Error codes:**

| HTTP | code |
|------|------|
| 400 | `BAD_REQUEST` |
| 401 | `UNAUTHORIZED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND` |
| 429 | `THROTTLED` |
| 500 | `INTERNAL_SERVER_ERROR` |

---

## 🔒 Rate Limiting

| Scope | Limit |
|-------|-------|
| Anonymous | 100 req/hour |
| Authenticated | 1000 req/hour |
| Auth endpoints (login/register/reset) | 20 req/hour |

---

## 📖 Interactive Docs
- **Swagger UI**: `http://localhost:8000/api/docs/`
- **ReDoc**: `http://localhost:8000/api/redoc/`
- **OpenAPI schema**: `http://localhost:8000/api/schema/`
