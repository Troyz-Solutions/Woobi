# Launch Woobi x FASHN VTON v1.5 Inference Sidecar
param(
  [switch]$DownloadWeights,
  [int]$Port = 8001,
  [string]$BindHost = "127.0.0.1"
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$serviceDir = Join-Path $repoRoot "services\fashn-vton"
$weightsDir = Join-Path $serviceDir "weights"

if ($DownloadWeights -or -not (Test-Path (Join-Path $weightsDir "model.safetensors"))) {
  Write-Host "[Woobi] Downloading FASHN VTON v1.5 weights to $weightsDir..." -ForegroundColor Cyan
  python (Join-Path $serviceDir "scripts\download_weights.py") --weights-dir $weightsDir
}

$env:FASHN_VTON_WEIGHTS_DIR = $weightsDir
$env:FASHN_VTON_HOST = $BindHost
$env:FASHN_VTON_PORT = "$Port"

Write-Host "[Woobi] Starting FASHN VTON v1.5 FastAPI server on http://${BindHost}:${Port} ..." -ForegroundColor Green
python (Join-Path $serviceDir "server.py")
