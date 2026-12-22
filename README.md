# Smart Transit & QR Ticketing System

DevOps & Cloud Computing final project (Project 2: Smart Transit and QR Ticketing System).

A simplified public-transport ticketing system: passengers book a trip, receive a ticket with a
unique QR code, and a controller validates the ticket through an API. A ticket can only be used once.
The project's focus is the DevOps workflow:

```
Code → GitHub → Jenkins → Automated tests → Docker images → Docker Hub → Kubernetes → Monitoring
```

## Team

| Student | Role | Main contributions |
|---|---|---|
| Abdel Moumen Guezlane (`moumen-o`) | Student 1: Application/API & service developer | Booking API, validation service, service-to-service communication |
| Hammoudi Abdelmoumen (`moumen-engineer`) | Student 2: Database & storage engineer | PostgreSQL databases, persistent storage, data model |
| Belaid Houssem Eddine (`houssem0p`) | Student 3: Containerization engineer | Dockerfiles, Docker Compose, container networking, React frontend |
| Chaouche Chams El Houda (`chaouchechamselhouda`) | Student 4: CI/CD engineer | Jenkins pipeline, automated tests, image tagging, Docker Hub |
| Mohand Karour (`Mohandkarour`) | Student 5: Kubernetes & monitoring engineer | Kubernetes manifests, deployment, scaling, recovery, monitoring |

> Roles are primary responsibilities, not exclusive ownership. Every member can explain the complete workflow.

## Features

- Passenger registration and login (JWT).
- Trip search (origin, destination, date) with remaining seats.
- Booking a trip (simulated payment); a full bus cannot be overbooked.
- A **unique QR code** per ticket (UUID encoded as a PNG QR image).
- Ticket validation through the validation API: `VALID`, then `ALREADY_USED` on any reuse, `INVALID` for unknown codes.
- Every booking and every validation attempt is stored in PostgreSQL.
- Health endpoint (`/health/`) and Prometheus metrics (`/metrics`) on both services, including **the number of ticket validations by result**.

## Technologies

| Component | Technology |
|---|---|
| Booking service (accounts, trips, bookings, QR generation) | Python 3.12, Django, Django REST Framework, `qrcode` |
| Validation service | Python 3.12, Django REST Framework, `requests` |
| Databases | PostgreSQL 16 (one database per service) |
| Frontend | React + Vite, served by nginx (also a reverse proxy to the APIs) |
| Containers | Docker, Docker Compose |
| CI/CD | Jenkins (declarative `Jenkinsfile`, Windows agent) |
| Registry | Docker Hub (`hou0p`) |
| Orchestration | Kubernetes (Minikube or k3s) |
| Monitoring | Prometheus + Grafana (optional extension), container logs, `kubectl` |

## Architecture

```mermaid
flowchart LR
    user([Passenger / Controller<br/>browser]) -->|HTTP :8080 / NodePort 30080| fe

    subgraph cluster[Docker Compose network &nbsp;/&nbsp; Kubernetes namespace 'transit']
        fe[frontend<br/>nginx + React]
        bs[booking-service<br/>Django REST :8000]
        vs[validation-service<br/>Django REST :8000]
        bdb[(booking-db<br/>PostgreSQL + volume/PVC)]
        vdb[(validation-db<br/>PostgreSQL + volume/PVC)]
        prom[Prometheus]:::opt
        graf[Grafana]:::opt

        fe -->|/api/auth, /api/trips, /api/bookings| bs
        fe -->|/api/validate/| vs
        vs -->|POST /api/bookings/validate-ticket/&lt;code&gt;/<br/>X-Internal-Token| bs
        bs --> bdb
        vs --> vdb
        prom -.->|scrape /metrics| bs
        prom -.->|scrape /metrics| vs
        graf -.-> prom
    end

    classDef opt stroke-dasharray: 5 5
```

**Validation flow:** the controller scans or enters a ticket code → `validation-service` checks the format,
then calls `booking-service` over the internal network with a shared secret (`INTERNAL_TOKEN`). The booking service
locks the ticket row (`SELECT … FOR UPDATE`), marks it as used and answers `VALID`, `ALREADY_USED` or `INVALID`.
The validation service stores the attempt in its own database and returns the result.

