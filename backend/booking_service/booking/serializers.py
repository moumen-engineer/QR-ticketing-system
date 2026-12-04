import base64
from io import BytesIO

import qrcode
from rest_framework import serializers

from .models import Booking


class BookingSerializer(serializers.ModelSerializer):
    origin = serializers.CharField(source="trip.origin", read_only=True)
    destination = serializers.CharField(source="trip.destination", read_only=True)
    departure_date = serializers.DateField(source="trip.departure_date", read_only=True)
    departure_time = serializers.TimeField(source="trip.departure_time", read_only=True)
    arrival_time = serializers.TimeField(source="trip.arrival_time", read_only=True)
    price = serializers.DecimalField(
        source="trip.price", max_digits=8, decimal_places=2, read_only=True
    )
    qr_code = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id", "ticket_code", "trip", "origin", "destination",
            "departure_date", "departure_time", "arrival_time",
            "price", "is_used", "booking_date", "qr_code",
        ]
        read_only_fields = ["id", "ticket_code", "is_used", "booking_date"]

    def get_qr_code(self, obj):
        # make the QR image from the ticket code and send it as base64
        image = qrcode.make(str(obj.ticket_code))
        buffer = BytesIO()
        image.save(buffer, format="PNG")
        encoded = base64.b64encode(buffer.getvalue()).decode()
        return "data:image/png;base64," + encoded
