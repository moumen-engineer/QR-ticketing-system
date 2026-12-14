import os
import uuid
from datetime import date, time
from decimal import Decimal
from unittest.mock import patch

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from trips.models import Bus, Trip

from .models import Booking

INTERNAL_TOKEN = "test-internal-token"


def make_trip(capacity=40):
    bus = Bus.objects.create(plate_number=f"BUS-{uuid.uuid4().hex[:6]}", capacity=capacity)
    return Trip.objects.create(
        bus=bus,
        origin="Algiers",
        destination="Boumerdes",
        departure_date=date(2030, 1, 1),
        departure_time=time(8, 0),
        arrival_time=time(9, 0),
        price=Decimal("150.00"),
    )


class BookingApiTests(APITestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            email="passenger@example.com", password="StrongPassword123!", full_name="Passenger"
        )
        self.trip = make_trip()

    def test_booking_requires_authentication(self):
        response = self.client.post("/api/bookings/", {"trip": self.trip.id}, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_booking_creates_ticket_with_unique_qr_code(self):
        self.client.force_authenticate(self.user)
        first = self.client.post("/api/bookings/", {"trip": self.trip.id}, format="json")
        second = self.client.post("/api/bookings/", {"trip": self.trip.id}, format="json")

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertTrue(first.data["qr_code"].startswith("data:image/png;base64,"))
        self.assertNotEqual(first.data["ticket_code"], second.data["ticket_code"])
        self.assertFalse(first.data["is_used"])

    def test_user_only_sees_own_bookings(self):
        other = get_user_model().objects.create_user(
            email="other@example.com", password="StrongPassword123!", full_name="Other"
        )
        Booking.objects.create(user=other, trip=self.trip)
        Booking.objects.create(user=self.user, trip=self.trip)

        self.client.force_authenticate(self.user)
        response = self.client.get("/api/bookings/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)

    def test_full_trip_cannot_be_booked(self):
        small_trip = make_trip(capacity=1)
        Booking.objects.create(user=self.user, trip=small_trip)

        self.client.force_authenticate(self.user)
        response = self.client.post("/api/bookings/", {"trip": small_trip.id}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class InternalTicketValidationTests(APITestCase):
    """The endpoint the validation service calls to consume a ticket."""

    def setUp(self):
        env = patch.dict(os.environ, {"INTERNAL_TOKEN": INTERNAL_TOKEN})
        env.start()
        self.addCleanup(env.stop)

        user = get_user_model().objects.create_user(
            email="passenger@example.com", password="StrongPassword123!", full_name="Passenger"
        )
        self.booking = Booking.objects.create(user=user, trip=make_trip())
        self.url = f"/api/bookings/validate-ticket/{self.booking.ticket_code}/"

    def post(self, url=None, token=INTERNAL_TOKEN):
        headers = {"HTTP_X_INTERNAL_TOKEN": token} if token else {}
        return self.client.post(url or self.url, **headers)

    def test_rejects_missing_or_wrong_token(self):
        self.assertEqual(self.post(token=None).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.post(token="wrong").status_code, status.HTTP_403_FORBIDDEN)
        self.booking.refresh_from_db()
        self.assertFalse(self.booking.is_used)

    def test_ticket_is_valid_once_then_already_used(self):
        first = self.post()
        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(first.data["status"], "VALID")

        second = self.post()
        self.assertEqual(second.status_code, status.HTTP_409_CONFLICT)
        self.assertEqual(second.data["status"], "ALREADY_USED")

        self.booking.refresh_from_db()
        self.assertTrue(self.booking.is_used)

    def test_unknown_ticket_is_invalid(self):
        response = self.post(url=f"/api/bookings/validate-ticket/{uuid.uuid4()}/")
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertEqual(response.data["status"], "INVALID")


class ObservabilityTests(APITestCase):
    def test_health(self):
        response = self.client.get("/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")

    def test_metrics_expose_ticket_counts(self):
        user = get_user_model().objects.create_user(
            email="p@example.com", password="StrongPassword123!", full_name="P"
        )
        Booking.objects.create(user=user, trip=make_trip(), is_used=True)
        response = self.client.get("/metrics")
        self.assertEqual(response.status_code, 200)
        self.assertIn('qr_tickets_total{state="used"} 1.0', response.content.decode())
