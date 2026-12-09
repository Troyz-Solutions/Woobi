"""Outfit analysis on a photo of a person: pose + clothes mask -> garment geometry.

Sleeve and leg length are measured, not guessed: points are sampled along each
limb (shoulder->elbow->wrist, hip->knee->ankle) and checked against the clothes
mask. Commercially-safe (MediaPipe Apache-2.0 models + OpenCV).
"""
from __future__ import annotations

from typing import Any

import numpy as np

from ..garment_segmentation.segmenter import segment_garment
from ..pose_estimation.estimator import estimate_pose
from ..shared.image_io import ImageInput, load_rgb
from .color import dominant_colours
from .pattern import detect_pattern


def _coverage(mask: np.ndarray, kp: dict, chain: list[str], n: int = 24, min_vis: float = 0.5) -> list[float] | None:
    """Fraction of sampled points inside the mask, per limb segment."""
    if any(kp[c]["visibility"] < min_vis for c in chain):
        return None
    h, w = mask.shape
    r = max(2, int(min(h, w) * 0.006))  # tolerate thin sleeves / small misalignment
    out = []
    for a, b in zip(chain, chain[1:]):
        pa, pb = np.array([kp[a]["x"], kp[a]["y"]]), np.array([kp[b]["x"], kp[b]["y"]])
        hits = 0
        for t in np.linspace(0.1, 0.85, n):  # stop before the wrist/ankle: cuffs end there
            x, y = (pa + (pb - pa) * t).astype(int)
            y0, y1, x0, x1 = max(0, y - r), min(h, y + r + 1), max(0, x - r), min(w, x + r + 1)
            if y0 < y1 and x0 < x1 and (mask[y0:y1, x0:x1] > 0).mean() > 0.5:
                hits += 1
        out.append(hits / n)
    return out


def sleeve_label(cov: list[float] | None) -> str | None:
    if cov is None:
        return None
    upper, fore = cov
    if upper < 0.25:
        return "sleeveless"
    if fore < 0.3:
        return "short sleeve"
    if fore < 0.75:
        return "three-quarter sleeve"
    return "long sleeve"


def leg_label(cov: list[float] | None) -> str | None:
    if cov is None:
        return None
    thigh, shin = cov
    if thigh < 0.25:
        return "bare legs / very short"
    if shin < 0.25:
        return "shorts or above-knee"
    if shin < 0.75:
        return "midi / cropped"
    return "full length"


def analyze_outfit(source: ImageInput) -> dict[str, Any]:
    rgb = load_rgb(source)
    pose = estimate_pose(rgb, return_visualization=False)
    if not pose["person_found"]:
        return {"person_found": False}
    kp = pose["_kp"]
    seg = segment_garment(rgb, mode="person", pose_landmarks=pose, return_images=False)
    mask = seg["_mask"]
    arms = {s: _coverage(mask, kp, [f"{s}_shoulder", f"{s}_elbow", f"{s}_wrist"]) for s in ("left", "right")}
    legs = {s: _coverage(mask, kp, [f"{s}_hip", f"{s}_knee", f"{s}_ankle"]) for s in ("left", "right")}
    labels = [sleeve_label(c) for c in arms.values() if c is not None]
    order = ["sleeveless", "short sleeve", "three-quarter sleeve", "long sleeve"]
    sleeve = max(labels, key=order.index) if labels else None  # occlusion only ever hides fabric
    # arms folded across the torso: wrists inside the shoulder span -> sleeve estimate is unreliable
    lx, rx = kp["left_shoulder"]["x"], kp["right_shoulder"]["x"]
    lo, hi = min(lx, rx), max(lx, rx)
    arms_crossed = all(lo < kp[f"{s}_wrist"]["x"] < hi for s in ("left", "right"))
    legwear = next((leg_label(c) for c in legs.values() if c is not None), None)
    regions = seg.get("_regions") or {}
    garments = {}
    for name, rmask in regions.items():
        if rmask.sum() == 0:
            continue
        garments[name] = {
            "colours": dominant_colours(rgb, rmask, k=3),
            "pattern_heuristic": detect_pattern(rgb, rmask),
            "area_ratio": round(float((rmask > 0).mean()), 4),
        }
    return {
        "person_found": True,
        "sleeve_length": sleeve,
        "sleeve_confidence": "low (arms cross the torso)" if arms_crossed else "normal",
        "leg_coverage": legwear,
        "limb_coverage": {"arms": arms, "legs": legs},
        "garments": garments,
        "method": "pose_landmarks + mediapipe clothes mask (geometric)",
    }
