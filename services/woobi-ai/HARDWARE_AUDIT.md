# Hardware & software audit

## ✅ Status: Windows laptop audited (2026-12-07)

Measured on the laptop by running (read-only):

```powershell
powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\audit.ps1
```

Raw output: `C:\Woobi-AI\reports\hardware_audit_windows_raw.txt`. After setup, `scripts/audit_hardware.py` writes a structured version to `reports/hardware_audit_windows.*`.

## Laptop (measured)

| Item | Measured | Compared with owner's report / notes |
|---|---|---|
| OS | Windows 11 Home Single Language, 10.0.26300 (build 26300), 64-bit | ✅ matches |
| CPU | **AMD Ryzen 7 7445HS w/ Radeon 740M Graphics**, 6 cores / 12 threads, 3.2 GHz base | ✅ exact model confirmed |
| dGPU | **NVIDIA GeForce RTX 3050 Laptop GPU**, **4096 MiB dedicated VRAM** (3962 MiB free at idle), WDDM, 75 W cap, 48 °C idle | ✅ 4 GB confirmed via `nvidia-smi memory.total` |
| NVIDIA driver | 591.91 (Windows 32.0.15.9191), **supports CUDA up to 13.1** | `setup.ps1` will skip cu132 and try **cu130** first |
| iGPU | AMD Radeon 740M (driver 32.0.31033.3, 512 MB reserved) | Not used for compute |
| RAM | 16 GB (1 × 16 GB Micron DDR5-5600), 15.3 GB visible to Windows, **2.5 GB free at audit time** | ⚠️ Less free than the ~5.5 GB reported. The API (~0.42 GB RSS) fits; CLIP's ≥ 1.5 GB free-RAM check may refuse to load unless apps are closed |
| Virtual memory | 23.0 GB total (RAM + page file) | — |
| Storage | C: 196 GB used, **251.1 GB free** | ✅ well above the 25 GB setup minimum |
| Python | **None on PATH; no `py` launcher.** `python` resolves to the Microsoft Store alias stub. A **uv-managed CPython 3.11.18** (and 3.12.16) exists at `%APPDATA%\uv\python\cpython-3.11.18-windows-x86_64-none\python.exe`; venv, ensurepip and ssl (OpenSSL 3.5.10) work | `setup.ps1` looks only for `py -3.11`, so it cannot find this interpreter as written |
| PyTorch | Not installed (no system Python) | Installed by `setup.ps1` into the venv |
| git / Node / npm | 2.56.1.windows.2 / v26.14.0 / 11.21.3 | — |
| CUDA toolkit | Not installed (`nvcc` absent, `CUDA_PATH` unset) | Not needed: PyTorch wheels bundle the CUDA runtime |
| Repo | `7e9703b` on `claude/charming-hawking-bhzscc`; untracked `scripts/kaggle_hunyuan3d_server.ipynb`, `services/fashn-vton/weights/` | — |

"Shared GPU memory" in Task Manager is system RAM and is **never counted as VRAM**. Only CUDA `mem_get_info` and `nvidia-smi memory.total` are used.

## Build-environment audit (cloud container, 2026-12-06, for reference)

| Item | Value |
|---|---|
| OS | Linux 6.18 x86_64, glibc 2.39 |
| CPU | 4 vCPU |
| RAM | 16 GB (15.2 GB available) |
| GPU | **None** |
| Python | 3.11.18 (venv) |
| Node / npm / git | v22.23.5 / 10.9.9 / 2.43.0 |
| PyTorch | 2.15.0+cu132 (CPU execution only) |

Full record: [`reports/hardware_audit_linux.md`](reports/hardware_audit_linux.md) / `.json`.

## Software selection rationale (applies to the laptop)

- **Python 3.11.** MediaPipe and PyTorch ship wheels for 3.10–3.12, and 3.11 is the most widely supported.
- **No full CUDA Toolkit.** PyTorch's pip wheels include the CUDA runtime and cuDNN. Only the NVIDIA driver is needed.
- **PyTorch CUDA build.** `setup.ps1` reads `CUDA Version` from `nvidia-smi` (13.1 on this laptop). It tries `cu132 → cu130 → cu128 → cu126 → cu124 → cu121`, skipping any newer than the driver, and uses the first wheel whose CUDA initialises. Otherwise it installs the CPU wheel.
- **MediaPipe runs on CPU on Windows.** Its Python GPU delegate is Linux/macOS only. The models are 5–18 MB and fast on CPU, which leaves all 4 GB of VRAM for PyTorch models and the browser's WebGL 3D studio.
- **Not installed.** ONNX Runtime GPU, Ultralytics (AGPL), scikit-learn and Hugging Face Datasets. Each can be added when a concrete model needs it.
