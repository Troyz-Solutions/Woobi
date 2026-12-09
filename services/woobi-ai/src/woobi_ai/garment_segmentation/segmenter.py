"""Garment segmentation.

Two commercially-safe backends:

* ``person``  — MediaPipe *selfie_multiclass_256x256* (Apache-2.0). Separates a
  photographed person into background / hair / body-skin / face-skin / clothes /
  others. When pose landmarks are available the clothes mask is split at the hip
  line into upper-body and lower-body garments (an approximation: a dress is
  reported as one continuous region crossing the hips).
* ``product`` — OpenCV GrabCut for flat-lay / packshot images on a plain
  background. No weights, runs on CPU in well under a second at 512 px.

Both run on CPU (MediaPipe's Python GPU delegate is not available on Windows).
"""
from __future__ import annotations

from typing import Any

import cv2
import numpy as np

from ..shared.errors import InvalidImageError
from ..shared.image_io import ImageInput, encode_png_b64, load_rgb
from ..shared.models import ensure_model, model_cache

PERSON_CLASSES = ["background", "hair", "body_skin", "face_skin", "clothes", "others"]
CLOTHES = 4


def _segmenter():
    def build():
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision

        opts = vision.ImageSegmenterOptions(
            base_options=BaseOptions(model_asset_path=str(ensure_model("segmenter_multiclass"))),
            output_category_mask=True,
            output_confidence_masks=False,
        )
        return vision.ImageSegmenter.create_from_options(opts), mp
    return model_cache.get("segmenter_multiclass", build)


def person_parse(rgb: np.ndarray) -> np.ndarray:
    """Return an HxW uint8 category map (indices into PERSON_CLASSES)."""
    seg, mp = _segmenter()
    result = seg.segment(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb)))
    cat = result.category_mask.numpy_view().copy().astype(np.uint8)
    return cat.reshape(cat.shape[0], cat.shape[1])  # MediaPipe may return HxWx1


