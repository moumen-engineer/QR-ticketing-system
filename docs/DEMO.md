# Demonstration script (final defense)

Commands assume the repository root and the `transit` namespace. Replace `<user>` with the Docker Hub account.

## 1. Application with Docker Compose

```bash
cp infrastructure/docker/.env.example infrastructure/docker/.env   # fill in values
docker compose -f infrastructure/docker/docker-compose.yml up -d --build
docker compose -f infrastructure/docker/docker-compose.yml ps        # all services "healthy"
docker compose -f infrastructure/docker/docker-compose.yml exec booking-service python manage.py seed_demo
```

Open http://localhost:8080: register, book a trip, open the ticket (QR code), then go to *Scanner* and
validate it twice → `VALID`, then `ALREADY_USED`.

The same flow with `curl` (shows the communication between the services):

```bash
API=http://localhost:8080/api
curl -s -X POST $API/auth/register/ -H 'Content-Type: application/json' \
  -d '{"full_name":"Demo","email":"demo@example.com","password":"DemoPassword123!"}'
TOKEN=$(curl -s -X POST $API/auth/login/ -H 'Content-Type: application/json' \
  -d '{"email":"demo@example.com","password":"DemoPassword123!"}' | python3 -c 'import json,sys;print(json.load(sys.stdin)["access"])')
CODE=$(curl -s -X POST $API/bookings/ -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"trip":1}' | python3 -c 'import json,sys;print(json.load(sys.stdin)["ticket_code"])')
curl -s -X POST $API/validate/ -H 'Content-Type: application/json' -d "{\"ticket_code\":\"$CODE\"}"   # VALID
curl -s -X POST $API/validate/ -H 'Content-Type: application/json' -d "{\"ticket_code\":\"$CODE\"}"   # ALREADY_USED
docker compose -f infrastructure/docker/docker-compose.yml logs validation-service booking-service | tail
```

## 2. Successful pipeline

Merge a pull request into `main` (or push to `main`). The GitHub webhook starts the Jenkins job:
Checkout → Build → Test → Build Docker Images → Tag Images → Push Images → Deploy.
Show the new tag `<build>-<commit>` on Docker Hub and in the cluster:

```bash
kubectl -n transit get deploy -o wide        # IMAGES column shows the new tag
```

## 3. Failing test blocks deployment

```bash
git checkout -b demo/failing-test
# break a rule on purpose, e.g. in backend/booking_service/booking/internal_views.py
# return "VALID" even when booking.is_used is True
git commit -am "demo: intentionally break single-use tickets"
git push origin demo/failing-test   # open a PR and merge it into main for the demo
```

Jenkins: the *Test* stage is red (`test_ticket_is_valid_once_then_already_used` fails), the next
stages are skipped, the console shows *"Pipeline failed - images were not pushed and nothing was
deployed"*, and `kubectl -n transit get deploy -o wide` still shows the previous tag.
Revert the commit (`git revert`) to bring the pipeline back to green.

## 4. Application update through Jenkins

Make a visible change (for example the title in `frontend/src/pages/Home.jsx` or a new field in an
API response), merge it into `main`, wait for the pipeline, then:

```bash
kubectl -n transit rollout history deploy/frontend
kubectl -n transit get pods -w                # old pods replaced by new ones (rolling update)
```

Refresh the application: the change is live.

## 5. Kubernetes operations

```bash
kubectl -n transit get pods,svc,pvc,configmap,secret

# Scaling a stateless service to two replicas
kubectl -n transit scale deploy/validation-service --replicas=2
kubectl -n transit get pods -l app=validation-service

# Recovery: delete a pod, the Deployment recreates it
kubectl -n transit delete pod -l app=booking-service
kubectl -n transit get pods -w

# Persistence: restart the database, the bookings are still there (PVC)
kubectl -n transit rollout restart deploy/booking-db
kubectl -n transit exec deploy/booking-db -- sh -c 'psql -U "$POSTGRES_USER" -d booking_db -c "select count(*) from booking_booking;"'

# Logs and status
kubectl -n transit logs deploy/validation-service --tail=20
kubectl -n transit describe deploy/booking-service
```

## 6. Monitoring (optional extension)

```bash
MONITORING=true REGISTRY=<user> TAG=<tag> ./infrastructure/k8s/deploy.sh
minikube service grafana -n transit       # dashboard "QR Ticketing"
minikube service prometheus -n transit    # Status → Targets, Alerts
```

Validate a few tickets and watch `qr_ticket_validations_total` grow. Scale `booking-service` to 0 for
one minute to fire the `ServiceDown` alert, then scale it back to 1.
