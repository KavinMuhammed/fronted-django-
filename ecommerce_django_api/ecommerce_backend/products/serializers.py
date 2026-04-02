from rest_framework import serializers
from .models import Category, Product, ProductImage, Review


class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField()
    product_count = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = [
            "id", "name", "slug", "description", "image",
            "parent", "children", "product_count", "is_active",
        ]
        read_only_fields = ["slug"]

    def get_children(self, obj):
        children = obj.children.filter(is_active=True)
        return CategorySerializer(children, many=True, context=self.context).data

    def get_product_count(self, obj):
        return obj.products.filter(is_active=True).count()


class CategoryWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["name", "description", "image", "parent", "is_active"]


class ProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ["id", "image", "alt_text", "is_primary", "order"]


class ReviewSerializer(serializers.ModelSerializer):
    user_email = serializers.ReadOnlyField(source="user.email")
    user_name = serializers.ReadOnlyField(source="user.full_name")

    class Meta:
        model = Review
        fields = [
            "id", "user_email", "user_name", "rating", "title",
            "body", "is_approved", "created_at",
        ]
        read_only_fields = ["id", "user_email", "user_name", "is_approved", "created_at"]

    def validate(self, attrs):
        request = self.context.get("request")
        product = self.context.get("product")
        if request and product:
            existing = Review.objects.filter(
                user=request.user, product=product
            ).exclude(pk=self.instance.pk if self.instance else None)
            if existing.exists():
                raise serializers.ValidationError("You have already reviewed this product.")
        return attrs

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        validated_data["product"] = self.context["product"]
        return super().create(validated_data)


class ProductListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""

    category_name = serializers.ReadOnlyField(source="category.name")
    primary_image = serializers.SerializerMethodField()
    in_stock = serializers.ReadOnlyField()
    discount_percentage = serializers.ReadOnlyField()
    average_rating = serializers.ReadOnlyField()
    review_count = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "price", "compare_price",
            "discount_percentage", "category", "category_name",
            "primary_image", "in_stock", "stock", "country",
            "is_featured", "average_rating", "review_count",
        ]

    def get_primary_image(self, obj):
        img = obj.images.filter(is_primary=True).first() or obj.images.first()
        if img:
            request = self.context.get("request")
            return request.build_absolute_uri(img.image.url) if request else img.image.url
        if obj.image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return None


class ProductDetailSerializer(serializers.ModelSerializer):
    """Full serializer for detail & write operations."""

    category_name = serializers.ReadOnlyField(source="category.name")
    images = ProductImageSerializer(many=True, read_only=True)
    reviews = serializers.SerializerMethodField()
    in_stock = serializers.ReadOnlyField()
    discount_percentage = serializers.ReadOnlyField()
    average_rating = serializers.ReadOnlyField()
    review_count = serializers.ReadOnlyField()

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "description", "price", "compare_price",
            "discount_percentage", "sku", "stock", "in_stock", "category",
            "category_name", "image", "images", "weight", "is_active",
            "is_featured", "average_rating", "review_count", "reviews", "country",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "slug", "sku", "created_at", "updated_at"]

    def get_reviews(self, obj):
        reviews = obj.reviews.filter(is_approved=True)[:5]
        return ReviewSerializer(reviews, many=True).data


class ProductWriteSerializer(serializers.ModelSerializer):
    """Used for create / update (admin only)."""

    class Meta:
        model = Product
        fields = [
            "name", "description", "price", "compare_price", "stock",
            "category", "image", "weight", "is_active", "is_featured",
        ]

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Price must be greater than zero.")
        return value

    def validate(self, attrs):
        compare_price = attrs.get("compare_price")
        price = attrs.get("price", getattr(self.instance, "price", None))
        if compare_price and price and compare_price <= price:
            raise serializers.ValidationError(
                {"compare_price": "Compare price must be greater than the selling price."}
            )
        return attrs
