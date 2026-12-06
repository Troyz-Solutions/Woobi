# Hardware & software audit

## ⚠️ Status: Windows laptop audit is pending

This work ran in a **cloud Linux container**. **No connection to the Windows laptop was available**: no computer was offered to the session, so `nvidia-smi`, `Get-ComputerInfo` and `C:\Woobi-AI` could not be reached.

Nothing below is a measurement of the laptop except where labelled "reported by owner". To produce the real audit (read-only, installs nothing), run this on the laptop from the Woobi repo:

```powershell
powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\audit.ps1
```

It writes `C:\Woobi-AI\reports\hardware_audit_windows_raw.txt`. It covers every check in the brief: `nvidia-smi`, `python --version`, `pip --version`, `git --version`, `node --version`, `Get-ComputerInfo`, `Get-PSDrive`, the exact CPU model, `py -0p`, `nvcc`, existing PyTorch, and the repo state. After setup, `scripts/audit_hardware.py` writes a structured JSON/Markdown version to `reports/hardware_audit_windows.*`.

## Laptop specification as reported by the owner (unverified)

| Item | Reported | What to verify | Planning assumption used in code |
|---|---|---|---|
| OS | Windows 11 | `Win32_OperatingSystem` | Windows paths default to `C:\Woobi-AI` |
| CPU | AMD Ryzen 7 7445HS ("verify exact model") | `Win32_Processor.Name`. The 7445HS is a 6-core Zen 4 part (prior knowledge, unverified) | CPU fallback must be usable, and MediaPipe is CPU-fast |
| dGPU | NVIDIA GeForce RTX 3050 (Laptop), **4 GB** | `nvidia-smi --query-gpu=memory.total` | Ampere sm_86: fp16 and bf16 supported |
| iGPU | AMD Radeon 740M | – | Not used for compute |
| RAM | 16 GB DDR5, ~5.5 GB free | Task Manager / `Win32_OperatingSystem` | Every load checks free RAM (≥ 1 GB; CLIP ≥ 1.5 GB) |
| "Shared GPU memory" 7.6 GB | System RAM, **not VRAM** | – | **Never counted as VRAM.** Only CUDA `mem_get_info` and `nvidia-smi memory.total` are used |
| Storage | 512 GB SSD | `Get-PSDrive C` | Setup needs ≥ 25 GB free; downloads keep ≥ 20 GB free |

## Build-environment audit (measured: this is the container, not the laptop)

| Item | Value |
|---|---|
| OS | Linux 6.18 x86_64, glibc 2.39 |
| CPU | 4 vCPU |
| RAM | 16 GB (15.2 GB available) |
| GPU | **None** (no `nvidia-smi`, `torch.cuda.is_available() == False`) |
| Python | 3.11.18 (venv), with 3.12 and 3.13 also present |
| Node / npm / git | v22.23.5 / 10.9.9 / 2.43.0 |
| CUDA toolkit | Not installed (not needed: PyTorch wheels bundle the CUDA runtime) |
| PyTorch | 2.15.0+cu132 (CPU execution only here) |

Full record: [`reports/hardware_audit_linux.md`](reports/hardware_audit_linux.md) / `.json`.

## Software selection rationale (applies to the laptop)

- **Python 3.11.** MediaPipe and PyTorch ship wheels for 3.10–3.12, and 3.11 is the most widely supported. 3.13 was available here but avoided.
- **No full CUDA Toolkit.** PyTorch's pip wheels include the CUDA runtime and cuDNN. Only the NVIDIA driver is needed.
- **PyTorch CUDA build.** `setup.ps1` reads `CUDA Version` from `nvidia-smi` (the maximum the driver supports). It tries `cu132 → cu130 → cu128 → cu126 → cu124 → cu121` and uses the first wheel whose CUDA initialises. Otherwise it installs the CPU wheel.
- **MediaPipe runs on CPU on Windows.** Its Python GPU delegate is Linux/macOS only. The models are 5–18 MB and run at 20–110 ms on 4 vCPU, so this costs little and leaves all 4 GB of VRAM for PyTorch models and the browser's WebGL 3D studio.
- **Not installed.** ONNX Runtime GPU (no model needs it yet), Ultralytics (AGPL), scikit-learn (OpenCV k-means suffices) and Hugging Face Datasets (no dataset needs streaming yet). Each can be added when a concrete model needs it.
