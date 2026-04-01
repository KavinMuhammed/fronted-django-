"""
Management command: python manage.py seed_data

Populates the database with realistic sample data for development/demo.
Safe to run multiple times — uses get_or_create to avoid duplicates.

Usage:
    python manage.py seed_data              # seed everything
    python manage.py seed_data --users 20  # custom user count
    python manage.py seed_data --flush     # wipe & re-seed
"""

import random
import decimal
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils.text import slugify

User = get_user_model()

CATEGORIES = [
    ("Electronics", "Latest gadgets, phones, laptops, and tech accessories."),
    ("Clothing", "Men's, women's and children's fashion."),
    ("Books", "Fiction, non-fiction, textbooks and e-books."),
    ("Home & Garden", "Furniture, decor, tools and garden supplies."),
    ("Sports & Outdoors", "Equipment and apparel for every sport and adventure."),
    ("Beauty & Personal Care", "Skincare, haircare, makeup and wellness products."),
    ("Toys & Games", "Toys, board games, puzzles and collectibles."),
    ("Food & Grocery", "Fresh produce, pantry staples and specialty foods."),
]

PRODUCTS = [
    # Electronics
    ("iPhone 15 Pro", "Electronics", "Latest Apple flagship with A17 Pro chip, titanium build, and 48MP camera system.", "1199.99", "1299.99", 45),
    ("Samsung Galaxy S24 Ultra", "Electronics", "Flagship Android phone with built-in S Pen, 200MP camera, and AI features.", "1099.99", "1199.99", 32),
    ("MacBook Air M3", "Electronics", "Ultra-thin laptop with Apple M3 chip, 18-hour battery life and Liquid Retina display.", "1299.99", None, 20),
    ("Sony WH-1000XM5 Headphones", "Electronics", "Industry-leading noise cancellation with 30-hour battery and premium sound.", "349.99", "399.99", 78),
    ("iPad Pro 12.9\"", "Electronics", "The most powerful iPad ever with M2 chip, ProMotion display and Thunderbolt port.", "1099.99", None, 25),
    ("Dell XPS 15 Laptop", "Electronics", "Premium Windows laptop with OLED display, Intel Core i9 and dedicated GPU.", "1799.99", "1999.99", 15),
    ("Apple Watch Series 9", "Electronics", "Advanced health tracking with double-tap gesture, bright always-on display.", "399.99", "429.99", 60),
    ("Logitech MX Master 3S", "Electronics", "Professional wireless mouse with MagSpeed scrolling and quiet clicks.", "99.99", "119.99", 120),

    # Clothing
    ("Classic Oxford Shirt", "Clothing", "100% premium cotton Oxford shirt. Available in multiple colours. Machine washable.", "49.99", "69.99", 200),
    ("Slim-Fit Chino Trousers", "Clothing", "Versatile stretch chinos perfect for office or casual wear.", "59.99", None, 150),
    ("Merino Wool Sweater", "Clothing", "Lightweight, itch-free merino wool jumper. Naturally temperature-regulating.", "89.99", "110.00", 85),
    ("Running Jacket", "Clothing", "Lightweight, water-resistant jacket with reflective details for visibility.", "79.99", "99.99", 65),

    # Books
    ("Clean Code", "Books", "A classic guide to writing maintainable, readable software by Robert C. Martin.", "39.99", "49.99", 200),
    ("The Pragmatic Programmer", "Books", "Timeless advice for software developers — from journeyman to master.", "44.99", None, 180),
    ("Atomic Habits", "Books", "An easy & proven way to build good habits and break bad ones by James Clear.", "18.99", "24.99", 500),
    ("Designing Data-Intensive Applications", "Books", "The big ideas behind reliable, scalable and maintainable systems.", "54.99", "64.99", 95),

    # Home & Garden
    ("Instant Pot Duo 7-in-1", "Home & Garden", "Pressure cooker, slow cooker, rice cooker, steamer, sauté pan and more.", "79.99", "99.99", 90),
    ("Dyson V15 Detect Vacuum", "Home & Garden", "Powerful cordless vacuum with laser dust detection and LCD screen.", "649.99", "749.99", 30),
    ("Philips Hue Starter Kit", "Home & Garden", "Smart bulbs with 16 million colours, voice control and app automation.", "129.99", "149.99", 55),

    # Sports & Outdoors
    ("Yoga Mat Premium", "Sports & Outdoors", "Non-slip, eco-friendly TPE yoga mat with alignment lines. 6mm thick.", "49.99", "59.99", 200),
    ("Adjustable Dumbbell Set", "Sports & Outdoors", "Space-saving adjustable dumbbells from 5–52.5 lbs. Replaces 15 sets.", "349.99", "429.99", 25),
    ("Garmin Forerunner 255", "Sports & Outdoors", "GPS running watch with heart rate, training readiness and race predictor.", "299.99", "349.99", 40),

    # Beauty
    ("CeraVe Moisturising Cream", "Beauty & Personal Care", "Developed with dermatologists. Provides 24-hour hydration for dry skin.", "14.99", None, 300),
    ("Oral-B iO Series 9", "Beauty & Personal Care", "Electric toothbrush with AI-powered tracking and 3D teeth-whitening.", "199.99", "249.99", 70),
]


