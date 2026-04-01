# eCommerce Django REST API

A production-ready eCommerce backend built with Django, DRF, PostgreSQL, JWT, and Stripe.

---

## 📋 Table of Contents
1. [Tech Stack](#tech-stack)
2. [Project Structure](#project-structure)
3. [Quick Setup](#quick-setup)
4. [Environment Variables](#environment-variables)
5. [Running the Project](#running-the-project)
6. [Seed Data](#seed-data)
7. [Running Tests](#running-tests)
8. [Deployment](#deployment)
9. [Stripe Integration](#stripe-integration)

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Django 4.2 + Django REST Framework 3.14 |
| Database | PostgreSQL 15+ |
| Auth | SimpleJWT (RS256, token blacklisting) |
| Payments | Stripe (with mock fallback for dev) |
| Cache | Redis (via django-redis) |
| Task Queue | Celery + Redis |
| Docs | drf-spectacular (Swagger / ReDoc) |
| Static Files | WhiteNoise |
| CORS | django-cors-headers |

---

## 📁 Project Structure

```
ecommerce_backend/
├── ecommerce/              # Core config (settings, urls, pagination, exceptions)
│   ├── settings.py
│   ├── urls.py
│   ├── pagination.py       # StandardResultsPagination
│   ├── exceptions.py       # Custom error envelope
│   └── permissions.py      # IsAdminUser, IsOwnerOrAdmin, IsAdminOrReadOnly
│
├── accounts/               # Auth, user profiles, addresses, password reset
│   ├── models.py           # User, Address, PasswordResetToken
│   ├── managers.py         # Custom UserManager
│   ├── serializers.py      # Register, Login, Profile, Address, Password
│   ├── views.py            # Register, Login, Logout, Profile, Addresses
│   ├── urls.py
│   ├── signals.py          # Merge guest cart on login
│   └── admin.py
│
├── products/               # Product catalog
│   ├── models.py           # Category, Product, ProductImage, Review
│   ├── serializers.py      # List/Detail/Write + Category + Review
│   ├── filters.py          # ProductFilter (price range, category, stock)
│   ├── views.py            # CategoryViewSet, ProductViewSet
│   ├── urls.py
│   └── admin.py
│
├── cart/                   # Shopping cart (auth + guest)
│   ├── models.py           # Cart, CartItem
│   ├── serializers.py
│   ├── services.py         # add_item, update_item, remove_item, merge_guest_cart
│   ├── views.py
│   ├── urls.py
│   └── admin.py
│
├── orders/                 # Order management
│   ├── models.py           # Order, OrderItem, OrderStatusHistory
│   ├── serializers.py
│   ├── services.py         # create_order_from_cart, update_order_status
│   ├── signals.py          # Order confirmation + status emails
│   ├── views.py            # OrderViewSet
│   ├── urls.py
│   └── admin.py
│
├── payments/               # Stripe payments
│   ├── models.py           # Payment
│   ├── serializers.py
│   ├── services.py         # create_payment_intent, handle_success/failure, refund
│   ├── views.py            # CreateIntent, MockConfirm, Webhook, History, Refund
│   ├── urls.py
│   └── admin.py
│
├── scripts/
│   └── management/commands/seed_data.py   # Sample data generator
│
├── tests/
│   ├── test_accounts.py
│   ├── test_products.py
│   ├── test_cart.py
│   ├── test_orders.py
│   └── test_payments.py
│
├── conftest.py             # pytest shared fixtures
├── pytest.ini
├── requirements.txt
├── .env.example
├── API_DOCUMENTATION.md
└── README.md
```

---

## ⚡ Quick Setup

### 1. Prerequisites
- Python 3.11+
- PostgreSQL 15+
- Redis (optional for dev, required for Celery)

### 2. Clone & Create Virtual Environment
```bash
git clone <your-repo-url>
cd ecommerce_backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables
```bash
cp .env.example .env
# Now edit .env with your actual values (see section below)
```

### 5. Create PostgreSQL Database
```bash
psql -U postgres
CREATE DATABASE ecommerce_db;
CREATE USER ecommerce_user WITH PASSWORD 'yourpassword';
GRANT ALL PRIVILEGES ON DATABASE ecommerce_db TO ecommerce_user;
\q
```

### 6. Create the logs directory
```bash
mkdir -p logs
```

### 7. Run Migrations
```bash
python manage.py migrate
```

### 8. Seed Sample Data
```bash
python manage.py seed_data
```

### 9. Start the Development Server
```bash
python manage.py runserver
```

The API is now live at **http://localhost:8000/**
Interactive docs at **http://localhost:8000/api/docs/**

---

## 🔑 Environment Variables

Copy `.env.example` to `.env` and fill in:

```env
# ── Django ──────────────────────────────
SECRET_KEY=your-50-char-random-secret-key
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# ── Database ────────────────────────────
DB_NAME=ecommerce_db
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432

# ── JWT ─────────────────────────────────
JWT_ACCESS_TOKEN_LIFETIME_MINUTES=60
JWT_REFRESH_TOKEN_LIFETIME_DAYS=7

# ── Email (use console backend for dev) ─
EMAIL_BACKEND=django.core.mail.backends.console.EmailBackend

# ── Stripe (mock keys for dev) ──────────
STRIPE_PUBLISHABLE_KEY=pk_test_mock
STRIPE_SECRET_KEY=sk_test_mock
STRIPE_WEBHOOK_SECRET=whsec_mock

# ── CORS ────────────────────────────────
CORS_ALLOWED_ORIGINS=http://localhost:3000

# ── Frontend URL ────────────────────────
FRONTEND_URL=http://localhost:3000
```

**For production**, set:
```env
DEBUG=False
SECRET_KEY=<cryptographically-random-50-char-key>
STRIPE_SECRET_KEY=sk_live_...
EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
```

---

## 🚀 Running the Project

### Development
```bash
python manage.py runserver
```

### With Celery (background tasks)
```bash
# Terminal 1 — Django
python manage.py runserver

# Terminal 2 — Celery worker
celery -A ecommerce worker -l info

# Terminal 3 — Redis (if running locally)
redis-server
```

### Create superuser manually
```bash
python manage.py createsuperuser
```

---

## 🌱 Seed Data

```bash
# Seed with defaults (10 random users, all products/categories)
python manage.py seed_data

# Seed with 50 users
python manage.py seed_data --users 50

# Wipe existing data then re-seed
python manage.py seed_data --flush
```

After seeding:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@ecommerce.com | Admin1234! |
| User | user@ecommerce.com | User1234! |

---

## 🧪 Running Tests

```bash
# Run all tests
python manage.py test tests

# Or with pytest (more detailed output)
pytest

# With coverage report
pytest --cov=. --cov-report=html
open htmlcov/index.html

# Run a specific test file
pytest tests/test_accounts.py -v

# Run a specific test case
pytest tests/test_orders.py::OrderCreateTests -v
```

---

## 🌐 Stripe Integration

### Development (Mock Mode)
When `STRIPE_SECRET_KEY=sk_test_mock`, the API uses a built-in mock.
No Stripe account needed. Use the mock confirm endpoint:

```bash
# 1. Create a payment intent
POST /api/payments/create-intent/
{ "order_id": "<uuid>" }

# 2. Simulate success (dev only)
POST /api/payments/mock-confirm/
{ "payment_intent_id": "pi_mock_xxx..." }
```

### Production (Real Stripe)
1. Create a Stripe account at https://stripe.com
2. Get your API keys from the Stripe Dashboard
3. Update `.env`:
   ```
   STRIPE_PUBLISHABLE_KEY=pk_live_...
   STRIPE_SECRET_KEY=sk_live_...
   ```
4. Register your webhook endpoint in Stripe Dashboard:
   - URL: `https://yourdomain.com/api/payments/webhook/`
   - Events: `payment_intent.succeeded`, `payment_intent.payment_failed`
5. Copy the webhook signing secret:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

### React Frontend Integration
```js
import { loadStripe } from '@stripe/stripe-js';
import { CardElement, useStripe, useElements } from '@stripe/react-stripe-js';

const stripe = await loadStripe(publishableKey);

// After getting client_secret from POST /api/payments/create-intent/
const { error, paymentIntent } = await stripe.confirmCardPayment(clientSecret, {
  payment_method: {
    card: cardElement,
    billing_details: { name: 'Jane Doe' }
  }
});
```

---

## 🚢 Deployment (Production Checklist)

```bash
# 1. Set DEBUG=False and configure ALLOWED_HOSTS in .env

# 2. Collect static files
python manage.py collectstatic --noinput

# 3. Run migrations on the production DB
python manage.py migrate

# 4. Start with Gunicorn
gunicorn ecommerce.wsgi:application \
  --bind 0.0.0.0:8000 \
  --workers 4 \
  --timeout 60

# 5. Use Nginx as a reverse proxy (recommended)
# 6. Set up SSL certificates (Let's Encrypt / Certbot)
# 7. Configure PostgreSQL connection pooling (PgBouncer)
# 8. Run Celery with supervisor or systemd
```

### Docker Compose (minimal example)
```yaml
version: '3.9'
services:
  web:
    build: .
    command: gunicorn ecommerce.wsgi:application --bind 0.0.0.0:8000
    env_file: .env
    depends_on: [db, redis]

  db:
    image: postgres:15
    environment:
      POSTGRES_DB: ecommerce_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password

  redis:
    image: redis:7-alpine

  celery:
    build: .
    command: celery -A ecommerce worker -l info
    env_file: .env
    depends_on: [db, redis]
```

---

## 🔒 Security Notes

- JWT tokens are blacklisted on logout (requires `token_blacklist` app)
- Passwords use Django's PBKDF2 hasher (300k iterations)
- Password reset tokens expire in 1 hour and are single-use
- All endpoints use HTTPS in production (`SECURE_SSL_REDIRECT=True`)
- Rate limiting: 100/hr anon, 1000/hr auth, 20/hr for auth endpoints
- Admin endpoints require both `is_staff=True` and `role="admin"`
- Guest cart merges into user cart on login without data loss
- Stock decrements and order creation run in atomic DB transactions
- Stripe webhook signatures are verified before processing
