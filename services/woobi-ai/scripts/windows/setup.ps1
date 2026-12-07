<#
  Woobi AI - Phase 2/3 environment setup for Windows 11 + NVIDIA laptop GPU.

      powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\setup.ps1
      # options: -CpuOnly  -SkipTorch  -SkipTests  -SkipZeroShot  -WoobiHome D:\Woobi-AI
      #          -Python <path\to\python.exe>   (a 3.11 interpreter, e.g. uv-managed, when there is no 'py' launcher)

  What it does (all reversible: delete C:\Woobi-AI to undo):
    1. Checks Python 3.11 (via the py launcher) and free disk space. Installs NO system software.
    2. Creates C:\Woobi-AI\{.venv,datasets,models,logs,examples,reports}. Never deletes or overwrites data.
    3. Installs pinned baseline requirements into the venv (CPU, ~400 MB).
    4. Picks the newest PyTorch CUDA wheel the installed NVIDIA driver supports (no CUDA Toolkit needed);
       falls back to the CPU wheel if none installs or CUDA does not initialise.
    5. Downloads the 3 baseline models (~39 MB, SHA-256 checked) and example images, plus the zero-shot
       attribute model: Marqo-FashionSigLIP (815 MB) when CUDA works, else CLIP ViT-B/32 (577 MB).
       -SkipZeroShot skips that download.
    6. Runs health check, test suite and benchmark; logs to C:\Woobi-AI\logs.
  It changes no global settings, environment variables, drivers or execution policy.
#>
param(
    [string]$WoobiHome = "C:\Woobi-AI",
    [switch]$CpuOnly,
    [switch]$SkipTorch,
    [switch]$SkipTests,
    [switch]$SkipZeroShot,
    [string]$Python = "",
    [int]$MinFreeGB = 25
)

$ErrorActionPreference = "Stop"
$ServiceDir = Resolve-Path (Join-Path $PSScriptRoot "..\..")
foreach ($d in ".venv", "datasets", "models", "logs", "examples", "reports") {
    New-Item -ItemType Directory -Force -Path (Join-Path $WoobiHome $d) | Out-Null
}
$log = Join-Path $WoobiHome ("logs\setup_{0}.log" -f (Get-Date -Format "yyyyMMdd_HHmmss"))
Start-Transcript -Path $log | Out-Null
$env:WOOBI_AI_HOME = $WoobiHome   # this process only

function Step($msg) { Write-Host "`n==> $msg" -ForegroundColor Cyan }

try {
    Step "Disk space"
    $drive = Get-PSDrive -Name ($WoobiHome.Substring(0, 1))
    $freeGB = [math]::Round($drive.Free / 1GB, 1)
    Write-Host "Free on $($drive.Name): $freeGB GB"
    if ($freeGB -lt $MinFreeGB) { throw "Need at least $MinFreeGB GB free (PyTorch CUDA ~3 GB + caches). Free some space and re-run." }

    Step "Python 3.11"
    $py = $null
    if ($Python) {
        if (-not (Test-Path $Python)) { throw "-Python path not found: $Python" }
        $ver = (& $Python -c "import sys;print('%d.%d' % sys.version_info[:2])").Trim()
        if ($ver -ne "3.11") { throw "-Python must be Python 3.11 (got $ver): $Python" }
        $py = (Resolve-Path $Python).Path
    } else {
        try { $py = (& py -3.11 -c "import sys;print(sys.executable)").Trim() } catch {}
    }
    if (-not $py) {
        throw "Python 3.11 not found via the 'py' launcher. Install it from https://www.python.org/downloads/windows/ (tick 'py launcher'), or pass -Python <path to a 3.11 python.exe>, then re-run. Nothing was changed."
    }
    Write-Host "Using $py"

    Step "Virtual environment"
    $venvPy = Join-Path $WoobiHome ".venv\Scripts\python.exe"
    if (-not (Test-Path $venvPy)) { & $py -m venv (Join-Path $WoobiHome ".venv") }
    & $venvPy -m pip install --upgrade pip
    & $venvPy -m pip install -r (Join-Path $ServiceDir "requirements.txt")
    & $venvPy -m pip install -e $ServiceDir

    if (-not $SkipTorch) {
        Step "PyTorch"
        $torchOk = $false
        $driverCuda = 0.0
        if (-not $CpuOnly -and (Get-Command nvidia-smi -ErrorAction SilentlyContinue)) {
            $hdr = (nvidia-smi | Out-String)
            if ($hdr -match "CUDA Version:\s*([0-9]+\.[0-9]+)") { $driverCuda = [double]$Matches[1] }
            Write-Host "Driver supports CUDA up to $driverCuda"
            # newest first; each tag needs a driver that supports at least that CUDA version
            $candidates = @(@{t="cu132";v=13.2}, @{t="cu130";v=13.0}, @{t="cu128";v=12.8}, @{t="cu126";v=12.6}, @{t="cu124";v=12.4}, @{t="cu121";v=12.1})
            foreach ($c in $candidates) {
                if ($driverCuda -lt $c.v) { continue }
                Write-Host "Trying torch from https://download.pytorch.org/whl/$($c.t)"
                & $venvPy -m pip install torch torchvision --index-url "https://download.pytorch.org/whl/$($c.t)"
                if ($LASTEXITCODE -ne 0) { continue }
                $check = & $venvPy -c "import torch;print(torch.cuda.is_available())"
                if ($check -match "True") { $torchOk = $true; Write-Host "CUDA build $($c.t) works"; break }
                Write-Host "Installed $($c.t) but CUDA did not initialise; trying an older build"
            }
        }
        if (-not $torchOk) {
            Write-Host "Installing CPU-only PyTorch (GPU features will fall back to CPU)" -ForegroundColor Yellow
            & $venvPy -m pip install torch torchvision --index-url "https://download.pytorch.org/whl/cpu"
        }
        & $venvPy -m pip install -r (Join-Path $ServiceDir "requirements-gpu.txt")
    }

    Step "Models and examples"
    # Zero-shot attribute model, matching the API's "auto" choice (clip_backend.resolve_clip_model):
    #   CUDA works -> Marqo-FashionSigLIP (815 MB);  CPU-only torch -> CLIP ViT-B/32 (577 MB).
    $zeroShot = @()
    if (-not $SkipTorch -and -not $SkipZeroShot) { $zeroShot = @($(if ($torchOk) { "--fashion-siglip" } else { "--clip" })) }
    & $venvPy (Join-Path $ServiceDir "scripts\download_models.py") @zeroShot
    if ($LASTEXITCODE -ne 0) { Write-Host "Some model downloads failed (see above); the API falls back where it can." -ForegroundColor Yellow }
    & $venvPy (Join-Path $ServiceDir "scripts\make_examples.py")

    Step "Hardware audit + health check"
    & $venvPy (Join-Path $ServiceDir "scripts\audit_hardware.py")
    & $venvPy (Join-Path $ServiceDir "scripts\health_check.py")

    if (-not $SkipTests) {
        Step "Tests + benchmark"
        Push-Location $ServiceDir
        & $venvPy -m pytest -q
        & $venvPy scripts\benchmark.py
        Pop-Location
    }
    Write-Host "`nDone. Start the API with: powershell -ExecutionPolicy Bypass -File $ServiceDir\scripts\windows\run_api.ps1" -ForegroundColor Green
}
catch {
    Write-Host "SETUP STOPPED: $($_.Exception.Message)" -ForegroundColor Red
    exit 1
}
finally {
    Stop-Transcript | Out-Null
    Write-Host "Log: $log"
}
