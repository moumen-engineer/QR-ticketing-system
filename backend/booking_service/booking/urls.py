
from django.urls import path

from .views import BookingListCreateView
from .internal_views import ValidateTicketView

urlpatterns = [
    path(
        "",
        BookingListCreateView.as_view(),
        name="booking-list-create"
    ),

    path(
        "validate-ticket/<uuid:ticket_code>/",
        ValidateTicketView.as_view(),
        name="validate-ticket"
    ),
]