class Command(BaseCommand):
    help = "Seed the database with sample eCommerce data."

    def add_arguments(self, parser):
        parser.add_argument("--users", type=int, default=10, help="Number of sample users to create.")
        parser.add_argument("--flush", action="store_true", help="Delete existing data before seeding.")

    def handle(self, *args, **options):
        if options["flush"]:
            self.stdout.write(self.style.WARNING("Flushing existing data…"))
            self._flush()

        self.stdout.write("Seeding categories…")
        categories = self._seed_categories()

        self.stdout.write("Seeding products…")
        self._seed_products(categories)

        self.stdout.write("Seeding users…")
        self._seed_users(options["users"])

        self.stdout.write("Seeding admin user…")
        self._seed_admin()

        self.stdout.write(self.style.SUCCESS("\n✅  Seed complete!\n"))
        self.stdout.write("  Admin credentials:")
        self.stdout.write("    Email   : admin@ecommerce.com")
        self.stdout.write("    Password: Admin1234!\n")
        self.stdout.write("  Test user credentials:")
        self.stdout.write("    Email   : user@ecommerce.com")
        self.stdout.write("    Password: User1234!\n")

    # ──────────────────────────────────────────────────────────
    #  Private helpers
    # ──────────────────────────────────────────────────────────

    def _flush(self):
        from products.models import Category, Product
        from orders.models import Order
        from cart.models import Cart
        from payments.models import Payment

        Payment.objects.all().delete()
        Order.objects.all().delete()
        Cart.objects.all().delete()
        Product.objects.all().delete()
        Category.objects.all().delete()
        User.objects.filter(is_superuser=False).delete()
        self.stdout.write("  Data flushed.")

    def _seed_categories(self):
        from products.models import Category

        result = {}
        for name, description in CATEGORIES:
            cat, created = Category.objects.get_or_create(
                slug=slugify(name),
                defaults={"name": name, "description": description, "is_active": True},
            )
            result[name] = cat
            if created:
                self.stdout.write(f"  + Category: {name}")
        return result

    def _seed_products(self, categories):
        from products.models import Product

        for name, cat_name, description, price, compare_price, stock in PRODUCTS:
            category = categories.get(cat_name)
            price_d = decimal.Decimal(price)
            compare_d = decimal.Decimal(compare_price) if compare_price else None

            product, created = Product.objects.get_or_create(
                slug=slugify(name),
                defaults={
                    "name": name,
                    "description": description,
                    "price": price_d,
                    "compare_price": compare_d,
                    "stock": stock,
                    "category": category,
                    "is_active": True,
                    "is_featured": random.random() > 0.6,
                },
            )
            if created:
                self.stdout.write(f"  + Product: {name}")

    def _seed_users(self, count):
        first_names = [
            "Alice", "Bob", "Carol", "David", "Eve", "Frank",
            "Grace", "Hank", "Iris", "Jack", "Karen", "Leo",
            "Mia", "Noah", "Olivia", "Paul", "Quinn", "Rachel",
        ]
        last_names = [
            "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia",
            "Miller", "Davis", "Wilson", "Anderson", "Taylor", "Thomas",
        ]

        # Predictable test user
        User.objects.get_or_create(
            email="user@ecommerce.com",
            defaults={
                "first_name": "Test",
                "last_name": "User",
                "role": "user",
                "is_active": True,
            },
        )[0].set_password("User1234!")

        test_user = User.objects.get(email="user@ecommerce.com")
        test_user.set_password("User1234!")
        test_user.save()
        self.stdout.write("  + Test user: user@ecommerce.com / User1234!")

        # Random users
        created_count = 0
        for i in range(count):
            first = random.choice(first_names)
            last = random.choice(last_names)
            email = f"{first.lower()}.{last.lower()}{i}@example.com"

            if not User.objects.filter(email=email).exists():
                user = User.objects.create_user(
                    email=email,
                    password="Password123!",
                    first_name=first,
                    last_name=last,
                    role="user",
                )
                created_count += 1

        self.stdout.write(f"  + {created_count} random users created.")

    def _seed_admin(self):
        admin, created = User.objects.get_or_create(
            email="admin@ecommerce.com",
            defaults={
                "first_name": "Super",
                "last_name": "Admin",
                "role": "admin",
                "is_staff": True,
                "is_superuser": True,
                "is_active": True,
            },
        )
        admin.set_password("Admin1234!")
        admin.is_staff = True
        admin.is_superuser = True
        admin.role = "admin"
        admin.save()

        if created:
            self.stdout.write("  + Admin user: admin@ecommerce.com / Admin1234!")
        else:
            self.stdout.write("  ✓ Admin user already exists — password reset to Admin1234!")
