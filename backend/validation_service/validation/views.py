
import os
import requests

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import status

from .models import TicketValidation
from .serializers import TicketValidationSerializer


class ValidateTicketView(APIView):

    permission_classes = [AllowAny]

    def post(self, request):

        # 1. Validate incoming ticket code
        serializer = TicketValidationSerializer(data=request.data)

        if not serializer.is_valid():
            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
            )

        ticket_code = serializer.validated_data["ticket_code"]

        # 2. Connect to Booking Service
        booking_url = os.getenv(
            "BOOKING_SERVICE_URL",
            "http://127.0.0.1:8001"
        )

        internal_token = os.getenv("INTERNAL_TOKEN")

        if not internal_token:
            return Response(
                {"message": "Internal token is not configured"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        try:
            response = requests.post(
                f"{booking_url}/api/bookings/validate-ticket/{ticket_code}/",
                headers={
                    "X-Internal-Token": internal_token
                },
                timeout=5
            )

        except requests.RequestException:
            return Response(
                {"message": "Booking Service unavailable"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE
            )

        # 3. Get validation result
        try:
            result = response.json()
        except ValueError:
            result = {}

        ticket_status = result.get("status") if isinstance(result, dict) else None

        if ticket_status not in [
            "VALID",
            "INVALID",
            "ALREADY_USED"
        ]:
            return Response(
                {"message": "Booking Service error", "details": result},
                status=status.HTTP_502_BAD_GATEWAY
            )

        # 4. Save validation history
        validation_record = serializer.save(
            status=ticket_status
        )

        # 5. Return result
        return Response(
            TicketValidationSerializer(validation_record).data,
            status=status.HTTP_200_OK
        )