def product_mask(rgb: np.ndarray, iterations: int = 5) -> np.ndarray:
    """GrabCut foreground mask for a single garment on a plain background."""
    h, w = rgb.shape[:2]
    work = rgb
    scale = 1.0
    if max(h, w) > 512:  # GrabCut cost grows with pixel count
        scale = 512 / max(h, w)
        work = cv2.resize(rgb, (round(w * scale), round(h * scale)), interpolation=cv2.INTER_AREA)
    wh, ww = work.shape[:2]
    bgr = cv2.cvtColor(work, cv2.COLOR_RGB2BGR)
    # seed: pixels that differ strongly from the border colour are probable foreground
    border = np.concatenate([work[0], work[-1], work[:, 0], work[:, -1]]).astype(np.float32)
    bg_colour = np.median(border, axis=0)
    diff = np.linalg.norm(work.astype(np.float32) - bg_colour, axis=2)
    mask = np.full((wh, ww), cv2.GC_PR_BGD, np.uint8)
    mask[diff > 35] = cv2.GC_PR_FGD
    mask[diff > 80] = cv2.GC_FGD
    m = max(2, min(wh, ww) // 50)
    mask[:m, :] = mask[-m:, :] = cv2.GC_BGD
    mask[:, :m] = mask[:, -m:] = cv2.GC_BGD
    if not (mask == cv2.GC_FGD).any() and not (mask == cv2.GC_PR_FGD).any():
        raise InvalidImageError("No foreground found; is the garment on a plain background?")
    bgd, fgd = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(bgr, mask, None, bgd, fgd, iterations, cv2.GC_INIT_WITH_MASK)
    fg = np.isin(mask, (cv2.GC_FGD, cv2.GC_PR_FGD)).astype(np.uint8) * 255
    fg = _keep_largest(fg)
    if scale != 1.0:
        fg = cv2.resize(fg, (w, h), interpolation=cv2.INTER_NEAREST)
    return fg


def _keep_largest(mask: np.ndarray) -> np.ndarray:
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    if n <= 1:
        return mask
    largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
    out = (labels == largest).astype(np.uint8) * 255
    # fill holes
    contours, _ = cv2.findContours(out, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    cv2.drawContours(out, contours, -1, 255, thickness=cv2.FILLED)
    return out


def describe_mask(mask: np.ndarray, max_points: int = 200) -> dict[str, Any] | None:
    """Bounding box, area and a simplified outer contour (for the 3D studio / UI overlays)."""
    binary = (mask > 0).astype(np.uint8)
    if binary.sum() == 0:
        return None
    contours, _ = cv2.findContours(binary, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    c = max(contours, key=cv2.contourArea)
    eps = 0.002 * cv2.arcLength(c, True)
    poly = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
    while len(poly) > max_points:
        eps *= 1.5
        poly = cv2.approxPolyDP(c, eps, True).reshape(-1, 2)
    x, y, w, h = cv2.boundingRect(c)
    return {
        "bbox": {"x": int(x), "y": int(y), "width": int(w), "height": int(h)},
        "area_px": int(binary.sum()),
        "area_ratio": round(float(binary.mean()), 4),
        "contour": poly.astype(int).tolist(),
    }


def looks_like_person(category: np.ndarray) -> bool:
    skin_hair = np.isin(category, (1, 2, 3)).mean()
    return bool(skin_hair > 0.01)


def segment_garment(
    source: ImageInput,
    mode: str = "auto",
    pose_landmarks: dict | None = None,
    return_images: bool = True,
) -> dict[str, Any]:
    """Segment clothing. mode: "auto" | "person" | "product"."""
    if mode not in {"auto", "person", "product"}:
        raise InvalidImageError(f"Unknown mode '{mode}'. Use auto, person or product.")
    rgb = load_rgb(source)
    h, w = rgb.shape[:2]
    regions: dict[str, Any] = {}
    category = None
    used = mode
    if mode in {"auto", "person"}:
        category = person_parse(rgb)
        if mode == "auto":
            used = "person" if looks_like_person(category) else "product"
    if used == "person":
        assert category is not None
        mask = (category == CLOTHES).astype(np.uint8) * 255
        class_share = {name: round(float((category == i).mean()), 4) for i, name in enumerate(PERSON_CLASSES)}
        if pose_landmarks:
            regions = split_upper_lower(mask, pose_landmarks, w, h)
    else:
        mask = product_mask(rgb)
        class_share = None
    info = describe_mask(mask)
    result: dict[str, Any] = {
        "mode": used,
        "backend": "mediapipe_selfie_multiclass" if used == "person" else "opencv_grabcut",
        "image_size": {"width": w, "height": h},
        "garment_found": info is not None,
        "garment": info,
        "class_share": class_share,
        "regions": {k: describe_mask(v) for k, v in regions.items()} if regions else None,
    }
    if return_images:
        cutout = np.dstack([rgb, mask])
        result["mask_png_b64"] = encode_png_b64(mask)
        result["cutout_png_b64"] = encode_png_b64(cutout)
    result["_mask"] = mask  # internal; stripped by the API layer
    result["_rgb"] = rgb
    if regions:
        result["_regions"] = regions
    return result


def split_upper_lower(mask: np.ndarray, landmarks: dict, w: int, h: int) -> dict[str, np.ndarray]:
    """Split a clothes mask at the hip line using pose landmarks (pixel coords)."""
    pts = {p["name"]: p for p in landmarks.get("keypoints", [])}
    try:
        hip_y = int((pts["left_hip"]["y"] + pts["right_hip"]["y"]) / 2)
    except KeyError:
        return {}
    upper = mask.copy()
    upper[hip_y:, :] = 0
    lower = mask.copy()
    lower[:hip_y, :] = 0
    return {"upper_body": upper, "lower_body": lower}
