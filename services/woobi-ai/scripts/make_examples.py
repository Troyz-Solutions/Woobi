"""Generate licence-free synthetic garment test images (flat-lay style) into WOOBI_AI_HOME/examples.

These are drawn with OpenCV, so Woobi owns them outright. They exist to test
segmentation, colour and pattern code paths deterministically; they are not a
substitute for real product photography when judging model quality.
"""
from __future__ import annotations

import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from woobi_ai.shared.config import settings  # noqa: E402

W = H = 640
BG = (238, 238, 236)


def tshirt_polygon() -> np.ndarray:
    return np.array([
        [230, 110], [280, 95], [320, 125], [360, 95], [410, 110],  # neckline + shoulders
        [520, 190], [480, 260], [430, 230],                          # right sleeve
        [430, 540], [210, 540], [210, 230],                          # body
        [160, 260], [120, 190],                                      # left sleeve
    ], np.int32)


def trousers_polygon() -> np.ndarray:
    return np.array([[220, 80], [420, 80], [445, 580], [345, 580], [320, 230], [295, 580], [195, 580]], np.int32)


def fill(poly: np.ndarray, colour, stripes=None, checks=None) -> np.ndarray:
    img = np.full((H, W, 3), BG, np.uint8)
    layer = np.full((H, W, 3), colour, np.uint8)
    if stripes is not None:
        for y in range(0, H, 28):
            layer[y:y + 12] = stripes
    if checks is not None:
        for y in range(0, H, 40):
            layer[y:y + 14] = checks
        for x in range(0, W, 40):
            layer[:, x:x + 14] = checks
    mask = np.zeros((H, W), np.uint8)
    cv2.fillPoly(mask, [poly], 255)
    img[mask > 0] = layer[mask > 0]
    cv2.polylines(img, [poly], True, tuple(int(c * 0.7) for c in colour), 2, cv2.LINE_AA)
    # soft shadow-free product shot, small noise for realism
    noise = np.random.default_rng(0).normal(0, 2.0, img.shape)
    return np.clip(img + noise, 0, 255).astype(np.uint8)


def main() -> None:
    settings.ensure_dirs()
    out = settings.examples_dir
    samples = {
        "synthetic_tshirt_red_solid.png": fill(tshirt_polygon(), (200, 30, 35)),
        "synthetic_tshirt_navy_striped.png": fill(tshirt_polygon(), (25, 35, 80), stripes=(245, 245, 245)),
        "synthetic_tshirt_green_checked.png": fill(tshirt_polygon(), (40, 140, 60), checks=(20, 70, 30)),
        "synthetic_trousers_beige.png": fill(trousers_polygon(), (215, 195, 160)),
    }
    for name, rgb in samples.items():
        cv2.imwrite(str(out / name), cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR))
        print("wrote", out / name)


if __name__ == "__main__":
    main()
