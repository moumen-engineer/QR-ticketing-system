"""Create demo buses, trips and (optionally) an admin account.

Usage:
    python manage.py seed_demo
    DEMO_ADMIN_EMAIL=admin@example.com DEMO_ADMIN_PASSWORD=... python manage.py seed_demo

The command is idempotent: running it again does not duplicate data.
"""
import os
from datetime import date, time, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from trips.models import Bus, Trip

ROUTES = [
    ("Algiers", "Boumerdes", time(7, 30), time(8, 30), Decimal("150.00")),
    ("Boumerdes", "Algiers", time(17, 0), time(18, 0), Decimal("150.00")),
    ("Algiers", "Tizi Ouzou", time(9, 0), time(11, 0), Decimal("300.00")),
    ("Tizi Ouzou", "Bejaia", time(13, 0), time(16, 0), Decimal("450.00")),
]


class Command(BaseCommand):
    help = "Seed demo buses and trips for the next few days."

    def add_arguments(self, parser):
        parser.add_argument("--days", type=int, default=7)

    def handle(self, *args, **options):
        bus_a, _ = Bus.objects.get_or_create(plate_number="DEMO-001", defaults={"capacity": 40})
        bus_b, _ = Bus.objects.get_or_create(plate_number="DEMO-002", defaults={"capacity": 2})

        created = 0
        today = date.today()
        for offset in range(options["days"]):
            day = today + timedelta(days=offset)
            for index, (origin, destination, dep, arr, price) in enumerate(ROUTES):
                _, was_created = Trip.objects.get_or_create(
                    origin=origin,
                    destination=destination,
                    departure_date=day,
                    departure_time=dep,
                    defaults={
                        "bus": bus_b if index == len(ROUTES) - 1 else bus_a,
                        "arrival_time": arr,
                        "price": price,
                    },
                )
                created += was_created

        email = os.environ.get("DEMO_ADMIN_EMAIL")
        password = os.environ.get("DEMO_ADMIN_PASSWORD")
        if email and password:
            User = get_user_model()
            if not User.objects.filter(email=email).exists():
                User.objects.create_superuser(email=email, password=password, full_name="Demo Admin")
                self.stdout.write(f"Created admin {email}")

        self.stdout.write(self.style.SUCCESS(f"Seed done: {created} new trips."))
