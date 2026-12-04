from django.db import transaction
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated

from trips.models import Trip

from .models import Booking
from .serializers import BookingSerializer


class BookingListCreateView(generics.ListCreateAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            Booking.objects.filter(user=self.request.user)
            .select_related("trip")
            .order_by("-booking_date")
        )

    def perform_create(self, serializer):
        with transaction.atomic():
            # lock the trip so two people can't take the last seat together
            trip = Trip.objects.select_for_update().select_related("bus").get(
                pk=serializer.validated_data["trip"].pk
            )

            if trip.bookings.count() >= trip.bus.capacity:
                raise ValidationError({"detail": "This trip is fully booked."})

            serializer.save(user=self.request.user)
