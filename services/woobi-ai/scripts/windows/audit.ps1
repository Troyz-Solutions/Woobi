<#
  Woobi AI - Phase 1 hardware & software audit (READ-ONLY: installs and changes nothing).

  Run from the Woobi repo:
      powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\audit.ps1

  -ExecutionPolicy Bypass applies to this one process only; no global policy change.
  Output: C:\Woobi-AI\reports\hardware_audit_windows_raw.txt (folder created if missing).
#>
param([string]$WoobiHome = "C:\Woobi-AI")

$ErrorActionPreference = "Continue"
$reports = Join-Path $WoobiHome "reports"
New-Item -ItemType Directory -Force -Path $reports | Out-Null
$out = Join-Path $reports "hardware_audit_windows_raw.txt"

function Section($title, [scriptblock]$block) {
    "`n===== $title =====" | Tee-Object -FilePath $out -Append
    try { & $block 2>&1 | Out-String -Width 220 | Tee-Object -FilePath $out -Append }
    catch { "not available: $($_.Exception.Message)" | Tee-Object -FilePath $out -Append }
}

"Woobi AI hardware audit - $(Get-Date -Format s)" | Set-Content $out

Section "Windows" { Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, OSArchitecture }
Section "CPU (exact model)" { Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores, NumberOfLogicalProcessors, MaxClockSpeed }
Section "GPUs (all adapters)" { Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion, @{n='AdapterRAM_MB(capped at 4095 by WMI)';e={[math]::Round($_.AdapterRAM/1MB)}} }
Section "nvidia-smi" { nvidia-smi }
Section "nvidia-smi query (dedicated VRAM only)" { nvidia-smi --query-gpu=name,driver_version,memory.total,memory.used,memory.free,temperature.gpu,power.limit --format=csv }
Section "RAM modules" { Get-CimInstance Win32_PhysicalMemory | Select-Object Capacity, Speed, Manufacturer }
Section "RAM available" { $os = Get-CimInstance Win32_OperatingSystem; "Total {0:N1} GB, free {1:N1} GB" -f ($os.TotalVisibleMemorySize/1MB), ($os.FreePhysicalMemory/1MB) }
Section "Drives (Get-PSDrive)" { Get-PSDrive -PSProvider FileSystem | Select-Object Name, @{n='UsedGB';e={[math]::Round($_.Used/1GB,1)}}, @{n='FreeGB';e={[math]::Round($_.Free/1GB,1)}} }
Section "Python launcher (all installs)" { py -0p }
Section "python --version" { python --version }
Section "pip --version" { python -m pip --version }
Section "git --version" { git --version }
Section "node --version" { node --version }
Section "npm --version" { npm --version }
Section "CUDA toolkit (nvcc) - not required for PyTorch" { nvcc --version }
Section "CUDA_PATH" { $env:CUDA_PATH }
Section "Existing PyTorch (default python)" { python -c "import torch;print(torch.__version__, torch.version.cuda, torch.cuda.is_available())" }
Section "Get-ComputerInfo (summary)" { Get-ComputerInfo -Property OsName, OsVersion, CsProcessors, CsTotalPhysicalMemory, OsTotalVirtualMemorySize }
Section "Woobi repository" { git -C (Resolve-Path "$PSScriptRoot\..\..\..\..") log -1 --oneline; git -C (Resolve-Path "$PSScriptRoot\..\..\..\..") status --short | Select-Object -First 20 }

"`nAudit written to $out"
"NOTE: 'Shared GPU memory' shown in Task Manager is system RAM. Only memory.total from nvidia-smi is dedicated VRAM."
