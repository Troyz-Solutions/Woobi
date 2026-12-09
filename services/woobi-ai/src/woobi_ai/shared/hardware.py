"""Hardware probing, device selection and memory monitoring.

Design rules for the target laptop (RTX 3050 Laptop, 4 GB dedicated VRAM, 16 GB RAM):
* Only *dedicated* VRAM counts. Windows "shared GPU memory" is system RAM and is
  never reported here as GPU capacity.
* One GPU-heavy job at a time (see ``gpu_job``).
* Every GPU path has a CPU fallback.
"""
from __future__ import annotations

import contextlib
import gc
import os
import platform
import shutil
import subprocess
import sys
import threading
import time
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Iterator

import psutil

from .config import settings
from .errors import ResourceError

_GPU_LOCK = threading.Lock()


def _loaded_torch():
    """torch only if something already imported it (importing torch costs ~0.5 GB RSS)."""
    return sys.modules.get("torch")


def _torch():
    try:
        import torch  # noqa: WPS433 (optional dependency)

        return torch
    except Exception:  # pragma: no cover - torch is optional
        return None


def nvidia_smi() -> dict[str, Any] | None:
    """Query nvidia-smi. Returns None when there is no NVIDIA driver."""
    exe = shutil.which("nvidia-smi")
    if not exe:
        return None
    fields = "name,driver_version,memory.total,memory.used,memory.free,temperature.gpu,utilization.gpu,power.draw"
    try:
        out = subprocess.run(
            [exe, f"--query-gpu={fields}", "--format=csv,noheader,nounits"],
            capture_output=True, text=True, timeout=10, check=True,
        ).stdout.strip().splitlines()
        header = subprocess.run([exe], capture_output=True, text=True, timeout=10).stdout
    except Exception as exc:  # pragma: no cover - depends on host
        return {"error": str(exc)}
    cuda_version = None
    for token in header.split("CUDA Version:")[1:2]:
        cuda_version = token.split()[0].strip("|")
    gpus = []
    for line in out:
        parts = [p.strip() for p in line.split(",")]
        keys = fields.split(",")
        gpus.append(dict(zip(keys, parts)))
    return {"driver_cuda_version": cuda_version, "gpus": gpus}


@dataclass
class MemorySnapshot:
    ram_total_mb: int
    ram_available_mb: int
    process_rss_mb: int
    vram_total_mb: int | None
    vram_free_mb: int | None
    torch_allocated_mb: int | None
    torch_peak_mb: int | None
    disk_free_gb: float

    def as_dict(self) -> dict[str, Any]:
        return asdict(self)


def memory_snapshot() -> MemorySnapshot:
    vm = psutil.virtual_memory()
    rss = psutil.Process(os.getpid()).memory_info().rss
    vram_total = vram_free = alloc = peak = None
    torch = _loaded_torch()
    if torch is not None and torch.cuda.is_available():
        free, total = torch.cuda.mem_get_info()
        vram_total, vram_free = total // 2**20, free // 2**20
        alloc = torch.cuda.memory_allocated() // 2**20
        peak = torch.cuda.max_memory_allocated() // 2**20
    disk_root = settings.home if settings.home.exists() else Path.cwd()
    return MemorySnapshot(
        ram_total_mb=vm.total // 2**20,
        ram_available_mb=vm.available // 2**20,
        process_rss_mb=rss // 2**20,
        vram_total_mb=vram_total,
        vram_free_mb=vram_free,
        torch_allocated_mb=alloc,
        torch_peak_mb=peak,
        disk_free_gb=round(shutil.disk_usage(disk_root).free / 2**30, 1),
    )


def cuda_usable() -> bool:
    torch = _torch()
    if torch is None or not torch.cuda.is_available():
        return False
    try:
        torch.zeros(1, device="cuda")
        return True
    except Exception:
        return False


