"""EXPERIMENT: compare FASHN VTON try-ons made with FASHN's parser vs the MediaPipe stand-in.

Reads what scripts/fashn_vton_bench.py wrote to reports/tryon/ (outputs + parse_used/*.labels.png) and writes
  reports/tryon/parser_comparison.png        rows: segmentation-free / masked; cols: person, garment, FASHN parser, MediaPipe
  reports/tryon/parser_maps_comparison.png   parse maps used (person, garment) x (FASHN parser, MediaPipe)
  reports/tryon/parser_comparison.json       mask IoU on the regions FASHN uses + output pixel differences
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from woobi_ai.virtual_tryon.mediapipe_human_parser import FASHN_LABELS, L, colorize  # noqa: E402

TRYON = ROOT / "reports" / "tryon"
FASHN_DATA = ROOT.parent / "fashn-vton" / "examples" / "data"
TOP_LABELS = [L["top"], L["dress"], L["scarf"]]                      # garment labels FASHN keeps for "tops"
PERSON_MASKED = TOP_LABELS + [L["arms"], L["torso"]]                 # person labels FASHN masks for "tops"
IDENTITY = [L[n] for n in ("face", "hair", "jewelry", "bag", "glasses", "hat")]


def iou(a: np.ndarray, b: np.ndarray) -> float | None:
    u = np.logical_or(a, b).sum()
    return None if u == 0 else round(float(np.logical_and(a, b).sum() / u), 3)


def load(p: Path) -> Image.Image:
    return Image.open(p).convert("RGB")


def strip(images: list[Image.Image], h: int, labels: list[str] | None = None) -> Image.Image:
    tiles = []
    for im in images:
        im = im.copy()
        im.thumbnail((10_000, h))
        tiles.append(im)
    top = 22 if labels else 0
    out = Image.new("RGB", (sum(t.width for t in tiles) + 10 * (len(tiles) - 1), h + top), "white")
    x, d = 0, ImageDraw.Draw(out)
    for i, t in enumerate(tiles):
        out.paste(t, (x, top + (h - t.height) // 2))
        if labels:
            d.text((x + 4, 4), labels[i], fill="black")
        x += t.width + 10
    return out


def stack(rows: list[Image.Image]) -> Image.Image:
    w = max(r.width for r in rows)
    out = Image.new("RGB", (w, sum(r.height for r in rows) + 10 * (len(rows) - 1)), "white")
    y = 0
    for r in rows:
        out.paste(r, (0, y))
        y += r.height + 10
    return out


def main() -> int:
    used = TRYON / "parse_used"
    maps = {(p, r): np.asarray(Image.open(used / f"{p}_{r}.labels.png"))
            for p in ("fashn", "precomputed") for r in ("person", "garment")}
    report: dict = {"labels": FASHN_LABELS}
    for role, region in (("garment", TOP_LABELS), ("person", PERSON_MASKED)):
        a, b = maps[("fashn", role)], maps[("precomputed", role)]
        report[f"{role}_iou_region_used_by_fashn"] = iou(np.isin(a, region), np.isin(b, region))
        report[f"{role}_iou_identity"] = iou(np.isin(a, IDENTITY), np.isin(b, IDENTITY))
        report[f"{role}_pixel_agreement"] = round(float((a == b).mean()), 3)
        report[f"{role}_per_label_iou"] = {FASHN_LABELS[i]: iou(a == i, b == i) for i in range(len(FASHN_LABELS))
                                           if (a == i).any() or (b == i).any()}
    person, garment = load(FASHN_DATA / "model.webp"), load(FASHN_DATA / "garment.webp")
    rows, h = [], 504
    for mode, fa, mp in (("segmentation-free (default)", "fashn_vton_504x336.png", "fashn_vton_504x336_mediapipe.png"),
                         ("masked", "fashn_vton_504x336_masked_fashn.png", "fashn_vton_504x336_masked_mediapipe.png")):
        ra, rb = load(TRYON / fa), load(TRYON / mp)
        x, y = np.asarray(ra).astype(np.float32), np.asarray(rb).astype(np.float32)
        mse = float(np.mean((x - y) ** 2))
        report[f"output_diff_{mode.split()[0]}"] = {"mean_abs_diff_0_255": round(float(np.mean(np.abs(x - y))), 2),
                                                    "psnr_db": round(10 * np.log10(255 ** 2 / mse), 2) if mse else None}
        rows.append(strip([person, garment, ra, rb], h,
                          [f"person ({mode})", "garment", "FASHN parser (non-commercial)", "MediaPipe stand-in (Apache-2.0)"]))
    stack(rows).save(TRYON / "parser_comparison.png")
    tiles = [Image.fromarray(colorize(maps[k])) for k in (("fashn", "person"), ("precomputed", "person"),
                                                         ("fashn", "garment"), ("precomputed", "garment"))]
    strip(tiles, h, ["person: FASHN parser", "person: MediaPipe", "garment: FASHN parser", "garment: MediaPipe"]
          ).save(TRYON / "parser_maps_comparison.png")
    (TRYON / "parser_comparison.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in report.items() if k != "labels"}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
