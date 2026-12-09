"""Zero-shot fashion classifier on an open_clip model (e.g. Marqo-FashionSigLIP, Apache-2.0).

Select with WOOBI_AI_CLIP_MODEL=Marqo/marqo-fashionSigLIP after
``python scripts/download_models.py --fashion-siglip``. Same prompt sets, output format,
device policy (fp16 on CUDA, fp32 on CPU, OOM -> CPU) and caching as the HF CLIP backend.
Weights load from a local folder only (open_clip ``local-dir:``): never downloads at runtime.
"""
from __future__ import annotations

from typing import Any

import numpy as np

from ..shared.config import DEFAULT_GPU_CLIP_MODEL, OPENCLIP_MODELS, settings
from ..shared.errors import ModelUnavailableError
from ..shared.hardware import check_ram, select_device
from .clip_backend import ClipFashionClassifier


def openclip_model_dir(model_id: str):
    return settings.models_dir / OPENCLIP_MODELS[model_id]["dir"]


class OpenClipFashionClassifier(ClipFashionClassifier):
    def __init__(self, model_id: str | None = None, device: str | None = None):
        import torch

        self.torch = torch
        self.model_id = model_id or (settings.clip_model_id if settings.clip_model_id in OPENCLIP_MODELS
                                     else DEFAULT_GPU_CLIP_MODEL)
        if self.model_id not in OPENCLIP_MODELS:
            raise ModelUnavailableError(f"'{self.model_id}' is not a registered open_clip model: {sorted(OPENCLIP_MODELS)}")
        spec = OPENCLIP_MODELS[self.model_id]
        folder = openclip_model_dir(self.model_id)
        missing = [f for _, _, f, _ in spec["files"] if not (folder / f).is_file()]
        if missing:
            raise ModelUnavailableError(
                f"open_clip model '{self.model_id}' is missing {missing} in {folder}. "
                "Run scripts/download_models.py --fashion-siglip.")
        self.device = device or select_device()
        check_ram(1500)
        try:
            import open_clip

            model, _, preprocess = open_clip.create_model_and_transforms(f"local-dir:{folder}")
            tokenizer = open_clip.get_tokenizer(f"local-dir:{folder}")
        except Exception as exc:
            raise ModelUnavailableError(f"Could not load open_clip model '{self.model_id}': {exc}") from exc
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.model = model.eval().to(self.device, dtype=self.dtype)
        self._oc_preprocess = preprocess
        self._oc_tokenizer = tokenizer
        self._scale = float(spec.get("logit_scale") or self.model.logit_scale.exp())
        self._text_cache: dict[str, Any] = {}

    def _encode_text(self, texts: list[str]):
        return self.model.encode_text(self._oc_tokenizer(texts).to(self.device))

    def _encode_image(self, rgb: np.ndarray):
        from PIL import Image

        x = self._oc_preprocess(Image.fromarray(rgb)).unsqueeze(0).to(self.device, dtype=self.dtype)
        return self.model.encode_image(x)

    def _logit_scale(self) -> float:
        return self._scale

    def classify(self, rgb: np.ndarray) -> dict[str, Any]:
        out = super().classify(rgb)
        out["backend"] = f"openclip_zero_shot:{self.model_id}"
        return out
