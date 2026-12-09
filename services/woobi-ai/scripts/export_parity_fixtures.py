"""Export Python reference results for the JS on-device port (modules/backend/wardrobe-ai/GarmentAttributes.js).

For each image: the decoded RGB (as the service sees it, longest side <= 1024), the segmentation the
service used (GrabCut product mask or selfie_multiclass category map), and the service's category
predictions, colours and pattern. Fixtures go OUTSIDE the repo (they may contain private photos):

    C:\\Woobi-AI\\.venv\\Scripts\\python.exe services\\woobi-ai\\scripts\\export_parity_fixtures.py ^
        --out C:\\Woobi-AI\\reports\\parity C:\\Woobi-AI\\examples C:\\Woobi-AI\\examples\\garments

Per image: <stem>.rgb (raw uint8 HxWx3), <stem>.mask (raw uint8 HxW, 0/255), <stem>.cat (raw uint8
selfie_multiclass categories, person photos only) and an entry in index.json.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np

from woobi_ai.fashion_intelligence.classifier import classify, imagenet_scores
from woobi_ai.garment_segmentation.segmenter import looks_like_person, person_parse, product_mask
from woobi_ai.shared.image_io import load_rgb

IMG = (".jpg", ".jpeg", ".png", ".webp")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("dirs", type=Path, nargs="+")
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    index = {}
    for d in args.dirs:
        for p in sorted(x for x in d.iterdir() if x.suffix.lower() in IMG):
            rgb = load_rgb(p)
            h, w = rgb.shape[:2]
            cat = person_parse(rgb)
            person = looks_like_person(cat)
            if person:
                mask = (cat == 4).astype(np.uint8) * 255
                cat.astype(np.uint8).tofile(args.out / f"{p.stem}.cat")
            else:
                mask = product_mask(rgb)
            rgb.astype(np.uint8).tofile(args.out / f"{p.stem}.rgb")
            mask.astype(np.uint8).tofile(args.out / f"{p.stem}.mask")
            res = classify(rgb, backend="mediapipe")
            index[p.stem] = {
                "width": w, "height": h, "mode": "person" if person else "product",
                "imagenet": [{"label": l, "score": s} for l, s in imagenet_scores(rgb)],
                "predictions": res["predictions"],
                "apparel_probability": res["apparel_probability"],
                "colours": res["attributes"]["colours"],
                "pattern": res["attributes"]["pattern_heuristic"],
            }
            print(p.stem, w, h, index[p.stem]["mode"], res["predictions"][0]["category"] if res["predictions"] else None,
                  res["attributes"]["pattern_heuristic"]["label"], flush=True)
    (args.out / "index.json").write_text(json.dumps(index, indent=1), encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
