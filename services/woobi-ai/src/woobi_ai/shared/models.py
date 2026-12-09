"""Model catalogue (download URLs, checksums, licences) and a lazy, unloadable model cache."""
from __future__ import annotations

import hashlib
import shutil
import threading
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable

from .config import settings
from .errors import ModelUnavailableError, ResourceError

_MP = "https://storage.googleapis.com/mediapipe-models"


@dataclass(frozen=True)
class ModelFile:
    key: str
    filename: str
    url: str
    sha256: str
    size_mb: float
    licence: str
    purpose: str

    @property
    def path(self) -> Path:
        return settings.mediapipe_dir / self.filename


MEDIAPIPE_MODELS: dict[str, ModelFile] = {
    m.key: m
    for m in [
        ModelFile(
            "pose_lite", "pose_landmarker_lite.task",
            f"{_MP}/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task",
            "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a", 5.5,
            "Apache-2.0 (MediaPipe)", "33-point body pose landmarks",
        ),
        ModelFile(
            "classifier_effnet_lite0", "efficientnet_lite0.tflite",
            f"{_MP}/image_classifier/efficientnet_lite0/float32/latest/efficientnet_lite0.tflite",
            "6c7ab0a6e5dcbf38a8c33b960996a55a3b4300b36a018c4545801de3a3c8bde0", 17.7,
            "Apache-2.0 (MediaPipe)", "ImageNet-1k classifier; apparel classes mapped to Woobi categories",
        ),
        ModelFile(
            "segmenter_multiclass", "selfie_multiclass_256x256.tflite",
            f"{_MP}/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite",
            "c6748b1253a99067ef71f7e26ca71096cd449baefa8f101900ea23016507e0e0", 15.6,
            "Apache-2.0 (MediaPipe)", "Person parsing: background/hair/body-skin/face-skin/clothes/others",
        ),
    ]
}


def _sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def ensure_model(key: str, download: bool = False) -> Path:
    """Return the local path of a MediaPipe model, optionally downloading it (size-checked)."""
    spec = MEDIAPIPE_MODELS[key]
    if spec.path.is_file():
        return spec.path
    if not download:
        raise ModelUnavailableError(
            f"Model '{key}' not found at {spec.path}. Run: python scripts/download_models.py",
            {"model": key, "expected_path": str(spec.path)},
        )
    settings.ensure_dirs()
    free_gb = shutil.disk_usage(settings.home).free / 2**30
    if free_gb - spec.size_mb / 1024 < settings.min_free_disk_gb:
        raise ResourceError(f"Refusing download: only {free_gb:.1f} GB free on disk.")
    tmp = spec.path.with_suffix(spec.path.suffix + ".part")
    urllib.request.urlretrieve(spec.url, tmp)  # noqa: S310 (fixed https URL)
    digest = _sha256(tmp)
    if digest != spec.sha256:
        tmp.unlink(missing_ok=True)
        raise ModelUnavailableError(f"Checksum mismatch for {key}: got {digest}")
    tmp.replace(spec.path)
    return spec.path


class ModelCache:
    """Lazy loader so each model is built once, and can be dropped to free memory."""

    def __init__(self) -> None:
        self._items: dict[str, Any] = {}
        self._lock = threading.Lock()

    def get(self, key: str, factory: Callable[[], Any]) -> Any:
        with self._lock:
            if key not in self._items:
                self._items[key] = factory()
            return self._items[key]

    def unload(self, key: str | None = None) -> list[str]:
        from .hardware import free_gpu_memory

        with self._lock:
            keys = [key] if key else list(self._items)
            for k in keys:
                obj = self._items.pop(k, None)
                for part in obj if isinstance(obj, tuple) else (obj,):  # (mediapipe_task, mp) tuples
                    close = getattr(part, "close", None)
                    if callable(close):
                        close()
        free_gpu_memory()
        return keys

    def loaded(self) -> list[str]:
        return sorted(self._items)


model_cache = ModelCache()
