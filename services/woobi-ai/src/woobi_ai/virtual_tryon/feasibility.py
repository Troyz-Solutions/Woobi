"""Virtual try-on: feasibility on the target laptop and a guarded entry point.

No diffusion try-on model is executed by this package. The evaluation lives in
MODEL_CATALOG.md / reports; this module encodes it so the API can answer
honestly, and checks the live machine before anything heavy is attempted.
"""
from __future__ import annotations

from typing import Any

from ..shared.errors import NotSupportedError
from ..shared.hardware import memory_snapshot

# Figures marked "unverified" could not be checked from the build environment
# (huggingface.co was unreachable) and must be measured on the laptop.
CANDIDATES: list[dict[str, Any]] = [
    {
        "name": "FASHN VTON v1.5",
        "source": "github.com/fashn-AI/fashn-vton-1.5 (already vendored in services/fashn-vton)",
        "licence": "Apache-2.0 per vendored README (weights card not re-verified)",
        "commercial_use": "Apache-2.0 model; Woobi sidecar uses the Apache-2.0 MediaPipe parser "
                          "(/api/ai/tryon/parse) instead of fashn-human-parser (non-commercial). Legal review pending",
        "weights_size": "~2 GB (README) + ~244 MB human parser",
        "precision": "bf16 on Ampere (RTX 3050 is Ampere, sm_86)",
        "fits_4gb_vram": "uncertain — weights alone ~2 GB in bf16; activations at 768 px likely exceed 4 GB. "
                         "Try 512 px + sequential CPU offload; expect tens of seconds per image.",
        "verdict": "best commercial candidate; must be benchmarked on the laptop before use",
    },
    {
        "name": "CatVTON",
        "licence": "CC BY-NC-SA 4.0 (from memory; repo URL returned 404 during audit)",
        "commercial_use": "NO",
        "fits_4gb_vram": "authors advertise <8 GB at 1024x768; not 4 GB",
        "verdict": "excluded (non-commercial)",
    },
    {
        "name": "IDM-VTON",
        "licence": "CC BY-NC-SA 4.0 (verified on GitHub)",
        "commercial_use": "NO",
        "fits_4gb_vram": "no — SDXL-based, needs 16 GB+",
        "verdict": "excluded (non-commercial, too large)",
    },
    {
        "name": "OOTDiffusion",
        "licence": "CC BY-NC-SA 4.0 weights (from memory, unverified)",
        "commercial_use": "NO",
        "fits_4gb_vram": "no — SD1.5 UNets x2, ~8 GB+",
        "verdict": "excluded",
    },
    {
        "name": "Geometric 2D overlay (Woobi-built)",
        "source": "this package: pose keypoints + garment cutout + affine/TPS warp",
        "licence": "Woobi-owned",
        "commercial_use": "yes",
        "fits_4gb_vram": "CPU only, <200 MB RAM",
        "verdict": "recommended interim preview; not photorealistic",
    },
]

MIN_VRAM_MB_FOR_DIFFUSION_TRYON = 6000


def feasibility() -> dict[str, Any]:
    snap = memory_snapshot()
    vram = snap.vram_total_mb
    return {
        "local_photoreal_tryon_supported": bool(vram and vram >= MIN_VRAM_MB_FOR_DIFFUSION_TRYON),
        "dedicated_vram_mb": vram,
        "ram_available_mb": snap.ram_available_mb,
        "required_vram_mb_estimate": MIN_VRAM_MB_FOR_DIFFUSION_TRYON,
        "candidates": CANDIDATES,
        "recommendation": (
            "Use pose + segmentation outputs for a 2D overlay preview locally. Benchmark FASHN VTON v1.5 at 512 px "
            "with CPU offload on the RTX 3050 before promising try-on; production-quality try-on likely needs "
            "a >=8 GB GPU, which is a paid/external resource and requires owner approval."
        ),
    }


def generate(*_: Any, **__: Any) -> dict[str, Any]:
    raise NotSupportedError(
        "Photorealistic try-on is not enabled in the local Woobi AI service: no commercially-cleared model "
        "has been benchmarked within 4 GB VRAM yet. See /api/ai/tryon/feasibility.",
        feasibility(),
    )
