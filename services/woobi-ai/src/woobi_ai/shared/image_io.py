"""Image decoding, validation and memory-friendly resizing."""
from __future__ import annotations

import base64
from pathlib import Path
from typing import Union

import cv2
import numpy as np

from .config import settings
from .errors import InvalidImageError, PayloadTooLargeError

ImageInput = Union[str, Path, bytes, np.ndarray]


def load_rgb(source: ImageInput, max_side: int | None = None) -> np.ndarray:
    """Load an image as an RGB uint8 array, downscaled so its longest side <= max_side."""
    if isinstance(source, np.ndarray):
        img = source
        if img.ndim == 2:
            img = cv2.cvtColor(img, cv2.COLOR_GRAY2RGB)
        elif img.shape[2] == 4:
            img = cv2.cvtColor(img, cv2.COLOR_RGBA2RGB)
    else:
        if isinstance(source, (str, Path)):
            path = Path(source)
            if not path.is_file():
                raise InvalidImageError(f"Image not found: {path}")
            data = path.read_bytes()
        else:
            data = source
        if len(data) > settings.max_upload_mb * 2**20:
            raise PayloadTooLargeError(
                f"Image is {len(data) / 2**20:.1f} MB; limit is {settings.max_upload_mb} MB."
            )
        buf = np.frombuffer(data, dtype=np.uint8)
        bgr = cv2.imdecode(buf, cv2.IMREAD_COLOR)
        if bgr is None:
            raise InvalidImageError("Could not decode image (supported: JPEG, PNG, WebP, BMP).")
        img = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    if img.dtype != np.uint8:
        raise InvalidImageError(f"Expected uint8 image, got {img.dtype}.")
    if min(img.shape[:2]) < 32:
        raise InvalidImageError("Image is too small (minimum 32 px per side).")
    return resize_max_side(img, max_side or settings.max_image_side)


def resize_max_side(img: np.ndarray, max_side: int) -> np.ndarray:
    h, w = img.shape[:2]
    scale = max_side / max(h, w)
    if scale >= 1:
        return np.ascontiguousarray(img)
    return cv2.resize(img, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA)


def encode_png_b64(img: np.ndarray) -> str:
    """Encode an RGB / RGBA / single-channel array as a base64 PNG string."""
    if img.ndim == 3 and img.shape[2] == 3:
        img = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
    elif img.ndim == 3 and img.shape[2] == 4:
        img = cv2.cvtColor(img, cv2.COLOR_RGBA2BGRA)
    ok, buf = cv2.imencode(".png", img)
    if not ok:
        raise InvalidImageError("Failed to encode PNG.")
    return base64.b64encode(buf.tobytes()).decode("ascii")


def save_rgb(img: np.ndarray, path: str | Path) -> Path:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    out = img
    if img.ndim == 3 and img.shape[2] == 3:
        out = cv2.cvtColor(img, cv2.COLOR_RGB2BGR)
    elif img.ndim == 3 and img.shape[2] == 4:
        out = cv2.cvtColor(img, cv2.COLOR_RGBA2BGRA)
    cv2.imwrite(str(path), out)
    return path