def select_device(min_free_vram_mb: int | None = None) -> str:
    """Return "cuda" or "cpu" honouring WOOBI_AI_DEVICE and free dedicated VRAM."""
    pref = settings.device.lower()
    if pref == "cpu":
        return "cpu"
    if not cuda_usable():
        if pref == "cuda":
            raise ResourceError("WOOBI_AI_DEVICE=cuda but CUDA is not usable on this machine.")
        return "cpu"
    need = settings.min_free_vram_mb if min_free_vram_mb is None else min_free_vram_mb
    free_mb = memory_snapshot().vram_free_mb or 0
    if free_mb < need:
        if pref == "cuda":
            raise ResourceError(
                f"Only {free_mb} MB of dedicated VRAM free; {need} MB required.",
                {"vram_free_mb": free_mb, "required_mb": need},
            )
        return "cpu"
    return "cuda"


def check_ram(required_mb: int | None = None) -> None:
    need = settings.min_free_ram_mb if required_mb is None else required_mb
    avail = psutil.virtual_memory().available // 2**20
    if avail < need:
        raise ResourceError(
            f"Only {avail} MB system RAM available; {need} MB required. Close other apps and retry.",
            {"ram_available_mb": avail, "required_mb": need},
        )


def free_gpu_memory() -> None:
    gc.collect()
    torch = _loaded_torch()
    if torch is not None and torch.cuda.is_available():
        torch.cuda.empty_cache()


@contextlib.contextmanager
def gpu_job(name: str, timeout_s: float = 120.0) -> Iterator[dict[str, Any]]:
    """Serialise GPU-heavy work and record time / peak memory for the response."""
    if not _GPU_LOCK.acquire(timeout=timeout_s):
        raise ResourceError(f"GPU busy: '{name}' waited {timeout_s:.0f}s for another job to finish.")
    torch = _loaded_torch()
    stats: dict[str, Any] = {"job": name}
    try:
        if torch is not None and torch.cuda.is_available():
            torch.cuda.reset_peak_memory_stats()
        rss_before = psutil.Process(os.getpid()).memory_info().rss
        t0 = time.perf_counter()
        yield stats
        stats["elapsed_ms"] = round((time.perf_counter() - t0) * 1000, 1)
        stats["rss_delta_mb"] = (psutil.Process(os.getpid()).memory_info().rss - rss_before) // 2**20
        if torch is not None and torch.cuda.is_available():
            stats["vram_peak_mb"] = torch.cuda.max_memory_allocated() // 2**20
    finally:
        _GPU_LOCK.release()


def system_report() -> dict[str, Any]:
    torch = _torch()
    report: dict[str, Any] = {
        "os": platform.platform(),
        "machine": platform.machine(),
        "processor": platform.processor() or None,
        "python": platform.python_version(),
        "logical_cpus": psutil.cpu_count(logical=True),
        "physical_cpus": psutil.cpu_count(logical=False),
        "memory": memory_snapshot().as_dict(),
        "nvidia_smi": nvidia_smi(),
        "torch": None,
        "woobi_ai_home": str(settings.home),
        "device_preference": settings.device,
    }
    if torch is not None:
        info: dict[str, Any] = {
            "version": torch.__version__,
            "built_with_cuda": torch.version.cuda,
            "cuda_available": torch.cuda.is_available(),
        }
        if torch.cuda.is_available():
            props = torch.cuda.get_device_properties(0)
            info.update(
                device_name=props.name,
                dedicated_vram_mb=props.total_memory // 2**20,
                compute_capability=f"{props.major}.{props.minor}",
                bf16_supported=torch.cuda.is_bf16_supported(),
                cudnn=torch.backends.cudnn.version(),
            )
        report["torch"] = info
    try:
        temps = psutil.sensors_temperatures()  # not available on Windows
        report["cpu_temperatures"] = {k: [t.current for t in v] for k, v in temps.items()} if temps else None
    except (AttributeError, NotImplementedError):
        report["cpu_temperatures"] = None
    return report
