#!/bin/sh
# Deploy (or update) the QR ticketing system on Kubernetes.
# Used by the Jenkins "Deploy" stage and runnable by hand.
#
#   REGISTRY=<dockerhub-user> TAG=<image-tag> ./infrastructure/k8s/deploy.sh
#   MONITORING=true REGISTRY=... TAG=... ./infrastructure/k8s/deploy.sh   # + Prometheus/Grafana
#
# The Secret "transit-secret" must already exist (see secret.example.yaml):
# credentials are never stored in Git.
set -eu

: "${REGISTRY:?REGISTRY is required (e.g. your Docker Hub user)}"
: "${TAG:?TAG is required (e.g. 42-abc1234)}"
MONITORING="${MONITORING:-false}"
NAMESPACE=transit
DIR="$(cd "$(dirname "$0")" && pwd)"
MONITORING_DIR="$DIR/../monitoring"

render() {
    sed -e "s|__REGISTRY__|$REGISTRY|g" -e "s|__TAG__|$TAG|g" "$1"
}

echo ">> Namespace and configuration"
kubectl apply -f "$DIR/namespace.yaml"
kubectl apply -f "$DIR/configmap.yaml"

if ! kubectl -n "$NAMESPACE" get secret transit-secret >/dev/null 2>&1; then
    echo "ERROR: secret transit-secret is missing in namespace $NAMESPACE." >&2
    echo "       Create it once as described in infrastructure/k8s/secret.example.yaml" >&2
    exit 1
fi

echo ">> Databases (PVC + Deployment + Service)"
kubectl apply -f "$DIR/booking-db.yaml" -f "$DIR/validation-db.yaml"

echo ">> Application services, image tag $TAG"
for manifest in booking-service validation-service frontend; do
    render "$DIR/$manifest.yaml" | kubectl apply -f -
done

if [ "$MONITORING" = "true" ]; then
    echo ">> Monitoring (Prometheus + Grafana)"
    kubectl -n "$NAMESPACE" create configmap prometheus-config \
        --from-file="$MONITORING_DIR/prometheus.yml" \
        --from-file="$MONITORING_DIR/alert-rules.yml" \
        --dry-run=client -o yaml | kubectl apply -f -
    kubectl -n "$NAMESPACE" create configmap grafana-datasources \
        --from-file="$MONITORING_DIR/grafana/provisioning/datasources/" \
        --dry-run=client -o yaml | kubectl apply -f -
    kubectl -n "$NAMESPACE" create configmap grafana-dashboard-provider \
        --from-file="$MONITORING_DIR/grafana/provisioning/dashboards/" \
        --dry-run=client -o yaml | kubectl apply -f -
    kubectl -n "$NAMESPACE" create configmap grafana-dashboards \
        --from-file="$MONITORING_DIR/grafana/dashboards/" \
        --dry-run=client -o yaml | kubectl apply -f -
    kubectl apply -f "$DIR/monitoring/"
    # Reload configuration changes.
    kubectl -n "$NAMESPACE" rollout restart deployment/prometheus deployment/grafana
fi

echo ">> Waiting for rollouts"
for deployment in booking-db validation-db booking-service validation-service frontend; do
    kubectl -n "$NAMESPACE" rollout status "deployment/$deployment" --timeout=300s
done

kubectl -n "$NAMESPACE" get deployments,pods,services -o wide