```mermaid
flowchart LR
    dev([Developer]) -->|git push / merge to main| gh[GitHub]
    gh -->|webhook| j[Jenkins]
    j --> t[Build + Tests]
    t -->|tests OK| b[docker build<br/>tag BUILD-COMMIT]
    b --> r[(Docker Hub)]
    r --> k[kubectl apply<br/>rolling update]
    t -->|test fails| x[Pipeline stops<br/>no push, no deploy]
```

### Repository layout

```
backend/booking_service/      Booking API (accounts, trips, bookings, QR) + Dockerfile
backend/validation_service/   Validation API + Dockerfile
frontend/                     React app + nginx Dockerfile
infrastructure/docker/        docker-compose.yml, .env.example
infrastructure/k8s/           Kubernetes manifests + deploy.sh
infrastructure/monitoring/    Prometheus config, alert rules, Grafana dashboard (shared by Compose and K8s)
ci/                           Local test runner (same commands as the Jenkins Test stage)
docs/DEMO.md                  Step-by-step demonstration script for the defense
docs/screenshots/             Screenshots of the demonstration
Jenkinsfile                   CI/CD pipeline
```

## API

| Method | Path | Service | Auth | Description |
|---|---|---|---|---|
| POST | `/api/auth/register/` | booking | – | Create a passenger account |
| POST | `/api/auth/login/` | booking | – | Get a JWT access token |
| GET | `/api/trips/?origin=&destination=&date=` | booking | – | Search trips |
| GET | `/api/trips/<id>/` | booking | – | Trip details |
| POST | `/api/trips/` | booking | admin | Create a trip |
| GET / POST | `/api/bookings/` | booking | JWT | List my tickets / book a trip (returns the QR code) |
| POST | `/api/bookings/validate-ticket/<code>/` | booking | internal token | Internal: consume a ticket |
| POST | `/api/validate/` | validation | – | Validate a ticket `{"ticket_code": "<uuid>"}` |
| GET | `/health/`, `/metrics` | both | – | Health check, Prometheus metrics |

## Git workflow

