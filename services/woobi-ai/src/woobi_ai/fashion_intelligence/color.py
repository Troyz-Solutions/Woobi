"""Dominant-colour extraction (k-means in CIELAB) and named-colour mapping. No model weights."""
from __future__ import annotations

import cv2
import numpy as np

# Fashion-oriented colour names, sRGB.
NAMED_COLOURS: dict[str, tuple[int, int, int]] = {
    "black": (20, 20, 20), "charcoal": (64, 64, 64), "grey": (128, 128, 128), "silver": (192, 192, 192),
    "white": (245, 245, 245), "cream": (245, 235, 210), "beige": (215, 195, 160), "khaki": (185, 170, 120),
    "brown": (110, 70, 40), "tan": (200, 150, 100), "camel": (190, 140, 80),
    "red": (200, 30, 35), "burgundy": (115, 20, 40), "maroon": (90, 20, 25), "coral": (250, 120, 95),
    "pink": (240, 150, 180), "hot pink": (230, 50, 140), "orange": (240, 130, 30), "mustard": (210, 165, 30),
    "yellow": (245, 215, 40), "olive": (110, 115, 40), "green": (40, 140, 60), "mint": (160, 225, 190),
    "teal": (20, 120, 125), "turquoise": (50, 200, 200), "sky blue": (135, 195, 235), "blue": (35, 80, 190),
    "navy": (25, 35, 80), "denim": (75, 100, 140), "purple": (110, 50, 150), "lavender": (190, 170, 225),
}

_names = list(NAMED_COLOURS)
_lab_table = cv2.cvtColor(
    np.array([list(NAMED_COLOURS.values())], dtype=np.uint8), cv2.COLOR_RGB2LAB
)[0].astype(np.float32)


def name_colour(rgb: tuple[int, int, int]) -> str:
    lab = cv2.cvtColor(np.array([[rgb]], dtype=np.uint8), cv2.COLOR_RGB2LAB)[0, 0].astype(np.float32)
    return _names[int(np.argmin(np.linalg.norm(_lab_table - lab, axis=1)))]


def dominant_colours(rgb: np.ndarray, mask: np.ndarray | None = None, k: int = 4, sample: int = 20000) -> list[dict]:
    """Return up to k colour clusters sorted by share of the (masked) garment area."""
    pixels = rgb.reshape(-1, 3)
    if mask is not None:
        pixels = pixels[mask.reshape(-1) > 0]
    if len(pixels) < k:
        return []
    if len(pixels) > sample:  # bounded RAM/CPU regardless of image size
        idx = np.random.default_rng(0).choice(len(pixels), sample, replace=False)
        pixels = pixels[idx]
    lab = cv2.cvtColor(pixels.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(np.float32)
    criteria = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0)
    cv2.setRNGSeed(0)
    _, labels, centres = cv2.kmeans(lab, k, None, criteria, 3, cv2.KMEANS_PP_CENTERS)
    counts = np.bincount(labels.ravel(), minlength=k)
    centres_rgb = cv2.cvtColor(centres.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_LAB2RGB).reshape(-1, 3)
    out = []
    for i in np.argsort(-counts):
        r, g, b = (int(v) for v in centres_rgb[i])
        out.append({
            "name": name_colour((r, g, b)),
            "hex": f"#{r:02x}{g:02x}{b:02x}",
            "rgb": [r, g, b],
            "share": round(float(counts[i] / counts.sum()), 3),
        })
    # merge clusters that map to the same name
    merged: dict[str, dict] = {}
    for c in out:
        if c["name"] in merged:
            merged[c["name"]]["share"] = round(merged[c["name"]]["share"] + c["share"], 3)
        else:
            merged[c["name"]] = c
    return sorted(merged.values(), key=lambda c: -c["share"])
