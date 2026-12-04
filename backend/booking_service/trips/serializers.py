from rest_framework import serializers

from .models import Bus, Trip


class BusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Bus
        fields = "__all__"


class TripSerializer(serializers.ModelSerializer):
    bus_detail = BusSerializer(source="bus", read_only=True)
    seats_left = serializers.SerializerMethodField()

    class Meta:
        model = Trip
        fields = "__all__"

    def get_seats_left(self, trip):
        return max(trip.bus.capacity - trip.bookings.count(), 0)
