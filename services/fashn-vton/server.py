#!/usr/bin/env python3
"""
Woobi x FASHN VTON v1.5 Inference Sidecar (FastAPI + Uvicorn)
Provides local GPU/CPU execution for photorealistic pixel-space virtual try-on.
"""

import base64
import io
import os
import sys
import threading
import time
import urllib.request
from pathlib import Path
from typing import Literal, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent
SRC_DIR = BASE_DIR / "src"
if str(SRC_DIR) not in sys.path:
    sys.path.insert(0, str(SRC_DIR))

WEIGHTS_DIR = Path(os.environ.get("FASHN_VTON_WEIGHTS_DIR", str(BASE_DIR / "weights"))).resolve()
DEVICE = os.environ.get("FASHN_VTON_DEVICE") or None
# Human parser: "woobi-ai" (default, Apache-2.0 MediaPipe stand-in served by services/woobi-ai) or
# "fashn" (FASHN's own parser: NVIDIA SegFormer licence, research/evaluation only, needs [research] extra).
HUMAN_PARSER = os.environ.get("FASHN_VTON_HUMAN_PARSER", "woobi-ai").strip().lower()

app = FastAPI(title="Woobi FASHN VTON v1.5 Inference Service", version="1.5.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_pipeline = None
_pipeline_lock = threading.Lock()


def _check_weights() -> dict:
    tryon_weights = WEIGHTS_DIR / "model.safetensors"
    dwpose_yolox = WEIGHTS_DIR / "dwpose" / "yolox_l.onnx"
    dwpose_pose = WEIGHTS_DIR / "dwpose" / "dw-ll_ucoco_384.onnx"
    missing = [
        str(p)
        for p in (tryon_weights, dwpose_yolox, dwpose_pose)
        if not p.exists()
    ]
    return {
        "weights_dir": str(WEIGHTS_DIR),
        "weights_ready": len(missing) == 0,
        "missing_weights": missing,
    }


def _get_pipeline():
    global _pipeline
    if _pipeline is not None:
        return _pipeline
    with _pipeline_lock:
        if _pipeline is not None:
            return _pipeline
        status = _check_weights()
        if not status["weights_ready"]:
            raise FileNotFoundError(
                "FASHN VTON v1.5 weights not downloaded yet. Missing: "
                + ", ".join(status["missing_weights"])
                + f". Run: python services/fashn-vton/scripts/download_weights.py --weights-dir {WEIGHTS_DIR}"
            )
        from fashn_vton import TryOnPipeline

        _pipeline = TryOnPipeline(weights_dir=str(WEIGHTS_DIR), device=DEVICE, human_parser=_make_human_parser())
        return _pipeline


def _make_human_parser():
    if HUMAN_PARSER == "fashn":
        return None  # pipeline lazily loads FashnHumanParser (non-commercial; research only)
    from fashn_vton.remote_parser import WoobiAiHumanParser

    return WoobiAiHumanParser()


def _decode_image(source: str) -> Image.Image:
    if not source or not isinstance(source, str):
        raise ValueError("Image source string is required")
    trimmed = source.strip()
    if trimmed.startswith("data:"):
        header, _, b64_part = trimmed.partition(",")
        if not b64_part:
            raise ValueError("Invalid Data URL image")
        raw = base64.b64decode(b64_part)
        return Image.open(io.BytesIO(raw)).convert("RGB")
    if trimmed.startswith("http://") or trimmed.startswith("https://"):
        req = urllib.request.Request(trimmed, headers={"User-Agent": "Woobi-FashnVton/1.5"})
        with urllib.request.urlopen(req, timeout=20) as resp:
            return Image.open(io.BytesIO(resp.read())).convert("RGB")
    candidate = Path(trimmed)
    if candidate.exists() and candidate.is_file():
        return Image.open(candidate).convert("RGB")
    # Fallback raw base64
    raw = base64.b64decode(trimmed)
    return Image.open(io.BytesIO(raw)).convert("RGB")


def _encode_png_data_url(img: Image.Image) -> str:
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


class TryOnRequest(BaseModel):
    person_image: str
    garment_image: str
    category: Literal["tops", "bottoms", "one-pieces"] = "tops"
    garment_photo_type: Literal["model", "flat-lay"] = "flat-lay"
    num_samples: int = Field(default=1, ge=1, le=4)
    num_timesteps: int = Field(default=30, ge=10, le=50)
    guidance_scale: float = Field(default=1.5, ge=1.0, le=3.0)
    seed: int = 42
    segmentation_free: bool = True


def _human_parser_status() -> dict:
    if HUMAN_PARSER == "fashn":
        return {"licence": "NVIDIA SegFormer (non-commercial, research/evaluation only)"}
    from fashn_vton.remote_parser import WoobiAiHumanParser

    return {"licence": "Apache-2.0 (MediaPipe via Woobi AI)", **WoobiAiHumanParser().health()}


@app.get("/health")
def health():
    import torch

    weight_info = _check_weights()
    cuda_ok = bool(torch.cuda.is_available())
    dtype = "bfloat16" if (cuda_ok and torch.cuda.is_bf16_supported()) else "float32"
    return {
        "status": "UP",
        "engine": "fashn-vton-1.5",
        "device": DEVICE or ("cuda" if cuda_ok else "cpu"),
        "cuda_available": cuda_ok,
        "recommended_dtype": dtype,
        "model_loaded": _pipeline is not None,
        "human_parser": HUMAN_PARSER,
        "human_parser_status": _human_parser_status(),
        **weight_info,
    }


@app.post("/v1/tryon")
def run_tryon(req: TryOnRequest):
    t0 = time.perf_counter()
    try:
        person_pil = _decode_image(req.person_image)
        garment_pil = _decode_image(req.garment_image)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid input image: {exc}")

    try:
        pipeline = _get_pipeline()
    except FileNotFoundError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to load FASHN VTON pipeline: {exc}")

    try:
        out = pipeline(
            person_image=person_pil,
            garment_image=garment_pil,
            category=req.category,
            garment_photo_type=req.garment_photo_type,
            num_samples=req.num_samples,
            num_timesteps=req.num_timesteps,
            guidance_scale=req.guidance_scale,
            seed=req.seed,
            segmentation_free=req.segmentation_free,
        )
        encoded = [_encode_png_data_url(im) for im in out.images]
        elapsed_ms = int((time.perf_counter() - t0) * 1000)
        return {
            "success": True,
            "engine": "fashn-vton-1.5",
            "provider": "local-python",
            "device": str(pipeline.device),
            "elapsed_ms": elapsed_ms,
            "primary_image": encoded[0] if encoded else None,
            "images": encoded,
            "params": {
                "category": req.category,
                "garment_photo_type": req.garment_photo_type,
                "num_timesteps": req.num_timesteps,
                "guidance_scale": req.guidance_scale,
                "seed": req.seed,
                "segmentation_free": req.segmentation_free,
            },
        }
    except Exception as exc:
        if type(exc).__name__ == "HumanParserUnavailable":
            raise HTTPException(status_code=503, detail=str(exc))
        raise HTTPException(status_code=500, detail=f"Inference error: {exc}")


if __name__ == "__main__":
    import uvicorn

    host = os.environ.get("FASHN_VTON_HOST", "127.0.0.1")
    port = int(os.environ.get("FASHN_VTON_PORT", "8001"))
    uvicorn.run(app, host=host, port=port)
