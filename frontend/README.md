# Wayfare frontend

The React/Vite app provides trip search, account sign-in and registration, bookings, QR tickets, and ticket validation.

## Run locally

From `frontend`, install dependencies and start Vite:

```sh
npm ci
npm run dev
```

The Vite development server proxies booking and account requests to `http://localhost:8001` and ticket validation requests to `http://localhost:8002`. Override those addresses with `BOOKING_API_URL` and `VALIDATION_API_URL` if the backend services use different ports. The API prefix can be changed with `VITE_API_URL`.

## Run the full stack

From the repository root, start the services with Docker Compose:

```sh
docker compose --env-file infrastructure/docker/.env -f infrastructure/docker/docker-compose.yml up --build
```

Open [http://localhost:8080](http://localhost:8080). The frontend's Nginx server serves the production build and proxies `/api/validate/` to the validation service and other `/api/` requests to the booking service.
