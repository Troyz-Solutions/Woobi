"""Run a zero-shot fashion model on every example image on GPU (fp16) and CPU (fp32).

    python scripts/clip_eval.py                                     # default CLIP ViT-B/32
    python scripts/clip_eval.py --model Marqo/marqo-fashionSigLIP   # open_clip model

Prints top-1 / top-2 per attribute and whether GPU and CPU agree; records peak VRAM and
warm latency (median of --runs calls on one image, text embeddings cached as in the API).
Writes reports/clip_eval_<os>.json (default model) or reports/clip_eval_<model>_<os>.json.
"""
from __future__ import annotations

import argparse
import json
import platform
import statistics
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import torch  # noqa: E402

from woobi_ai.fashion_intelligence.clip_backend import ClipFashionClassifier  # noqa: E402
from woobi_ai.shared.config import DEFAULT_CLIP_MODEL, OPENCLIP_MODELS, settings  # noqa: E402
from woobi_ai.shared.image_io import load_rgb  # noqa: E402

GROUPS = ["category", "sleeve_length", "neckline", "pattern", "style"]


def make(model_id: str, device: str):
    if model_id in OPENCLIP_MODELS:
        from woobi_ai.fashion_intelligence.openclip_backend import OpenClipFashionClassifier
        return OpenClipFashionClassifier(model_id=model_id, device=device)
    settings.clip_model_id = model_id
    return ClipFashionClassifier(device=device)


def run(model_id: str, device: str, images: list[Path], runs: int) -> dict:
    if device == "cuda":
        torch.cuda.empty_cache()
        torch.cuda.reset_peak_memory_stats()
    t0 = time.perf_counter()
    clf = make(model_id, device)
    load_s = time.perf_counter() - t0
    res: dict = {}
    for p in images:
        r = clf.classify(load_rgb(p))
        cand = {"category": [(c["category"], c["confidence"]) for c in r["predictions"][:2]]}
        cand.update({g: [(c["label"], c["confidence"]) for c in r["attribute_candidates"][g][:2]] for g in GROUPS[1:]})
        res[p.name] = {**cand, "precision": r["precision"]}
    img = load_rgb(images[0])
    times = []
    for _ in range(runs):
        if device == "cuda":
            torch.cuda.synchronize()
        t = time.perf_counter()
        clf.classify(img)
        if device == "cuda":
            torch.cuda.synchronize()
        times.append((time.perf_counter() - t) * 1000)
    res["_load_s"] = round(load_s, 2)
    res["_warm_p50_ms"] = round(statistics.median(times), 1)
    if device == "cuda":
        res["_peak_vram_allocated_mb"] = round(torch.cuda.max_memory_allocated() / 2**20, 1)
        res["_peak_vram_reserved_mb"] = round(torch.cuda.max_memory_reserved() / 2**20, 1)
    clf.close()
    del clf
    if device == "cuda":
        torch.cuda.empty_cache()
    return res


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", default=None, help="default: what the API would use (resolve_clip_model)")
    ap.add_argument("--runs", type=int, default=10)
    args = ap.parse_args()
    if args.model is None:
        from woobi_ai.fashion_intelligence.clip_backend import resolve_clip_model
        args.model = resolve_clip_model()
    images = sorted(p for p in settings.examples_dir.iterdir() if p.suffix.lower() in (".jpg", ".png"))
    devices = (["cuda"] if torch.cuda.is_available() else []) + ["cpu"]
    out = {"generated": time.strftime("%Y-%m-%d %H:%M:%S"), "model": args.model}
    out.update({d: run(args.model, d, images, args.runs) for d in devices})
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
    for d in devices:
        extra = f", peak VRAM {out[d]['_peak_vram_allocated_mb']} / {out[d]['_peak_vram_reserved_mb']} MB (alloc/reserved)" if d == "cuda" else ""
        print(f"\n{d}: load {out[d]['_load_s']} s, warm p50 {out[d]['_warm_p50_ms']} ms{extra}")
    os_tag = platform.system().lower()
    name = f"clip_eval_{os_tag}.json" if args.model == DEFAULT_CLIP_MODEL else \
        f"clip_eval_{args.model.split('/')[-1].lower()}_{os_tag}.json"
    dest = ROOT / "reports" / name
    dest.write_text(json.dumps(out, indent=2), encoding="utf-8")
    print(f"wrote {dest.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
