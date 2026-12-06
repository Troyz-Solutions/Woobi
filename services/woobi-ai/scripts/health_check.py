"""Quick environment health check: prints PASS / WARN / FAIL lines, exit 1 on any FAIL.

    python scripts/health_check.py
"""
from __future__ import annotations

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

results: list[tuple[str, str, str]] = []


def check(name, fn, warn_only=False):
    try:
        msg = fn() or ""
        results.append(("PASS", name, str(msg)))
    except Exception as exc:  # noqa: BLE001
        results.append(("WARN" if warn_only else "FAIL", name, f"{type(exc).__name__}: {exc}"))


def py():
    v = sys.version_info
    assert (3, 10) <= v[:2] <= (3, 12), f"Python {v.major}.{v.minor}; use 3.11"
    return sys.version.split()[0]


def imports():
    import cv2, fastapi, mediapipe, numpy  # noqa: E401
    return f"opencv {cv2.__version__}, mediapipe {mediapipe.__version__}, numpy {numpy.__version__}, fastapi {fastapi.__version__}"


def torch_info():
    import torch
    s = f"torch {torch.__version__} (built for CUDA {torch.version.cuda})"
    if not torch.cuda.is_available():
        raise RuntimeError(s + " — CUDA NOT available: GPU features fall back to CPU")
    p = torch.cuda.get_device_properties(0)
    return f"{s}; {p.name}, {p.total_memory // 2**20} MB dedicated VRAM, sm_{p.major}{p.minor}"


def gpu_matmul():
    import time
    import torch
    if not torch.cuda.is_available():
        raise RuntimeError("skipped: no CUDA")
    a = torch.randn(4096, 4096, device="cuda", dtype=torch.float16)
    torch.cuda.synchronize()
    t = time.perf_counter()
    for _ in range(10):
        a @ a
    torch.cuda.synchronize()
    tflops = 10 * 2 * 4096**3 / (time.perf_counter() - t) / 1e12
    del a
    torch.cuda.empty_cache()
    return f"fp16 matmul {tflops:.1f} TFLOPS"


def models():
    from woobi_ai.shared.models import MEDIAPIPE_MODELS
    missing = [k for k, m in MEDIAPIPE_MODELS.items() if not m.path.is_file()]
    assert not missing, f"missing {missing}: run scripts/download_models.py"
    return "all baseline models present"


def resources():
    from woobi_ai.shared.hardware import memory_snapshot
    s = memory_snapshot()
    msg = f"RAM available {s.ram_available_mb} MB, disk free {s.disk_free_gb} GB"
    assert s.ram_available_mb > 1500, msg + " (low RAM: close apps before running AI jobs)"
    assert s.disk_free_gb > 10, msg + " (low disk)"
    return msg


def temps():
    from woobi_ai.shared.hardware import nvidia_smi
    n = nvidia_smi()
    if not n or "gpus" not in n:
        raise RuntimeError("nvidia-smi unavailable")
    g = n["gpus"][0]
    t = int(g["temperature.gpu"])
    assert t < 87, f"GPU at {t} C — let it cool down"
    return f"{g['name']} {t} C, driver {g['driver_version']}, max CUDA {n['driver_cuda_version']}"


check("python", py)
check("core imports", imports)
check("torch / CUDA", torch_info, warn_only=True)
check("GPU matmul", gpu_matmul, warn_only=True)
check("GPU temperature", temps, warn_only=True)
check("baseline models", models)
check("RAM / disk headroom", resources, warn_only=True)

for status, name, msg in results:
    print(f"[{status}] {name:20s} {msg}")
sys.exit(1 if any(s == "FAIL" for s, _, _ in results) else 0)
