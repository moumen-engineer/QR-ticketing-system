import os
import uuid
from unittest.mock import MagicMock, patch

import requests
from django.test import SimpleTestCase
from rest_framework import status
from rest_framework.test import APITestCase

from .models import TicketValidation
from .serializers import TicketValidationSerializer

TICKET = "550e8400-e29b-41d4-a716-446655440000"


class TicketValidationSerializerTests(SimpleTestCase):

    def test_valid_uuid_is_accepted(self):
        serializer = TicketValidationSerializer(data={"ticket_code": TICKET})
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_invalid_uuid_is_rejected(self):
        serializer = TicketValidationSerializer(data={"ticket_code": "TEST-123"})
        self.assertFalse(serializer.is_valid())
        self.assertIn("ticket_code", serializer.errors)


def booking_reply(payload, code=200):
    response = MagicMock(status_code=code)
    response.json.return_value = payload
    return response


@patch.dict(os.environ, {"INTERNAL_TOKEN": "test-token", "BOOKING_SERVICE_URL": "http://booking:8000"})
class ValidateTicketApiTests(APITestCase):
    """The validation service delegates to the booking service and stores every attempt."""

    url = "/api/validate/"

    @patch("validation.views.requests.post")
    def test_valid_ticket_is_recorded(self, post):
        post.return_value = booking_reply({"status": "VALID"})

        response = self.client.post(self.url, {"ticket_code": TICKET}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["status"], "VALID")
        post.assert_called_once()
        called_url = post.call_args.args[0]
        self.assertEqual(called_url, f"http://booking:8000/api/bookings/validate-ticket/{TICKET}/")
        self.assertEqual(post.call_args.kwargs["headers"]["X-Internal-Token"], "test-token")
        self.assertEqual(TicketValidation.objects.filter(status="VALID").count(), 1)

    @patch("validation.views.requests.post")
    def test_reused_ticket_is_reported_and_recorded(self, post):
        post.return_value = booking_reply({"status": "ALREADY_USED"}, code=409)

        response = self.client.post(self.url, {"ticket_code": TICKET}, format="json")

        self.assertEqual(response.data["status"], "ALREADY_USED")
        self.assertEqual(TicketValidation.objects.filter(status="ALREADY_USED").count(), 1)

    @patch("validation.views.requests.post", side_effect=requests.ConnectionError)
    def test_booking_service_down_returns_503(self, post):
        response = self.client.post(self.url, {"ticket_code": TICKET}, format="json")
        self.assertEqual(response.status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.assertEqual(TicketValidation.objects.count(), 0)

    @patch("validation.views.requests.post")
    def test_unexpected_booking_reply_returns_502(self, post):
        reply = booking_reply(None, code=500)
        reply.json.side_effect = ValueError("not json")
        post.return_value = reply

        response = self.client.post(self.url, {"ticket_code": TICKET}, format="json")
        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)

    def test_malformed_ticket_code_returns_400(self):
        response = self.client.post(self.url, {"ticket_code": "not-a-uuid"}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class ObservabilityTests(APITestCase):

    def test_health(self):
        response = self.client.get("/health/")
        self.assertEqual(response.status_code, 200)

    def test_metrics_count_validations_by_status(self):
        TicketValidation.objects.create(ticket_code=uuid.uuid4(), status="VALID")
        TicketValidation.objects.create(ticket_code=uuid.uuid4(), status="VALID")
        TicketValidation.objects.create(ticket_code=uuid.uuid4(), status="ALREADY_USED")

        body = self.client.get("/metrics").content.decode()

        self.assertIn('qr_ticket_validations_total{status="VALID"} 2.0', body)
        self.assertIn('qr_ticket_validations_total{status="ALREADY_USED"} 1.0', body)
        self.assertIn('qr_ticket_validations_total{status="INVALID"} 0.0', body)
