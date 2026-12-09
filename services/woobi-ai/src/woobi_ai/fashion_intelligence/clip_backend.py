"""Optional zero-shot fashion classifier built on CLIP (transformers).

Default weights: ``openai/clip-vit-base-patch32`` (MIT licence per the model
repo; ~600 MB fp32 on disk, ~300 MB in VRAM as fp16). Swap with
WOOBI_AI_CLIP_MODEL, e.g. a fashion-tuned CLIP/SigLIP after checking its licence.

Memory behaviour on a 4 GB RTX 3050:
* loads once, fp16 on CUDA, fp32 on CPU;
* text prompt embeddings are cached after the first call;
* one image per call (batch size 1);
* optional unload after each call (WOOBI_AI_UNLOAD_AFTER_INFERENCE=1);
* falls back to CPU when free VRAM is below WOOBI_AI_MIN_FREE_VRAM_MB or on CUDA OOM.
"""
from __future__ import annotations

from typing import Any, Callable

import numpy as np

from ..shared.config import settings
from ..shared.errors import ModelUnavailableError
from ..shared.hardware import check_ram, free_gpu_memory, gpu_job, select_device
from ..shared.models import model_cache

PROMPT_SETS: dict[str, dict[str, list[str]]] = {
    "category": {
        "t-shirt": ["a photo of a t-shirt", "a product photo of a tee"],
        "shirt": ["a photo of a button-up shirt", "a photo of a dress shirt"],
        "blouse": ["a photo of a blouse"],
        "sweater": ["a photo of a knitted sweater", "a photo of a jumper"],
        "hoodie": ["a photo of a hoodie"],
        "jacket": ["a photo of a jacket"],
        "coat": ["a photo of a coat"],
        "dress": ["a photo of a dress"],
        "skirt": ["a photo of a skirt"],
        "trousers": ["a photo of trousers", "a photo of pants"],
        "jeans": ["a photo of jeans"],
        "shorts": ["a photo of shorts"],
        "suit": ["a photo of a suit"],
        "footwear": ["a photo of shoes", "a photo of sneakers"],
        "bag": ["a photo of a handbag"],
        "accessory": ["a photo of a fashion accessory such as a scarf, belt or hat"],
    },
    "pattern": {
        "solid": ["a plain solid-colour garment"],
        "striped": ["a striped garment"],
        "checked": ["a checked or plaid garment"],
        "floral": ["a floral print garment"],
        "polka dot": ["a polka dot garment"],
        "graphic print": ["a garment with a graphic print or logo"],
        "animal print": ["a garment with an animal print"],
    },
    "sleeve_length": {
        "sleeveless": ["a sleeveless top"],
        "short sleeve": ["a short-sleeved top"],
        "three-quarter sleeve": ["a top with three-quarter sleeves"],
        "long sleeve": ["a long-sleeved top"],
    },
    "neckline": {
        "crew neck": ["a top with a crew neck"],
        "v-neck": ["a top with a v-neck"],
        "collared": ["a top with a shirt collar"],
        "turtleneck": ["a turtleneck top"],
        "scoop neck": ["a top with a scoop neck"],
        "off-shoulder": ["an off-the-shoulder top"],
        "hooded": ["a hooded top"],
    },
    "style": {
        "casual": ["casual clothing"], "formal": ["formal clothing"], "sportswear": ["sportswear"],
        "streetwear": ["streetwear"], "traditional": ["traditional ethnic clothing"],
    },
}


