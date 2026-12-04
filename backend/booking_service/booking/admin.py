from django.contrib import admin
from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ("id", "ticket_code", "user", "trip", "is_used", "booking_date")
    list_filter = ("is_used", "booking_date")
    search_fields = ("ticket_code", "user__email")
