# Windows version of deploy.sh, used by the Jenkins "Deploy" stage.
# Needs DOCKERHUB_USER and IMAGE_TAG, and the Secret "transit-secret" in the cluster.
if (-not $env:DOCKERHUB_USER -or -not $env:IMAGE_TAG) {
    Write-Host "ERROR: DOCKERHUB_USER and IMAGE_TAG are required"; exit 1
}

function Invoke-Kubectl {
    & kubectl @args
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: kubectl $($args -join ' ')"
        exit 1
    }
}

$dir = $PSScriptRoot
Invoke-Kubectl apply -f "$dir/namespace.yaml"
Invoke-Kubectl apply -f "$dir/configmap.yaml"
Invoke-Kubectl -n transit get secret transit-secret
Invoke-Kubectl apply -f "$dir/booking-db.yaml" -f "$dir/validation-db.yaml"

foreach ($name in "booking-service", "validation-service", "frontend") {
    $rendered = Join-Path $env:TEMP "$name.rendered.yaml"
    (Get-Content -Raw "$dir/$name.yaml").Replace("__REGISTRY__", $env:DOCKERHUB_USER).Replace("__TAG__", $env:IMAGE_TAG) |
        Set-Content -Encoding ascii $rendered
    Invoke-Kubectl apply -f $rendered
}

foreach ($name in "booking-db", "validation-db", "booking-service", "validation-service", "frontend") {
    Invoke-Kubectl -n transit rollout status "deployment/$name" --timeout=300s
}

Invoke-Kubectl -n transit get deployments -o wide
Invoke-Kubectl -n transit get pods -o wide
Invoke-Kubectl -n transit get services -o wide