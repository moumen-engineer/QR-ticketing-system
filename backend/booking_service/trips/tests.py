from datetime import date, time

from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Bus, Trip


class TripApiTests(APITestCase):
    def setUp(self):
        self.bus = Bus.objects.create(plate_number="BUS-1", capacity=2)
        self.trip = Trip.objects.create(
            bus=self.bus, origin="Algiers", destination="Oran",
            departure_date=date(2030, 1, 1), departure_time=time(8, 0),
            arrival_time=time(13, 0), price="900.00",
        )

    def test_anyone_can_list_and_filter_trips(self):
        response = self.client.get("/api/trips/", {"origin": "alg"})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["seats_left"], 2)

        response = self.client.get("/api/trips/", {"destination": "Bejaia"})
        self.assertEqual(len(response.data), 0)

    def test_only_admin_can_create_trips(self):
        payload = {
            "bus": self.bus.id, "origin": "Oran", "destination": "Algiers",
            "departure_date": "2030-01-02", "departure_time": "08:00",
            "arrival_time": "13:00", "price": "900.00",
        }
        passenger = get_user_model().objects.create_user(
            email="p@example.com", password="StrongPassword123!", full_name="P"
        )
        self.client.force_authenticate(passenger)
        self.assertEqual(self.client.post("/api/trips/", payload).status_code, status.HTTP_403_FORBIDDEN)

        admin = get_user_model().objects.create_superuser(
            email="admin@example.com", password="StrongPassword123!", full_name="Admin"
        )
        self.client.force_authenticate(admin)
        self.assertEqual(self.client.post("/api/trips/", payload).status_code, status.HTTP_201_CREATED)

    def test_seed_demo_is_idempotent(self):
        from django.core.management import call_command
        call_command("seed_demo", days=2, verbosity=0)
        count = Trip.objects.count()
        call_command("seed_demo", days=2, verbosity=0)
        self.assertEqual(Trip.objects.count(), count)
