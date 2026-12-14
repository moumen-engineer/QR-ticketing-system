"""Health and Prometheus metrics endpoints for the validation service.

Metric values are read from the database on every scrape, so they stay
correct with several gunicorn workers and several pod replicas.
"""
from django.db import connection
from django.db.models import Count
from django.http import HttpResponse, JsonResponse
from prometheus_client import CONTENT_TYPE_LATEST, CollectorRegistry, generate_latest
from prometheus_client.core import GaugeMetricFamily

from validation.models import TicketValidation

KNOWN_STATUSES = ("VALID", "INVALID", "ALREADY_USED")


class TicketValidationCollector:
    def collect(self):
        family = GaugeMetricFamily(
            "qr_ticket_validations_total",
            "Number of ticket validation attempts recorded, by result",
            labels=["status"],
        )
        counts = dict.fromkeys(KNOWN_STATUSES, 0)
        rows = TicketValidation.objects.values("status").annotate(n=Count("id"))
        for row in rows:
            counts[row["status"]] = row["n"]
        for name, value in counts.items():
            family.add_metric([name], value)
        yield family


registry = CollectorRegistry()
registry.register(TicketValidationCollector())


def health(request):
    try:
        connection.ensure_connection()
    except Exception:  # database unreachable
        return JsonResponse({"status": "unhealthy", "database": "down"}, status=503)
    return JsonResponse({"status": "ok", "service": "validation-service"})


def metrics(request):
    return HttpResponse(generate_latest(registry), content_type=CONTENT_TYPE_LATEST)
