"""Local FastAPI service for Woobi AI.

Run (binds to localhost only; images never leave the machine):

    python -m woobi_ai.api           # http://127.0.0.1:8765/docs

Responses use the same envelope as modules/backend/api/ApiContract.js:
    {"success": true, "data": {...}}  |  {"success": false, "error": "...", "details": {...}}
"""
from __future__ import annotations

import asyncio
import logging
import time
from pathlib import Path
from typing import Any

from fastapi import FastAPI, File, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError

from .. import __version__
from ..shared.config import settings
from ..shared.errors import InvalidImageError, PayloadTooLargeError, WoobiAIError
from ..shared.hardware import memory_snapshot, system_report
from ..shared.models import MEDIAPIPE_MODELS, model_cache

log = logging.getLogger("woobi_ai.api")

app = FastAPI(
    title="Woobi AI (local)",
    version=__version__,
    description="Local, zero-cloud AI services for the Woobi virtual wardrobe.",
)
# Woobi's own dev server (server.js) and Vite-style dev ports only.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# One model call at a time: keeps peak RAM/VRAM predictable on a 16 GB / 4 GB laptop.
_INFER_LOCK = asyncio.Semaphore(1)


def ok(data: Any) -> dict:
    return {"success": True, "data": data}


def _public(result: dict) -> dict:
    """Drop internal numpy payloads (keys starting with '_')."""
    return {k: v for k, v in result.items() if not k.startswith("_")}


@app.exception_handler(WoobiAIError)
async def _woobi_error(_: Request, exc: WoobiAIError):
    return JSONResponse(status_code=exc.status_code,
                        content={"success": False, "error": exc.code, "message": exc.message, "details": exc.details})


@app.exception_handler(RequestValidationError)
async def _validation_error(_: Request, exc: RequestValidationError):
    return JSONResponse(status_code=400, content={"success": False, "error": "bad_request",
                                                  "message": "Invalid request", "details": {"errors": exc.errors()}})


@app.exception_handler(Exception)
async def _unhandled(_: Request, exc: Exception):  # pragma: no cover - safety net
    log.exception("unhandled error")
    msg = str(exc)
    code = "gpu_out_of_memory" if "out of memory" in msg.lower() else "internal_error"
    return JSONResponse(status_code=500, content={"success": False, "error": code, "message": msg, "details": {}})


async def _read_upload(file: UploadFile) -> bytes:
    limit = settings.max_upload_mb * 2**20
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise PayloadTooLargeError(f"Upload exceeds {settings.max_upload_mb} MB.")
    if not data:
        raise InvalidImageError("Empty upload.")
    return data


async def _run(fn, *args, **kwargs) -> tuple[Any, dict]:
    async with _INFER_LOCK:
        t0 = time.perf_counter()
        result = await asyncio.to_thread(fn, *args, **kwargs)
        perf = {"elapsed_ms": round((time.perf_counter() - t0) * 1000, 1),
                "process_rss_mb": memory_snapshot().process_rss_mb}
        return result, perf


@app.get("/api/ai/health")
def health():
    models = {k: m.path.is_file() for k, m in MEDIAPIPE_MODELS.items()}
    return ok({"status": "ok" if all(models.values()) else "degraded", "version": __version__,
               "models_present": models, "models_loaded": model_cache.loaded()})


@app.get("/api/ai/system")
def system():
    return ok(system_report())


@app.post("/api/ai/fashion/classify")
async def fashion_classify(
    file: UploadFile = File(...),
    backend: str = Query("mediapipe", pattern="^(mediapipe|clip)$"),
    attributes: bool = Query(True),
):
    from ..fashion_intelligence.classifier import classify

    data = await _read_upload(file)
    result, perf = await _run(classify, data, backend=backend, with_attributes=attributes)
    return ok({**_public(result), "perf": perf})


