from rest_framework import status
from rest_framework.test import APITestCase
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


class AuthFlowTests(APITestCase):

    def test_register_then_login_returns_jwt(self):
        register = self.client.post("/api/auth/register/", {
            "full_name": "Student",
            "email": "student@example.com",
            "password": "StrongPassword123!",
        }, format="json")
        self.assertEqual(register.status_code, status.HTTP_201_CREATED)
        self.assertNotIn("password", register.data)

        login = self.client.post("/api/auth/login/", {
            "email": "student@example.com",
            "password": "StrongPassword123!",
        }, format="json")
        self.assertEqual(login.status_code, status.HTTP_200_OK)
        self.assertIn("access", login.data)
        self.assertEqual(login.data["user"]["role"], "passenger")

    def test_login_with_wrong_password_fails(self):
        self.client.post("/api/auth/register/", {
            "full_name": "Student",
            "email": "student@example.com",
            "password": "StrongPassword123!",
        }, format="json")
        login = self.client.post("/api/auth/login/", {
            "email": "student@example.com",
            "password": "wrong-password",
        }, format="json")
        self.assertEqual(login.status_code, status.HTTP_401_UNAUTHORIZED)
