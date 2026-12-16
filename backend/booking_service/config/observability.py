"""Health and Prometheus metrics endpoints for the booking service.

Metric values are read from the database on every scrape, so they stay
correct with several gunicorn workers and several pod replicas.
"""
from django.db import connection
from django.http import HttpResponse, JsonResponse
from prometheus_client import CONTENT_TYPE_LATEST, CollectorRegistry, generate_latest
from prometheus_client.core import GaugeMetricFamily

from booking.models import Booking


class BookingCollector:
    def collect(self):
        family = GaugeMetricFamily(
            "qr_tickets_total",
            "Number of tickets booked, by usage state",
            labels=["state"],
        )
        used = Booking.objects.filter(is_used=True).count()
        total = Booking.objects.count()
        family.add_metric(["used"], used)
        family.add_metric(["unused"], total - used)
        yield family


registry = CollectorRegistry()
registry.register(BookingCollector())


def health(request):
    try:
        connection.ensure_connection()
    except Exception:  # database unreachable
        return JsonResponse({"status": "unhealthy", "database": "down"}, status=503)
    return JsonResponse({"status": "ok", "service": "booking-service"})


def metrics(request):
    return HttpResponse(generate_latest(registry), content_type=CONTENT_TYPE_LATEST)
