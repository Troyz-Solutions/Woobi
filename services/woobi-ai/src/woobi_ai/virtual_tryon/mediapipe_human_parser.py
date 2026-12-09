"""Commercially-licensed stand-in for FASHN's human parser (EXPERIMENT).

FASHN VTON's preprocessing expects an HxW map with FASHN's 18 labels (ids below). FASHN's own
parser (fashn-ai/fashn-human-parser) is under the NVIDIA SegFormer licence: research/evaluation only.
This module builds the same label map from Apache-2.0 MediaPipe models only:

* selfie_multiclass_256x256 -> background / hair / body_skin / face_skin / clothes / others
* Pose Landmarker lite       -> 33 keypoints, used to split those classes into FASHN parts:
    clothes   -> top (above the hip line) | pants (below) | feet (shoes, near the feet)
    body_skin -> arms | hands | torso | legs | feet  (nearest skeleton segment; inside torso polygon = torso)
    face_skin -> face, hair -> hair, others -> jewelry (an identity label, preserved by FASHN)

Known gaps vs FASHN's parser: no dress / skirt / belt / scarf / bag / hat / glasses classes (MediaPipe's
"clothes" is one class), 256 px model resolution (soft edges), and the hip-line split is approximate.
The label ids are defined here (identical numbering) so this module does not import fashn_human_parser.
"""
from __future__ import annotations

from typing import Any

import cv2
import numpy as np

FASHN_LABELS = ["background", "face", "hair", "top", "dress", "skirt", "pants", "belt", "bag", "hat",
                "scarf", "glasses", "arms", "hands", "legs", "feet", "torso", "jewelry"]
L = {name: i for i, name in enumerate(FASHN_LABELS)}

# MediaPipe selfie_multiclass classes (see garment_segmentation.segmenter.PERSON_CLASSES)
MP_BG, MP_HAIR, MP_BODY, MP_FACE, MP_CLOTHES, MP_OTHERS = range(6)

_SEGMENTS: dict[str, list[tuple[str, str]]] = {
    "arms": [("left_shoulder", "left_elbow"), ("left_elbow", "left_wrist"),
             ("right_shoulder", "right_elbow"), ("right_elbow", "right_wrist")],
    "hands": [("left_wrist", "left_index"), ("left_wrist", "left_pinky"), ("left_wrist", "left_thumb"),
              ("right_wrist", "right_index"), ("right_wrist", "right_pinky"), ("right_wrist", "right_thumb")],
    "legs": [("left_hip", "left_knee"), ("left_knee", "left_ankle"),
             ("right_hip", "right_knee"), ("right_knee", "right_ankle")],
    "feet": [("left_ankle", "left_heel"), ("left_heel", "left_foot_index"), ("left_ankle", "left_foot_index"),
             ("right_ankle", "right_heel"), ("right_heel", "right_foot_index"), ("right_ankle", "right_foot_index")],
    "torso": [("left_shoulder", "right_shoulder"), ("left_shoulder", "left_hip"), ("right_shoulder", "right_hip"),
              ("left_hip", "right_hip")],
}

# FASHN-style palette for visualisation only
_PALETTE = np.array([
    [0, 0, 0], [255, 200, 160], [90, 50, 20], [220, 40, 40], [200, 60, 200], [240, 140, 200], [40, 80, 220],
    [120, 120, 0], [0, 140, 140], [160, 100, 40], [255, 160, 0], [80, 80, 80], [255, 230, 120], [255, 120, 60],
    [120, 200, 255], [0, 180, 80], [255, 255, 0], [200, 200, 255]], dtype=np.uint8)


def _visible(kp: dict, name: str, min_vis: float) -> bool:
    return name in kp and kp[name].get("visibility", 0.0) >= min_vis


def _seg_distance(px: np.ndarray, a: np.ndarray, b: np.ndarray) -> np.ndarray:
    """Distance from points (N,2) to segment a-b."""
    ab = b - a
    denom = float(ab @ ab) or 1e-6
    t = np.clip(((px - a) @ ab) / denom, 0.0, 1.0)
    proj = a + t[:, None] * ab
    return np.linalg.norm(px - proj, axis=1)


