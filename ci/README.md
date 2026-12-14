# CI/CD

- `../Jenkinsfile`: the pipeline (Checkout, Build, Test, Build Docker Images, Tag Images, Push Images, Deploy).
- `run-tests.sh <booking_service|validation_service>`: runs a service's Django test suite in a
  `python:3.12-slim` container against SQLite. Used by the Jenkins *Test* stage and runnable locally.

See the *CI/CD with Jenkins* section of the main README for the stages, image tagging, credentials
and Jenkins setup, and `docs/DEMO.md` for the pipeline demonstrations (success, failing test, update).
