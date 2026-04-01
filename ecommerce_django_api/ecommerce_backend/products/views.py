"""
Product & Category ViewSets with full CRUD, filtering, search, pagination.
Public read access; admin-only write access.
"""

import logging
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, JSONParser
from django_filters.rest_framework import DjangoFilterBackend

from ecommerce.permissions import IsAdminOrReadOnly
from .models import Category, Product, ProductImage, Review
from .serializers import (
    CategorySerializer,
    CategoryWriteSerializer,
    ProductListSerializer,
    ProductDetailSerializer,
    ProductWriteSerializer,
    ProductImageSerializer,
    ReviewSerializer,
)
from .filters import ProductFilter

logger = logging.getLogger("ecommerce")

SUCCESS = {"success": True}


class CategoryViewSet(viewsets.ModelViewSet):
    """
    GET    /api/products/categories/          – list all active categories
    GET    /api/products/categories/{id}/     – retrieve one
    POST   /api/products/categories/          – admin only
    PUT    /api/products/categories/{id}/     – admin only
    DELETE /api/products/categories/{id}/     – admin only
    """

    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"

    def get_queryset(self):
        qs = Category.objects.prefetch_related("children").filter(parent=None)
        if not (self.request.user.is_authenticated and self.request.user.is_admin):
            qs = qs.filter(is_active=True)
        return qs

    def get_serializer_class(self):
        if self.request.method in ("POST", "PUT", "PATCH"):
            return CategoryWriteSerializer
        return CategorySerializer

    def list(self, request, *args, **kwargs):
        qs = self.get_queryset()
        serializer = self.get_serializer(qs, many=True)
        return Response({**SUCCESS, "categories": serializer.data})

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = self.get_serializer(instance)
        return Response({**SUCCESS, "category": serializer.data})

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        category = serializer.save()
        return Response(
            {**SUCCESS, "category": CategorySerializer(category).data},
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        category = serializer.save()
        return Response({**SUCCESS, "category": CategorySerializer(category).data})

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({**SUCCESS, "message": "Category deleted."}, status=status.HTTP_200_OK)


class ProductViewSet(viewsets.ModelViewSet):
    """
    GET    /api/products/                  – public listing with search/filter/page
    GET    /api/products/{slug}/           – public detail
    POST   /api/products/                  – admin only
    PUT    /api/products/{slug}/           – admin only
    DELETE /api/products/{slug}/           – admin only
    GET    /api/products/{slug}/reviews/   – list reviews
    POST   /api/products/{slug}/reviews/   – authenticated users
    POST   /api/products/{slug}/images/    – admin only
    """

    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = ProductFilter
    search_fields = ["name", "description", "sku", "category__name"]
    ordering_fields = ["price", "created_at", "name", "stock"]
    ordering = ["-created_at"]
    parser_classes = [MultiPartParser, JSONParser]

    def get_queryset(self):
        qs = Product.objects.select_related("category").prefetch_related(
            "images", "reviews"
        )
        if not (self.request.user.is_authenticated and getattr(self.request.user, "is_admin", False)):
            qs = qs.filter(is_active=True)
        return qs

    def get_serializer_class(self):
        if self.action == "list":
            return ProductListSerializer
        if self.request.method in ("POST", "PUT", "PATCH"):
            return ProductWriteSerializer
        return ProductDetailSerializer

    def list(self, request, *args, **kwargs):
        qs = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(qs)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)
        serializer = self.get_serializer(qs, many=True)
        return Response({**SUCCESS, "results": serializer.data})

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        serializer = ProductDetailSerializer(instance, context={"request": request})
        return Response({**SUCCESS, "product": serializer.data})

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        product = serializer.save()
        logger.info("Product created: %s by %s", product.name, request.user.email)
        return Response(
            {**SUCCESS, "product": ProductDetailSerializer(product, context={"request": request}).data},
            status=status.HTTP_201_CREATED,
        )

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        product = serializer.save()
        return Response({**SUCCESS, "product": ProductDetailSerializer(product, context={"request": request}).data})

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.delete()
        return Response({**SUCCESS, "message": "Product deleted."}, status=status.HTTP_200_OK)

    # ── Extra actions ──────────────────────────────────────

    @action(
        detail=True, methods=["get", "post"],
        url_path="reviews",
        permission_classes=[permissions.IsAuthenticatedOrReadOnly],
    )
    def reviews(self, request, slug=None):
        product = self.get_object()

        if request.method == "GET":
            reviews = product.reviews.filter(is_approved=True)
            serializer = ReviewSerializer(reviews, many=True)
            return Response({**SUCCESS, "reviews": serializer.data})

        # POST
        serializer = ReviewSerializer(
            data=request.data,
            context={"request": request, "product": product},
        )
        serializer.is_valid(raise_exception=True)
        review = serializer.save()
        return Response(
            {**SUCCESS, "review": ReviewSerializer(review).data},
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=True, methods=["post"],
        url_path="images",
        permission_classes=[IsAdminOrReadOnly],
        parser_classes=[MultiPartParser],
    )
    def upload_image(self, request, slug=None):
        product = self.get_object()
        serializer = ProductImageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        image = serializer.save(product=product)
        return Response(
            {**SUCCESS, "image": ProductImageSerializer(image).data},
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["get"], url_path="featured")
    def featured(self, request):
        qs = self.get_queryset().filter(is_featured=True, is_active=True)[:12]
        serializer = ProductListSerializer(qs, many=True, context={"request": request})
        return Response({**SUCCESS, "products": serializer.data})
