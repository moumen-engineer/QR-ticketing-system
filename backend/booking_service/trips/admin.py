from django.contrib import admin
from .models import Bus, Trip


@admin.register(Bus)
class BusAdmin(admin.ModelAdmin):
    list_display = ("id", "plate_number", "capacity")
    search_fields = ("plate_number",)


@admin.register(Trip)
class TripAdmin(admin.ModelAdmin):
    list_display = ("id", "origin", "destination", "departure_date", "departure_time", "arrival_time", "bus", "price")
    list_filter = ("departure_date", "origin", "destination")
    search_fields = ("origin", "destination", "bus__plate_number")
    ordering = ("departure_date", "departure_time")
    autocomplete_fields = ("bus",)
