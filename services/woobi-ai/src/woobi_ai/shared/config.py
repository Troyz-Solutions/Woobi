"""Central configuration, read from environment variables.

WOOBI_AI_HOME holds everything heavy (models, datasets, logs, example images) so
it can live outside the git repository, e.g. C:\\Woobi-AI on the Windows laptop.
"""
from __future__ import annotations

import os
import platform
from dataclasses import dataclass, field
from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parents[3]  # services/woobi-ai


def _default_home() -> Path:
    if platform.system() == "Windows":
        return Path(r"C:\Woobi-AI")
    return PACKAGE_ROOT / ".woobi-ai-home"


def _env_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


@dataclass
class Settings:
    home: Path = field(default_factory=lambda: Path(os.environ.get("WOOBI_AI_HOME", _default_home())))
    # "auto" picks CUDA when it is usable and has room, otherwise CPU. "cpu"/"cuda" force it.
    device: str = field(default_factory=lambda: os.environ.get("WOOBI_AI_DEVICE", "auto"))
    # Longest image side fed to models. Keeps RAM/VRAM low on a 4 GB GPU.
    max_image_side: int = field(default_factory=lambda: int(os.environ.get("WOOBI_AI_MAX_SIDE", "1024")))
    max_upload_mb: int = field(default_factory=lambda: int(os.environ.get("WOOBI_AI_MAX_UPLOAD_MB", "15")))
    # Free GPU memory after every torch inference (slower, but leaves VRAM for the 3D studio / browser).
    unload_after_inference: bool = field(default_factory=lambda: _env_bool("WOOBI_AI_UNLOAD_AFTER_INFERENCE", False))
    # Refuse to start a GPU job when less than this much VRAM is free (MB).
    min_free_vram_mb: int = field(default_factory=lambda: int(os.environ.get("WOOBI_AI_MIN_FREE_VRAM_MB", "700")))
    # Refuse to load a model when less than this much system RAM is available (MB).
    min_free_ram_mb: int = field(default_factory=lambda: int(os.environ.get("WOOBI_AI_MIN_FREE_RAM_MB", "1024")))
    # Refuse downloads that would leave less than this much disk free (GB).
    min_free_disk_gb: float = field(default_factory=lambda: float(os.environ.get("WOOBI_AI_MIN_FREE_DISK_GB", "20")))
    clip_model_id: str = field(default_factory=lambda: os.environ.get("WOOBI_AI_CLIP_MODEL", "openai/clip-vit-base-patch32"))

    @property
    def models_dir(self) -> Path:
        return self.home / "models"

    @property
    def mediapipe_dir(self) -> Path:
        return self.models_dir / "mediapipe"

    @property
    def datasets_dir(self) -> Path:
        return self.home / "datasets"

    @property
    def logs_dir(self) -> Path:
        return self.home / "logs"

    @property
    def examples_dir(self) -> Path:
        return self.home / "examples"

    def ensure_dirs(self) -> None:
        for d in (self.models_dir, self.mediapipe_dir, self.datasets_dir, self.logs_dir, self.examples_dir):
            d.mkdir(parents=True, exist_ok=True)


settings = Settings()
