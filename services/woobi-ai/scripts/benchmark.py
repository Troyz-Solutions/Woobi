"""Measure latency and memory of each prototype. Writes reports/performance_<os>.json/.md.

    python scripts/benchmark.py            # CPU baseline prototypes
    python scripts/benchmark.py --clip     # + CLIP on GPU (fp16) and CPU, needs weights

Runs sequentially (never two GPU workloads at once). First call = cold (model load).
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

import psutil  # noqa: E402

from woobi_ai.shared.config import settings  # noqa: E402
from woobi_ai.shared.hardware import memory_snapshot, system_report  # noqa: E402
from woobi_ai.shared.models import model_cache  # noqa: E402


def bench(name, fn, runs=5):
    proc = psutil.Process()
    rss0 = proc.memory_info().rss / 2**20
    t0 = time.perf_counter()
    fn()
    cold = (time.perf_counter() - t0) * 1000
    times = []
    for _ in range(runs):
        t = time.perf_counter()
        fn()
        times.append((time.perf_counter() - t) * 1000)
    snap = memory_snapshot()
    row = {"name": name, "cold_ms": round(cold, 1), "warm_p50_ms": round(statistics.median(times), 1),
           "warm_max_ms": round(max(times), 1), "rss_increase_mb": round(proc.memory_info().rss / 2**20 - rss0, 1),
           "process_rss_mb": snap.process_rss_mb, "vram_peak_mb": snap.torch_peak_mb}
    print(f"{name:42s} cold {row['cold_ms']:8.1f} ms  warm p50 {row['warm_p50_ms']:7.1f} ms  "
          f"+RSS {row['rss_increase_mb']:6.1f} MB  VRAM peak {row['vram_peak_mb']}")
    return row


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--clip", action="store_true")
    ap.add_argument("--runs", type=int, default=5)
    args = ap.parse_args()
    ex = settings.examples_dir
    person, tee = ex / "person_pose.jpg", ex / "synthetic_tshirt_red_solid.png"
    from woobi_ai.fashion_intelligence.classifier import classify
    from woobi_ai.fashion_intelligence.outfit import analyze_outfit
    from woobi_ai.garment_segmentation.segmenter import segment_garment
    from woobi_ai.pose_estimation.estimator import estimate_pose

    rows = [
        bench("classify (mediapipe, no attributes)", lambda: classify(tee, with_attributes=False), args.runs),
        bench("classify (mediapipe + colour/pattern)", lambda: classify(tee), args.runs),
        bench("segment product (GrabCut 512px)", lambda: segment_garment(tee, mode="product"), args.runs),
        bench("segment person (MediaPipe multiclass)", lambda: segment_garment(person, mode="person"), args.runs),
        bench("pose estimate (MediaPipe lite)", lambda: estimate_pose(person), args.runs),
        bench("analyze outfit (pose + seg + colour)", lambda: analyze_outfit(person), args.runs),
    ]
    if args.clip:
        import torch
        from woobi_ai.fashion_intelligence.clip_backend import ClipFashionClassifier
        devices = (["cuda"] if torch.cuda.is_available() else []) + ["cpu"]
        for dev in devices:
            model_cache.unload()
            if dev == "cuda":
                torch.cuda.reset_peak_memory_stats()
            clf = ClipFashionClassifier(device=dev)
            from woobi_ai.shared.image_io import load_rgb
            img = load_rgb(tee)
            rows.append(bench(f"classify CLIP ViT-B/32 ({dev})", lambda: clf.classify(img), args.runs))
            clf.close()
    model_cache.unload()
    out = {"generated": time.strftime("%Y-%m-%d %H:%M:%S"), "system": system_report(), "results": rows}
    tag = platform.system().lower()
    (ROOT / "reports").mkdir(exist_ok=True)
    (ROOT / "reports" / f"performance_{tag}.json").write_text(json.dumps(out, indent=2, default=str), encoding="utf-8")
    md = [f"# Performance ({platform.system()}, {out['system']['logical_cpus']} logical CPUs) — {out['generated']}", "",
          "| Workload | Cold (ms) | Warm p50 (ms) | +RSS (MB) | Process RSS (MB) | VRAM peak (MB) |", "|---|---|---|---|---|---|"]
    md += [f"| {r['name']} | {r['cold_ms']} | {r['warm_p50_ms']} | {r['rss_increase_mb']} | {r['process_rss_mb']} | {r['vram_peak_mb'] or '-'} |" for r in rows]
    (ROOT / "reports" / f"performance_{tag}.md").write_text("\n".join(md) + "\n", encoding="utf-8")
    print(f"wrote reports/performance_{tag}.md")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
