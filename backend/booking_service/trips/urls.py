from django.urls import path

from .views import BusListCreateView, TripDetailView, TripListCreateView

urlpatterns = [
    path("", TripListCreateView.as_view(), name="trip-list"),
    path("buses/", BusListCreateView.as_view(), name="bus-list"),
    path("<int:pk>/", TripDetailView.as_view(), name="trip-detail"),
]
