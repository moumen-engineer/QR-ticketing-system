#!/bin/sh
# Apply database migrations before starting the service.
# Set RUN_MIGRATIONS=false to skip (e.g. when a Kubernetes init container already ran them).
set -e

if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
    python manage.py migrate --noinput
fi

exec "$@"
