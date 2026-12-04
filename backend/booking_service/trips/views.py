from rest_framework import generics
from rest_framework.permissions import AllowAny, IsAdminUser, SAFE_METHODS

from .models import Bus, Trip
from .serializers import BusSerializer, TripSerializer


class ReadAnyWriteAdmin(IsAdminUser):
    # everyone can read, only admins can create
    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return True
        return super().has_permission(request, view)


class BusListCreateView(generics.ListCreateAPIView):
    queryset = Bus.objects.all()
    serializer_class = BusSerializer
    permission_classes = [IsAdminUser]


class TripListCreateView(generics.ListCreateAPIView):
    serializer_class = TripSerializer
    permission_classes = [ReadAnyWriteAdmin]

    def get_queryset(self):
        trips = Trip.objects.select_related("bus").order_by("departure_date", "departure_time")
        origin = self.request.query_params.get("origin")
        destination = self.request.query_params.get("destination")
        date = self.request.query_params.get("date")

        if origin:
            trips = trips.filter(origin__icontains=origin)
        if destination:
            trips = trips.filter(destination__icontains=destination)
        if date:
            trips = trips.filter(departure_date=date)
        return trips


class TripDetailView(generics.RetrieveAPIView):
    queryset = Trip.objects.select_related("bus")
    serializer_class = TripSerializer
    permission_classes = [AllowAny]
