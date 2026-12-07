"""Run CLIP zero-shot on every example image on GPU (fp16) and CPU (fp32).

    python scripts/clip_eval.py          # writes reports/clip_eval_<os>.json

Prints top-1 / top-2 per attribute and whether GPU and CPU agree; records peak VRAM.
Needs the CLIP weights (scripts/download_models.py --clip).
"""
from __future__ import annotations

import json
import platform
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import torch  # noqa: E402

from woobi_ai.fashion_intelligence.clip_backend import ClipFashionClassifier  # noqa: E402
from woobi_ai.shared.config import settings  # noqa: E402
from woobi_ai.shared.image_io import load_rgb  # noqa: E402

GROUPS = ["category", "sleeve_length", "neckline", "pattern", "style"]


def run(device: str, images: list[Path]) -> dict:
    if device == "cuda":
        torch.cuda.empty_cache()
        torch.cuda.reset_peak_memory_stats()
    clf = ClipFashionClassifier(device=device)
    res: dict = {}
    for p in images:
        r = clf.classify(load_rgb(p))
        cand = {"category": [(c["category"], c["confidence"]) for c in r["predictions"][:2]]}
        cand.update({g: [(c["label"], c["confidence"]) for c in r["attribute_candidates"][g][:2]] for g in GROUPS[1:]})
        res[p.name] = {**cand, "precision": r["precision"]}
    if device == "cuda":
        res["_peak_vram_allocated_mb"] = round(torch.cuda.max_memory_allocated() / 2**20, 1)
        res["_peak_vram_reserved_mb"] = round(torch.cuda.max_memory_reserved() / 2**20, 1)
    clf.close()
    if device == "cuda":
        torch.cuda.empty_cache()
    return res


def main() -> int:
    images = sorted(p for p in settings.examples_dir.iterdir() if p.suffix.lower() in (".jpg", ".png"))
    devices = (["cuda"] if torch.cuda.is_available() else []) + ["cpu"]
    out = {"generated": time.strftime("%Y-%m-%d %H:%M:%S"), "model": settings.clip_model_id}
    out.update({d: run(d, images) for d in devices})
    ref = out[devices[0]]
    for p in images:
        print(f"\n## {p.name}")
        for g in GROUPS:
            top, second = ref[p.name][g]
            agree = ""
            if len(devices) == 2:
                cpu_top = out["cpu"][p.name][g][0]
                agree = "  [GPU=CPU]" if cpu_top[0] == top[0] else f"  [CPU: {cpu_top[0]} {cpu_top[1]:.3f}]"
            print(f"  {g:14s} {top[0]:22s} {top[1]:.3f}  (2nd: {second[0]} {second[1]:.3f}){agree}")
    if "cuda" in out:
        print(f"\npeak VRAM allocated / reserved: {out['cuda']['_peak_vram_allocated_mb']} / {out['cuda']['_peak_vram_reserved_mb']} MB")
    dest = ROOT / "reports" / f"clip_eval_{platform.system().lower()}.json"
    dest.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"wrote {dest.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
