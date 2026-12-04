from rest_framework import serializers
from .models import TicketValidation


class TicketValidationSerializer(serializers.ModelSerializer):

    class Meta:
        model = TicketValidation
        fields = ['id', 'ticket_code', 'status', 'checked_at']
        read_only_fields = ['id', 'status', 'checked_at']