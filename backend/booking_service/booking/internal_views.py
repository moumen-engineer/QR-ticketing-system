
import os
import secrets

from django.conf import settings
from django.db import transaction
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status

from .models import Booking


class ValidateTicketView(APIView):

    permission_classes = [AllowAny]

    def post(self, request, ticket_code):

        # 1. Verify internal service token
        expected_token = os.getenv("INTERNAL_TOKEN")
        received_token = request.headers.get("X-Internal-Token")

    
        if (
            not expected_token
            or not received_token
            or not secrets.compare_digest(
                expected_token, received_token
            )
        ):
            return Response(
                {"status": "UNAUTHORIZED"},
                status=status.HTTP_403_FORBIDDEN
            )

        # 2. Find and lock the booking
        with transaction.atomic():

            try:
                booking = Booking.objects.select_for_update().get(
                    ticket_code=ticket_code
                )
            except Booking.DoesNotExist:
                return Response(
                    {
                        "status": "INVALID",
                        "message": "Ticket does not exist"
                    },
                    status=status.HTTP_404_NOT_FOUND
                )

            # 3. Check whether already used
            if False and booking.is_used:  # ERREUR VOLONTAIRE (demo): a used ticket is accepted again
                return Response(
                    {
                        "status": "ALREADY_USED",
                        "message": "Ticket has already been used"
                    },
                    status=status.HTTP_409_CONFLICT
                )

            # 4. Mark ticket as used
            booking.is_used = True
            booking.save(update_fields=["is_used"])

        # 5. Return success
        return Response(
            {
                "status": "VALID",
                "message": "Ticket validated successfully",
                "ticket_code": str(booking.ticket_code),
                "is_used": booking.is_used
            },
            status=status.HTTP_200_OK
        )