@app.post("/api/ai/fashion/analyze-outfit")
async def fashion_analyze_outfit(file: UploadFile = File(...)):
    from ..fashion_intelligence.outfit import analyze_outfit

    data = await _read_upload(file)
    result, perf = await _run(analyze_outfit, data)
    return ok({**result, "perf": perf})


@app.post("/api/ai/fashion/segment")
async def fashion_segment(
    file: UploadFile = File(...),
    mode: str = Query("auto", pattern="^(auto|person|product)$"),
    images: bool = Query(True, description="include base64 PNG mask and cutout"),
    split_by_pose: bool = Query(False, description="split clothes into upper/lower body using pose"),
):
    from ..garment_segmentation.segmenter import segment_garment
    from ..pose_estimation.estimator import estimate_pose

    data = await _read_upload(file)

    def work():
        pose = estimate_pose(data, return_visualization=False) if split_by_pose else None
        return segment_garment(data, mode=mode, pose_landmarks=pose if pose and pose["person_found"] else None,
                               return_images=images)

    result, perf = await _run(work)
    return ok({**_public(result), "perf": perf})


@app.post("/api/ai/pose/estimate")
async def pose_estimate(
    file: UploadFile = File(...),
    visualization: bool = Query(True),
    mannequin: bool = Query(False, description="also return Woobi mannequin bone directions"),
):
    from ..pose_estimation.estimator import estimate_pose
    from ..three_d_intelligence.glb import pose_to_mannequin

    data = await _read_upload(file)
    result, perf = await _run(estimate_pose, data, return_visualization=visualization)
    out = _public(result)
    if mannequin and result.get("person_found"):
        out["mannequin"] = pose_to_mannequin(result["keypoints"])
    return ok({**out, "perf": perf})


@app.post("/api/ai/tryon/parse")
async def tryon_parse(file: UploadFile = File(...)):
    """FASHN-format 18-label human-parsing map from Apache-2.0 MediaPipe models.

    Used by services/fashn-vton (fashn_vton.remote_parser) instead of FASHN's non-commercial parser.
    The PNG holds one uint8 label id per pixel (ids as in fashn_vton.labels), at the processed image size
    (longest side <= WOOBI_AI_MAX_SIDE); callers resize it to their image with nearest-neighbour.
    """
    from ..shared.image_io import encode_png_b64, load_rgb
    from ..virtual_tryon.mediapipe_human_parser import FASHN_LABELS, parse

    data = await _read_upload(file)
    result, perf = await _run(lambda d: parse(load_rgb(d)), data)
    labels = result["labels"]
    return ok({"labels_png_b64": encode_png_b64(labels), "width": int(labels.shape[1]), "height": int(labels.shape[0]),
               "label_names": FASHN_LABELS, "person_found": result["person_found"],
               "mean_core_visibility": result["mean_core_visibility"], "perf": perf})


@app.get("/api/ai/tryon/feasibility")
def tryon_feasibility():
    from ..virtual_tryon.feasibility import feasibility

    return ok(feasibility())


@app.post("/api/ai/tryon/generate")
async def tryon_generate(person: UploadFile = File(...), garment: UploadFile = File(...)):
    from ..virtual_tryon.feasibility import generate

    await _read_upload(person), await _read_upload(garment)
    return ok(generate())  # raises NotSupportedError -> 501 with feasibility details


@app.get("/api/ai/3d/inspect")
def inspect_3d(name: str = Query(..., description="GLB filename inside the Woobi repo root")):
    """Inspect a GLB that already ships with Woobi (read-only, repo root only)."""
    from ..three_d_intelligence.glb import inspect_glb

    repo_root = Path(__file__).resolve().parents[5]
    target = (repo_root / name).resolve()
    if target.parent != repo_root or target.suffix.lower() != ".glb" or not target.is_file():
        raise InvalidImageError("Provide the filename of a .glb in the Woobi repository root.")
    return ok(inspect_glb(target))


@app.post("/api/ai/models/unload")
def unload_models():
    return ok({"unloaded": model_cache.unload(), "memory": memory_snapshot().as_dict()})