class ClipFashionClassifier:
    """Zero-shot classifier. ``model``/``processor`` may be injected for tests."""

    def __init__(self, model: Any = None, processor: Any = None,
                 tokenize: Callable[[list[str]], dict] | None = None,
                 preprocess: Callable[[np.ndarray], dict] | None = None,
                 device: str | None = None):
        import torch

        self.torch = torch
        self.device = device or select_device()
        if model is None:
            check_ram(1500)
            try:
                from transformers import CLIPModel, CLIPProcessor

                kw = settings.clip_load_kwargs
                processor = CLIPProcessor.from_pretrained(settings.clip_hf_model_id, cache_dir=kw["cache_dir"],
                                                          revision=kw.get("revision"))
                model = CLIPModel.from_pretrained(settings.clip_hf_model_id, **kw)
            except Exception as exc:
                raise ModelUnavailableError(
                    f"Could not load CLIP '{settings.clip_hf_model_id}': {exc}. "
                    "Run scripts/download_models.py --clip (needs huggingface.co access).",
                ) from exc
        self.processor = processor
        self._tokenize = tokenize or (lambda texts: processor(text=texts, return_tensors="pt", padding=True))
        self._preprocess = preprocess or (lambda img: processor(images=img, return_tensors="pt"))
        self.dtype = torch.float16 if self.device == "cuda" else torch.float32
        self.model = model.eval().to(self.device, dtype=self.dtype)
        self._text_cache: dict[str, Any] = {}

    # --- encoder hooks (overridden by the open_clip backend) ---------------------------------
    def _encode_text(self, texts: list[str]):
        tok = {k: v.to(self.device) for k, v in self._tokenize(texts).items()}
        e = self.model.get_text_features(**tok)
        return e if isinstance(e, self.torch.Tensor) else e.pooler_output

    def _encode_image(self, rgb: np.ndarray):
        pix = {k: v.to(self.device, dtype=self.dtype) for k, v in self._preprocess(rgb).items()}
        e = self.model.get_image_features(**pix)
        return e if isinstance(e, self.torch.Tensor) else e.pooler_output

    def _logit_scale(self) -> float:
        return float(self.model.logit_scale.exp()) if hasattr(self.model, "logit_scale") else 100.0

    def _text_embeddings(self, group: str):
        if group in self._text_cache:
            return self._text_cache[group]
        torch = self.torch
        labels = list(PROMPT_SETS[group])
        embs = []
        with torch.inference_mode():
            for label in labels:
                e = self._encode_text(PROMPT_SETS[group][label])
                e = e / e.norm(dim=-1, keepdim=True)
                embs.append(e.mean(0))
        t = torch.stack(embs)
        t = t / t.norm(dim=-1, keepdim=True)
        self._text_cache[group] = (labels, t)
        return labels, t

    def _move_to_cpu(self) -> None:
        self.device, self.dtype = "cpu", self.torch.float32
        self.model = self.model.to("cpu", dtype=self.dtype)
        self._text_cache.clear()
        free_gpu_memory()

    def classify(self, rgb: np.ndarray) -> dict[str, Any]:
        torch = self.torch
        with gpu_job("clip_classify") as stats:
            try:
                out = self._run(rgb)
            except torch.cuda.OutOfMemoryError:
                self._move_to_cpu()
                stats["fallback"] = "cuda_oom_to_cpu"
                out = self._run(rgb)
        out["device"] = self.device
        out["precision"] = str(self.dtype).replace("torch.", "")
        out["perf"] = stats
        if settings.unload_after_inference:
            model_cache.unload("clip")
        return out

    def _run(self, rgb: np.ndarray) -> dict[str, Any]:
        torch = self.torch
        with torch.inference_mode():
            img = self._encode_image(rgb)
            img = img / img.norm(dim=-1, keepdim=True)
            scale = self._logit_scale()
            results: dict[str, list] = {}
            for group in PROMPT_SETS:
                labels, txt = self._text_embeddings(group)
                probs = (scale * img.float() @ txt.float().T).softmax(-1)[0].cpu().numpy()
                order = np.argsort(-probs)
                results[group] = [{"label": labels[i], "confidence": round(float(probs[i]), 3)} for i in order[:3]]
        attrs = {g: {"label": r[0]["label"], "confidence": r[0]["confidence"], "method": "clip_zero_shot"}
                 for g, r in results.items() if g != "category"}
        return {
            "backend": f"clip_zero_shot:{settings.clip_hf_model_id}",
            "predictions": [{"category": r["label"], "confidence": r["confidence"]} for r in results["category"]],
            "attributes": attrs,
            "attribute_candidates": {g: r for g, r in results.items() if g != "category"},
        }

    def close(self) -> None:
        self.model = None
        self._text_cache.clear()


def openclip_files_present(model_id: str) -> bool:
    from ..shared.config import OPENCLIP_MODELS

    spec = OPENCLIP_MODELS[model_id]
    folder = settings.models_dir / spec["dir"]
    return all((folder / f).is_file() for _, _, f, _ in spec["files"])


def resolve_clip_model() -> str:
    """The zero-shot model to use.

    An explicit WOOBI_AI_CLIP_MODEL wins. With "auto" (default): Marqo-FashionSigLIP when a CUDA GPU is
    available and its files are downloaded, otherwise CLIP ViT-B/32 (2.6x faster than Marqo on CPU).
    """
    from ..shared.config import DEFAULT_CLIP_MODEL, DEFAULT_GPU_CLIP_MODEL

    if settings.clip_model_id != "auto":
        return settings.clip_model_id
    import torch

    if torch.cuda.is_available() and openclip_files_present(DEFAULT_GPU_CLIP_MODEL):
        return DEFAULT_GPU_CLIP_MODEL
    return DEFAULT_CLIP_MODEL


def get_clip_classifier() -> ClipFashionClassifier:
    """The cached zero-shot classifier for resolve_clip_model(): open_clip (Marqo) or transformers CLIP."""
    from ..shared.config import OPENCLIP_MODELS

    model_id = resolve_clip_model()
    if model_id in OPENCLIP_MODELS:
        from .openclip_backend import OpenClipFashionClassifier

        return model_cache.get("clip", lambda: OpenClipFashionClassifier(model_id=model_id))
    return model_cache.get("clip", ClipFashionClassifier)