def _nearest_part(px: np.ndarray, kp: dict, parts: list[str], min_vis: float) -> np.ndarray:
    """Index into ``parts`` of the nearest visible skeleton segment for each point (N,2)."""
    best = np.full(len(px), np.inf)
    label = np.zeros(len(px), dtype=np.int64)
    for i, part in enumerate(parts):
        for a, b in _SEGMENTS[part]:
            if _visible(kp, a, min_vis) and _visible(kp, b, min_vis):
                d = _seg_distance(px, np.array([kp[a]["x"], kp[a]["y"]]), np.array([kp[b]["x"], kp[b]["y"]]))
                closer = d < best
                best[closer] = d[closer]
                label[closer] = i
    return label


def _below_hip_line(xs: np.ndarray, ys: np.ndarray, kp: dict) -> np.ndarray:
    lh, rh = kp["left_hip"], kp["right_hip"]
    if abs(rh["x"] - lh["x"]) < 1e-3:
        return ys > (lh["y"] + rh["y"]) / 2
    slope = (rh["y"] - lh["y"]) / (rh["x"] - lh["x"])
    return ys > lh["y"] + slope * (xs - lh["x"])


def to_fashn_labels(mp_cat: np.ndarray, kp: dict | None, min_vis: float = 0.3) -> np.ndarray:
    """Map a MediaPipe category map (+ pose keypoints in px) to FASHN's 18-label map."""
    h, w = mp_cat.shape
    out = np.zeros((h, w), np.uint8)
    out[mp_cat == MP_HAIR] = L["hair"]
    out[mp_cat == MP_FACE] = L["face"]
    out[mp_cat == MP_OTHERS] = L["jewelry"]
    has_pose = bool(kp) and all(_visible(kp, n, min_vis) for n in ("left_hip", "right_hip", "left_shoulder", "right_shoulder"))

    # clothes
    ys, xs = np.nonzero(mp_cat == MP_CLOTHES)
    if len(ys):
        if has_pose:
            lower = _below_hip_line(xs.astype(float), ys.astype(float), kp)
            lab = np.where(lower, L["pants"], L["top"]).astype(np.uint8)
            # shoes: lower clothes nearest to a foot segment and below the knees
            feet_ok = any(_visible(kp, a, min_vis) and _visible(kp, b, min_vis) for a, b in _SEGMENTS["feet"])
            if feet_ok and lower.any():
                knee_y = min(kp[k]["y"] for k in ("left_knee", "right_knee") if _visible(kp, k, min_vis)) \
                    if any(_visible(kp, k, min_vis) for k in ("left_knee", "right_knee")) else h
                idx = np.nonzero(lower & (ys > knee_y))[0]
                if len(idx):
                    part = _nearest_part(np.stack([xs[idx], ys[idx]], 1).astype(float), kp, ["legs", "feet"], min_vis)
                    lab[idx[part == 1]] = L["feet"]
            out[ys, xs] = lab
        else:
            out[ys, xs] = L["top"]

    # body skin
    ys, xs = np.nonzero(mp_cat == MP_BODY)
    if len(ys):
        if has_pose:
            parts = ["arms", "hands", "legs", "feet", "torso"]
            pts = np.stack([xs, ys], 1).astype(float)
            lab = np.array([L[p] for p in parts], np.uint8)[_nearest_part(pts, kp, parts, min_vis)]
            poly = np.array([[kp[n]["x"], kp[n]["y"]] for n in ("left_shoulder", "right_shoulder", "right_hip", "left_hip")], np.int32)
            torso_mask = np.zeros((h, w), np.uint8)
            cv2.fillPoly(torso_mask, [poly], 1)
            lab[torso_mask[ys, xs] == 1] = L["torso"]
            out[ys, xs] = lab
        else:
            out[ys, xs] = L["torso"]
    return out


def colorize(labels: np.ndarray) -> np.ndarray:
    return _PALETTE[np.clip(labels, 0, len(_PALETTE) - 1)]


def parse(rgb: np.ndarray) -> dict[str, Any]:
    """Run MediaPipe segmentation + pose on an RGB image and return FASHN labels."""
    from ..garment_segmentation.segmenter import person_parse
    from ..pose_estimation.estimator import estimate_pose

    mp_cat = person_parse(rgb)
    pose = estimate_pose(rgb, return_visualization=False)
    kp = pose.get("_kp") if pose.get("person_found") else None
    return {"labels": to_fashn_labels(mp_cat, kp), "person_found": pose.get("person_found", False),
            "mean_core_visibility": pose.get("mean_core_visibility")}
