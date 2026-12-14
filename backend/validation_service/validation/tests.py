from django.test import SimpleTestCase
from .serializers import TicketValidationSerializer


class TicketValidationSerializerTests(SimpleTestCase):

    def test_valid_uuid_is_accepted(self):
        serializer = TicketValidationSerializer(
            data={
                "ticket_code": "550e8400-e29b-41d4-a716-446655440000"
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_invalid_uuid_is_rejected(self):
        serializer = TicketValidationSerializer(
            data={
                "ticket_code": "TEST-123"
            }
        )
        self.assertFalse(serializer.is_valid())
        self.assertIn("ticket_code", serializer.errors)
