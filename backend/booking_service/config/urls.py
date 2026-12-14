from django.contrib import admin
from django.urls import include, path

from .observability import health, metrics

urlpatterns = [
    path("admin/", admin.site.urls),
    path("health/", health, name="health"),
    path("metrics", metrics, name="metrics"),
    path("api/auth/", include("accounts.urls")),
    path("api/trips/", include("trips.urls")),
    path("api/bookings/", include("booking.urls")),
]
