#!/bin/sh
# Run the automated test suite of one backend service.
# Used by the Jenkins "Test" stage and runnable locally:
#   ./ci/run-tests.sh booking_service
#   ./ci/run-tests.sh validation_service
# Tests run against SQLite, so no database container is needed.
set -eu

SERVICE="${1:?usage: run-tests.sh <booking_service|validation_service>}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

docker run --rm \
    -v "$ROOT/backend/$SERVICE:/app" \
    -w /app \
    -e DB_ENGINE=sqlite \
    -e DJANGO_SECRET_KEY=ci-only-insecure-key-not-used-in-any-real-environment \
    -e PYTHONDONTWRITEBYTECODE=1 \
    python:3.12-slim \
    sh -c "pip install --no-cache-dir --retries 10 --timeout 120 -q -r requirements.txt \
           && python manage.py makemigrations --check --dry-run \
           && python manage.py test --noinput -v 2"
