from django.test import SimpleTestCase
from .serializers import LoginSerializer


class LoginSerializerTests(SimpleTestCase):

    def test_valid_login_data_is_accepted(self):
        serializer = LoginSerializer(
            data={
                "email": "student@example.com",
                "password": "StrongPassword123!"
            }
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_invalid_email_is_rejected(self):
        serializer = LoginSerializer(
            data={
                "email": "invalid-email",
                "password": "StrongPassword123!"
            }
        )
        self.assertFalse(serializer.is_valid())
        self.assertIn("email", serializer.errors)
