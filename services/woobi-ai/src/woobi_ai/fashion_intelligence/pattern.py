"""Heuristic pattern detection (solid / striped / checked / patterned).

This is a classical-CV baseline, not a trained model: it measures edge density
and the orientation spread of strong gradients inside the garment mask. Treat
the output as a hint and prefer the CLIP backend's zero-shot pattern label when
it is available.
"""
from __future__ import annotations

import cv2
import numpy as np


def detect_pattern(rgb: np.ndarray, mask: np.ndarray | None = None) -> dict:
    gray = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
    gray = cv2.GaussianBlur(gray, (3, 3), 0)
    region = np.ones(gray.shape, bool) if mask is None else mask > 0
    if mask is not None:  # ignore the garment outline itself
        k = max(7, int(min(gray.shape) * 0.03) | 1)  # scale with image size
        region = cv2.erode(region.astype(np.uint8), np.ones((k, k), np.uint8)) > 0
    if region.sum() < 500:
        return {"label": "unknown", "confidence": 0.0, "method": "heuristic", "reason": "garment area too small"}
    gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
    gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
    mag = np.hypot(gx, gy)[region]
    ang = (np.degrees(np.arctan2(gy, gx))[region]) % 180
    strong = mag > 40
    edge_density = float(strong.mean())
    colour_std = float(rgb[region].std(axis=0).mean())
    # Low colour variance is a strong "solid" cue even when a few edges (seams, folds) exist.
    if edge_density < 0.04 or strong.sum() < 50 or (colour_std < 12 and edge_density < 0.12):
        conf = min(0.95, 0.6 + (0.04 - edge_density) * 8)
        return {"label": "solid", "confidence": round(conf, 2), "method": "heuristic",
                "edge_density": round(edge_density, 4), "colour_std": round(colour_std, 1)}
    hist, _ = np.histogram(ang[strong], bins=18, range=(0, 180))
    hist = hist / hist.sum()
    top = np.sort(hist)[::-1]
    peak_idx = np.argsort(hist)[::-1]
    # two dominant orientations ~90 degrees apart -> checks; one -> stripes.
    # A second orientation only counts if it holds >= 10% of strong edges: with perfectly clean stripes
    # every edge falls in one bin and the "second peak" is an arbitrary empty bin (was labelled checked).
    sep = abs(int(peak_idx[0]) - int(peak_idx[1])) * 10
    sep = min(sep, 180 - sep)
    single = top[1] < 0.1
    if top[0] + top[1] > 0.55 and (sep < 30 or single):
        label, conf = "striped", top[0] + top[1]
    elif top[0] + top[1] > 0.5 and 70 <= sep <= 110:
        label, conf = "checked", top[0] + top[1]
    else:
        label, conf = "patterned", 1 - (top[0] + top[1])
    return {"label": label, "confidence": round(float(min(conf, 0.9)), 2), "method": "heuristic",
            "edge_density": round(edge_density, 4), "colour_std": round(colour_std, 1)}