- `main` is the stable branch: every push or merge into `main` triggers the Jenkins pipeline and a deployment.
- Work is done on short-lived branches named after their purpose (`feature/backend`, `feat/docker-infrastructure`,
  `feature/kubernetes`, `feat/frontend`, `fix/project-requirements`…) and merged into `main` through **pull requests**
  (more than 10 pull requests merged, see the [Pull requests](https://github.com/moumen-engineer/QR-ticketing-system/pulls?q=is%3Apr) tab).
- Commit messages follow the *Conventional Commits* style (`feat:`, `fix:`, `build:`, `ci:`, `test:`, `docs:`).
- No secret is versioned in the current code: only `.env.example` and `secret.example.yaml` templates are kept.
  Early `.env` files were removed from the repository.

## Run locally with Docker Compose

Requirements: Docker with the Compose plugin.

```bash
cp infrastructure/docker/.env.example infrastructure/docker/.env
# edit infrastructure/docker/.env and set real values (never commit this file)

docker compose -f infrastructure/docker/docker-compose.yml up -d --build
docker compose -f infrastructure/docker/docker-compose.yml ps

# demo data: buses, trips for the next 7 days (+ admin if DEMO_ADMIN_* is set)
docker compose -f infrastructure/docker/docker-compose.yml exec booking-service python manage.py seed_demo
```

| URL | |
|---|---|
| http://localhost:8080 | Web application (change with `FRONTEND_PORT` if 8080 is used by Jenkins) |
| http://localhost:8001/api/trips/ | Booking service |
| http://localhost:8002/api/validate/ | Validation service |

What the Compose file provides:

- one service per container, all on the `backend` bridge network, reached **by service name** (`booking-service`, `booking-db`…);
- official `postgres:16-alpine` images with named volumes (`booking_data`, `validation_data`);
- configuration only through environment variables from `.env` (no credential in the source code);
- health checks: services start only when their database is ready; migrations run automatically at start-up.

Optional monitoring: `docker compose -f infrastructure/docker/docker-compose.yml --profile monitoring up -d`
→ Prometheus on http://localhost:9090, Grafana on http://localhost:3000 (dashboard *QR Ticketing*).

Logs: `docker compose -f infrastructure/docker/docker-compose.yml logs -f validation-service`

Stop: `docker compose -f infrastructure/docker/docker-compose.yml down` (add `-v` to delete the data).

## Tests

The Jenkins *Test* stage runs its `docker run` commands directly from the `Jenkinsfile` (Windows `bat` steps).
`ci/run-tests.sh` runs exactly the same commands locally (Linux/macOS, or Git Bash on Windows):

```bash
./ci/run-tests.sh booking_service      # 16 tests: auth, trips, booking, QR, single-use validation, metrics
./ci/run-tests.sh validation_service   # 9 tests: validation flow with mocked booking service, errors, metrics

# frontend linter, as in the "Frontend lint" stage
docker build --target build -t qr-frontend-ci frontend && docker run --rm qr-frontend-ci npm run lint
```

The tests run in a `python:3.12-slim` container against SQLite (`DB_ENGINE=sqlite`), so no database is needed.
They also fail if a model change has no migration (`makemigrations --check`).

## CI/CD with Jenkins

The [`Jenkinsfile`](Jenkinsfile) defines a declarative pipeline, triggered automatically by a GitHub
webhook on every push (with SCM polling every 5 minutes as a fallback):

| # | Stage | What it does |
|---|---|---|
| 1 | Checkout | Clones the repository and computes the image tag `<BUILD_NUMBER>-<short commit>` |
| 2 | Build | Python syntax check of both services (`compileall`), build stage of the frontend image (`npm ci && npm run build`) |
| 3 | Test | Runs both Django test suites (+ `makemigrations --check`) and the frontend linter in parallel, each in a disposable container |
| 4 | Build Docker Images | Builds the 3 custom images |
| 5 | Tag Images | Tags them `hou0p/<image>:<BUILD>-<commit>` and `:latest` |
| 6 | Push Images | *(main only)* Logs in with Jenkins credentials and pushes to Docker Hub |
| 7 | Deploy | *(main only)* `infrastructure/k8s/deploy.ps1` applies the manifests with the new tag (`kubectl apply`) and waits for the rolling update |

If any test fails, the pipeline stops: nothing is pushed and the cluster keeps running the previous version.
Branches other than `main` (pull requests) run stages 1–5 only.

**Images (Docker Hub, account `hou0p`):**

| Image | Registry link |
|---|---|
| `hou0p/qr-ticketing-booking-service` | https://hub.docker.com/r/hou0p/qr-ticketing-booking-service/tags |
| `hou0p/qr-ticketing-validation-service` | https://hub.docker.com/r/hou0p/qr-ticketing-validation-service/tags |
| `hou0p/qr-ticketing-frontend` | https://hub.docker.com/r/hou0p/qr-ticketing-frontend/tags |

Each image is identified by the build number and Git commit, for example `42-1a2b3c4`, so a running pod can be traced back to its commit.

### Jenkins setup

1. Plugins: *Pipeline*, *Git*, *GitHub*, *Credentials Binding*, *Timestamper*.
2. The pipeline runs on a **Windows agent** (`bat` steps): it needs `git`, Docker Desktop, `kubectl` and PowerShell.
   Builds and tests run inside containers, so Python and Node.js are not needed on the agent.
   (`infrastructure/k8s/deploy.sh` is the equivalent of `deploy.ps1` for Linux/macOS, used for manual deployments.)
3. Credentials (*Manage Jenkins → Credentials*), with exactly these IDs (used in the `Jenkinsfile`):
   - `dockerhub-credentials`: *Username with password*: user `hou0p` and a Docker Hub access token.
     The user name is also the image prefix (`hou0p/<image>`) and the registry used by `deploy.ps1`;
   - `kubeconfig`: *Secret file*: a self-contained kubeconfig of the Minikube/k3s cluster, with the certificates embedded:
     `kubectl config view --raw --minify --flatten > kubeconfig-jenkins.yaml`.
     Its `server:` address must be reachable from the Jenkins agent.
4. Create a *Pipeline* job: *Pipeline script from SCM*, Git URL of this repository, branch `*/main`, script path `Jenkinsfile`.
   Check *GitHub hook trigger for GITScm polling*. (With a *Multibranch Pipeline*, `BRANCH_NAME` is used instead and
   only the `main` branch pushes and deploys.)
5. Before the first build, create the Kubernetes Secret `transit-secret` once (see below): `deploy.ps1` stops if it is missing.
6. In GitHub: *Settings → Webhooks → Add webhook* with `http://<jenkins-host>:8080/github-webhook/`, content type `application/json`.
   If Jenkins is not reachable from the Internet (local machine), the `pollSCM` trigger checks GitHub every 5 minutes instead.

## Kubernetes deployment

All resources live in the `transit` namespace ([`infrastructure/k8s/`](infrastructure/k8s)):

| File | Resources |
|---|---|
| `namespace.yaml` | Namespace `transit` |
| `configmap.yaml` | ConfigMap `transit-config` (non-sensitive configuration) |
| `secret.example.yaml` | Template of Secret `transit-secret` (the real Secret is created once per cluster, never committed) |
| `booking-db.yaml`, `validation-db.yaml` | PostgreSQL Deployment + Service + PersistentVolumeClaim (1 Gi each) |
| `booking-service.yaml`, `validation-service.yaml` | Deployment (health probes, resource limits) + NodePort Service (30081, 30082) |
| `frontend.yaml` | Deployment + NodePort Service (30080) |
| `monitoring/` | Optional Prometheus (30090) and Grafana (30030) |
| `deploy.sh` / `deploy.ps1` | Apply everything with a given registry and tag, then wait for the rollouts (`deploy.ps1` is used by Jenkins) |

### First deployment (by hand)

```bash
minikube start            # or k3s / k3d

kubectl apply -f infrastructure/k8s/namespace.yaml
kubectl -n transit create secret generic transit-secret \
  --from-literal=DJANGO_SECRET_KEY="$(openssl rand -hex 32)" \
  --from-literal=INTERNAL_TOKEN="$(openssl rand -hex 32)" \
  --from-literal=BOOKING_DB_USER=booking_user \
  --from-literal=BOOKING_DB_PASSWORD="$(openssl rand -hex 16)" \
  --from-literal=VALIDATION_DB_USER=validation_user \
  --from-literal=VALIDATION_DB_PASSWORD="$(openssl rand -hex 16)" \
  --from-literal=GRAFANA_ADMIN_PASSWORD="$(openssl rand -hex 12)"

# Linux/macOS
REGISTRY=hou0p TAG=<tag-pushed-by-jenkins> ./infrastructure/k8s/deploy.sh
# with monitoring (Prometheus + Grafana; only deploy.sh installs them):
MONITORING=true REGISTRY=hou0p TAG=<tag> ./infrastructure/k8s/deploy.sh
```

On Windows, the same script as the Jenkins *Deploy* stage (same variables as in the pipeline):

```powershell
$env:DOCKERHUB_USER = "hou0p"; $env:IMAGE_TAG = "<tag-pushed-by-jenkins>"
powershell -NoProfile -ExecutionPolicy Bypass -File infrastructure/k8s/deploy.ps1
```

```bash
kubectl -n transit exec deploy/booking-service -- python manage.py seed_demo
```

Open the application: `minikube service frontend -n transit` (or `http://<node-ip>:30080`).

After that, every merge into `main` redeploys automatically through Jenkins: `deploy.ps1` updates the three application
Deployments with the new tag `<BUILD>-<commit>`. The databases, the Secret and the optional monitoring are kept as they are.

### Operations

```bash
kubectl -n transit get pods,svc,pvc                           # status
kubectl -n transit logs -f deploy/validation-service          # logs
kubectl -n transit scale deploy/validation-service --replicas=2   # scaling (stateless service)
kubectl -n transit delete pod -l app=booking-service          # recovery: the Deployment recreates the pod
kubectl -n transit rollout history deploy/booking-service     # versions deployed by Jenkins
kubectl -n transit rollout undo deploy/booking-service        # rollback
```

See [`docs/DEMO.md`](docs/DEMO.md) for the full demonstration script (successful pipeline, failing test
that blocks deployment, application update, scaling, pod recovery, monitoring).

## Monitoring

- **Required:** container logs (`docker compose logs`, `kubectl logs`) and Kubernetes status (`kubectl get/describe`), plus `/health/` used by the Docker health checks and the Kubernetes readiness/liveness probes.
- **Optional extension:** Prometheus scrapes `/metrics` on both services:
  - `qr_ticket_validations_total{status="VALID|ALREADY_USED|INVALID"}`: number of ticket validations;
  - `qr_tickets_total{state="used|unused"}`: tickets booked;
  - `up`: service availability.

  Grafana is provisioned automatically with the *QR Ticketing* dashboard. Alert rules
  ([`alert-rules.yml`](infrastructure/monitoring/alert-rules.yml)): `ServiceDown` (a service has not answered for 1 minute)
  and `HighTicketReuseAttempts` (more than 5 already-used tickets presented in 10 minutes).

## Security

- No password, token or key in Git: `infrastructure/docker/.env` and `infrastructure/k8s/secret.yaml` are ignored. Only templates (`.env.example`, `secret.example.yaml`) are committed. `frontend/.env` is versioned on purpose: it only contains the public `VITE_API_URL=/api`.
- Kubernetes Secrets for credentials, Jenkins credentials for Docker Hub and the kubeconfig.
- Service-to-service calls are authenticated with a shared internal token (constant-time comparison).
- Application containers run as a non-root user.

## Screenshots

![Jenkins pipeline](docs/screenshots/jenkins-pipeline-success.jpg)
Successful Jenkins pipeline (build #4, Windows agent): Checkout → Build → Test (booking, validation, frontend lint in parallel) → Build Docker Images → Tag Images → Push Images → Deploy, images tagged `4-71fda47`.

![Jenkins failing test](docs/screenshots/jenkins-pipeline-failed-test.jpg)
Failing test blocks deployment: with an intentional bug (a used ticket is accepted again), the *Booking service* tests fail and
Build Docker Images, Tag Images, Push Images and Deploy are skipped: nothing is pushed or deployed.

![Jenkins failed build](docs/screenshots/jenkins-pipeline-failed-deploy.jpg)
Failed Jenkins pipeline (build #3, commit `bd0d863`): the *Deploy* stage failed in `deploy.ps1`, so the build is marked as failed.
The script was fixed in commit `71fda47` and the next build (#4 above) deployed successfully.

![Docker Compose](docs/screenshots/docker-compose-ps.png)
Docker Compose: the five containers running, databases and backend services `healthy`.

| | |
|---|---|
| ![GitHub repository](docs/screenshots/github-repository.png) <br/> GitHub repository: branches, commits and contributors | ![Pull requests](docs/screenshots/github-pull-requests.png) <br/> Closed pull requests |
| ![Docker Hub tags](docs/screenshots/dockerhub-tags.png) <br/> Docker Hub: images tagged `<build>-<commit>` | |
| ![Ticket with QR code](docs/screenshots/ticket-qr.png) <br/> Ticket with its unique QR code | ![Valid ticket](docs/screenshots/ticket-valid.png) <br/> First validation: `VALID` |
| ![Already used](docs/screenshots/ticket-already-used.png) <br/> Second validation: `ALREADY_USED` | ![Minikube](docs/screenshots/minikube-start.png) <br/> Minikube cluster started |
| ![Nodes](docs/screenshots/kubernetes-nodes.png) <br/> Deployments, pods, Services, PVCs, ConfigMap and Secret | ![Deployment](docs/screenshots/k8s-deployment-success.png) <br/> Pods running, demo data, frontend service |
| ![Resources](docs/screenshots/k8s-pods-services-pvc.png) <br/> Pods, Services and PVCs in namespace `transit` | ![Running app](docs/screenshots/k8s-running-app.png) <br/> Application running on Kubernetes |
| ![Service to service](docs/screenshots/k8s-service-to-service.png) <br/> `validation-service` reaches `booking-service` by its Service name | ![Communication logs](docs/screenshots/k8s-communication-logs.png) <br/> Logs: `/api/validate/` → `/api/bookings/validate-ticket/` (200 then 409) |
| ![Scaling](docs/screenshots/k8s-scaling.png) <br/> Scaling `validation-service` to 2 replicas | ![Pod recovery](docs/screenshots/k8s-pod-recovery.png) <br/> Deleted pod recreated by the Deployment |
| ![Prometheus](docs/screenshots/prometheus.png) <br/> Prometheus: both services scraped (`UP`) | ![Grafana](docs/screenshots/grafana-dashboard.png) <br/> Grafana *QR Ticketing* dashboard after a validation |
