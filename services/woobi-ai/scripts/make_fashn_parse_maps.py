"""EXPERIMENT: build FASHN-format human-parsing maps from MediaPipe (Apache-2.0) for FASHN VTON.

Runs in the woobi-ai venv (needs mediapipe). Writes, per image, <stem>.labels.png (uint8 FASHN label
ids) and <stem>.color.png, plus manifest.json that scripts/fashn_vton_bench.py --parser precomputed
reads (it runs in the venv that has fashn_vton).

    python scripts/make_fashn_parse_maps.py --out reports/tryon/parse_mediapipe <person.webp> <garment.webp>
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from PIL import Image  # noqa: E402

from woobi_ai.shared.image_io import load_rgb  # noqa: E402
from woobi_ai.virtual_tryon.mediapipe_human_parser import FASHN_LABELS, colorize, parse  # noqa: E402


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("images", nargs="+")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for src in map(Path, args.images):
        rgb = load_rgb(src)
        t = time.perf_counter()
        res = parse(rgb)
        ms = (time.perf_counter() - t) * 1000
        labels = res["labels"]
        Image.fromarray(labels).save(out / f"{src.stem}.labels.png")
        Image.fromarray(colorize(labels)).save(out / f"{src.stem}.color.png")
        present = {FASHN_LABELS[i]: round(float((labels == i).mean()), 4) for i in range(len(FASHN_LABELS)) if (labels == i).any()}
        try:  # repo-relative when possible (portable, no local paths in reports)
            source = src.resolve().relative_to(ROOT.parents[1]).as_posix()
        except ValueError:
            source = str(src.resolve())
        manifest[src.stem] = {"source": source, "labels": f"{src.stem}.labels.png",
                              "size": list(labels.shape[::-1]), "person_found": res["person_found"],
                              "parse_ms": round(ms, 1), "label_share": present}
        print(f"{src.name}: {labels.shape[1]}x{labels.shape[0]}, pose={res['person_found']}, {ms:.0f} ms, {present}")
    (out / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
