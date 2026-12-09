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

DEFAULT_CLIP_MODEL = "openai/clip-vit-base-patch32"   # CPU-only fallback (transformers CLIP)
DEFAULT_GPU_CLIP_MODEL = "Marqo/marqo-fashionSigLIP"   # default when CUDA is available and it is downloaded
# refs/pr/66 of openai/clip-vit-base-patch32: HF's safetensors conversion; all other files identical to main
# (verified 2026-12-07 by comparing blob ids of both revisions).
DEFAULT_CLIP_SAFETENSORS_REVISION = "c237dc49a33fc61debc9276459120b7eac67e7ef"

# open_clip zero-shot models selectable with WOOBI_AI_CLIP_MODEL. Each is assembled into one local folder
# (open_clip 'local-dir:' layout) from pinned files: (repo, revision, filename, size in bytes).
# Only safetensors weights are fetched (the repos also hold .bin and ONNX copies, ~4.9 GB in total).
OPENCLIP_MODELS: dict[str, dict] = {
    "Marqo/marqo-fashionSigLIP": {  # Apache-2.0; fine-tuned from ViT-B-16-SigLIP (webli), Apache-2.0
        "dir": "openclip/marqo-fashionSigLIP",
        "logit_scale": 100.0,  # as in the model card's zero-shot example
        "files": [
            ("Marqo/marqo-fashionSigLIP", "c56244cc94f92419e8369fa71efdaf403b124ce8", "open_clip_config.json", 881),
            ("Marqo/marqo-fashionSigLIP", "c56244cc94f92419e8369fa71efdaf403b124ce8", "open_clip_model.safetensors", 812_658_408),
            # text_cfg.hf_tokenizer_name = timm/ViT-B-16-SigLIP; local-dir loads the tokenizer from the same folder
            ("timm/ViT-B-16-SigLIP", "41f575766f40e752fdd1383e9565b7f02388c1c4", "tokenizer.json", 2_422_934),
            ("timm/ViT-B-16-SigLIP", "41f575766f40e752fdd1383e9565b7f02388c1c4", "tokenizer_config.json", 20_608),
            ("timm/ViT-B-16-SigLIP", "41f575766f40e752fdd1383e9565b7f02388c1c4", "special_tokens_map.json", 2_200),
        ],
    },
}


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
    # Zero-shot model. "auto" (default) = Marqo-FashionSigLIP when CUDA is available and its files are
    # downloaded, else CLIP ViT-B/32. Resolved in clip_backend.resolve_clip_model() (config never imports torch).
    clip_model_id: str = field(default_factory=lambda: os.environ.get("WOOBI_AI_CLIP_MODEL", "auto"))
    # Hugging Face revision to load. Empty = the repo's default branch.
    clip_revision: str = field(default_factory=lambda: os.environ.get("WOOBI_AI_CLIP_REVISION", ""))
    # Neckline is unreliable with both zero-shot models: the API shows it only above this confidence.
    neckline_min_confidence: float = field(default_factory=lambda: float(os.environ.get("WOOBI_AI_NECKLINE_MIN_CONFIDENCE", "0.6")))

    @property
    def clip_hf_model_id(self) -> str:
        """The transformers CLIP model id: the configured one unless it is 'auto' or an open_clip model."""
        if self.clip_model_id == "auto" or self.clip_model_id in OPENCLIP_MODELS:
            return DEFAULT_CLIP_MODEL
        return self.clip_model_id

    @property
    def clip_load_kwargs(self) -> dict:
        """Keyword arguments for transformers' from_pretrained for the configured CLIP model.

        openai/clip-vit-base-patch32's main branch only has pytorch_model.bin (pickle). Its safetensors
        weights live in HF's auto-conversion commit, so the default model is pinned to that commit and
        loaded with use_safetensors=True: one ~577 MB download instead of .bin + .safetensors (~1.16 GB).
        """
        revision = self.clip_revision or (DEFAULT_CLIP_SAFETENSORS_REVISION if self.clip_hf_model_id == DEFAULT_CLIP_MODEL else None)
        kw: dict = {"cache_dir": str(self.models_dir / "hf"), "use_safetensors": True}
        if revision:
            kw["revision"] = revision
        return kw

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
