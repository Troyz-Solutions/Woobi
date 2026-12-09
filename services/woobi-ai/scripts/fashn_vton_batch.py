"""Run every person x garment try-on pair with FASHN VTON v1.5 (one model load), MediaPipe parser.

Private test images stay outside the repo: inputs and outputs live under WOOBI_AI_HOME (C:\\Woobi-AI).

    .venv\\Scripts\\python.exe services\\woobi-ai\\scripts\\fashn_vton_batch.py ^
        --people C:\\Woobi-AI\\examples\\people --garments C:\\Woobi-AI\\examples\\garments ^
        --out C:\\Woobi-AI\\reports\\tryon_batch --max-pairs 24

Needs the Woobi AI API running (parser = POST /api/ai/tryon/parse). Garment category comes from the file
name: *tshirt*/*shirt*/*top* -> tops, *jeans*/*trousers*/*skirt*/*shorts* -> bottoms, *dress*/*kurta* -> one-pieces.
Writes one PNG per pair, a labelled contact sheet and results.json (timings + per-pair metadata) to --out.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import torch  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

from fashn_vton_bench import FASHN, LowVramPipeline, SmiPoller, peak_rss_mb  # noqa: E402

IMG = (".jpg", ".jpeg", ".png", ".webp")


def category_for(name: str) -> str:
    n = name.lower()
    if any(k in n for k in ("dress", "kurta", "kurti", "jumpsuit", "gown")):
        return "one-pieces"
    if any(k in n for k in ("jeans", "trouser", "pants", "skirt", "shorts")):
        return "bottoms"
    return "tops"


def contact_sheet(people, garments, outputs, path: Path, cell=(168, 252)):
    cw, ch = cell
    head = 22
    sheet = Image.new("RGB", ((len(garments) + 1) * cw, (len(people) + 1) * (ch + head)), "white")
    d = ImageDraw.Draw(sheet)

    def paste(im, col, row, label):
        im = im.copy()
        im.thumbnail((cw - 6, ch - 6))
        x, y = col * cw, row * (ch + head)
        sheet.paste(im, (x + (cw - im.width) // 2, y + head + (ch - im.height) // 2))
        d.text((x + 4, y + 4), label, fill="black")

    for j, g in enumerate(garments):
        paste(Image.open(g).convert("RGB"), j + 1, 0, f"{g.stem[:22]}")
    for i, p in enumerate(people):
        paste(Image.open(p).convert("RGB"), 0, i + 1, p.stem)
        for j, g in enumerate(garments):
            o = outputs.get((p.name, g.name))
            if o is not None:
                paste(Image.open(o), j + 1, i + 1, f"{p.stem[-2:]} x {g.stem[:2]}")
    sheet.save(path)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--people", type=Path, required=True)
    ap.add_argument("--garments", type=Path, required=True)
    ap.add_argument("--out", type=Path, required=True)
    ap.add_argument("--max-pairs", type=int, default=24)
    ap.add_argument("--height", type=int, default=504)
    ap.add_argument("--width", type=int, default=336)
    ap.add_argument("--steps", type=int, default=30)
    ap.add_argument("--seed", type=int, default=42)
    args = ap.parse_args()

    people = sorted(p for p in args.people.iterdir() if p.suffix.lower() in IMG)
    garments = sorted(g for g in args.garments.iterdir() if g.suffix.lower() in IMG)
    pairs = [(p, g) for p in people for g in garments][: args.max_pairs]
    args.out.mkdir(parents=True, exist_ok=True)
    print(f"{len(people)} people x {len(garments)} garments -> {len(pairs)} pairs", flush=True)

    smi = SmiPoller()
    smi.start()
    torch.cuda.reset_peak_memory_stats()
    t0 = time.perf_counter()
    pipe = LowVramPipeline(str(FASHN / "weights"), (args.height, args.width), "woobi-ai")
    results = {"input_shape": [args.height, args.width], "steps": args.steps, "seed": args.seed,
               "parser": "woobi-ai (MediaPipe, /api/ai/tryon/parse)", "segmentation_free": True,
               "garment_photo_type": "flat-lay", "load_s": round(time.perf_counter() - t0, 1), "pairs": []}
    outputs = {}
    for k, (p, g) in enumerate(pairs, 1):
        cat = category_for(g.stem)
        rec = {"person": p.stem, "garment": g.stem, "category": cat}
        pipe.hp_model.outputs.clear()
        try:
            t = time.perf_counter()
            res = pipe(person_image=Image.open(p).convert("RGB"), garment_image=Image.open(g).convert("RGB"),
                       category=cat, garment_photo_type="flat-lay", num_timesteps=args.steps, seed=args.seed,
                       segmentation_free=True)
            torch.cuda.synchronize()
            rec.update(status="ok", tryon_s=round(time.perf_counter() - t, 1), sampling_s=pipe.sampling_s)
            out = args.out / f"{p.stem}__{g.stem}.png"
            res.images[0].save(out)
            outputs[(p.name, g.name)] = out
        except torch.cuda.OutOfMemoryError as exc:
            rec.update(status="cuda_oom", error=str(exc).splitlines()[0])
            torch.cuda.empty_cache()
        except Exception as exc:  # noqa: BLE001 - record and continue
            rec.update(status="error", error=f"{type(exc).__name__}: {exc}"[:300])
        results["pairs"].append(rec)
        print(f"[{k}/{len(pairs)}] {p.stem} x {g.stem} ({cat}): {rec['status']} {rec.get('tryon_s', '')}", flush=True)

    smi.stop()
    results["torch_peak_vram_allocated_mb"] = round(torch.cuda.max_memory_allocated() / 2**20)
    results["nvidia_smi_peak_used_mb"] = smi.peak
    results["peak_ram_working_set_mb"] = peak_rss_mb()
    ok = [r["tryon_s"] for r in results["pairs"] if r["status"] == "ok"]
    results["median_tryon_s"] = sorted(ok)[len(ok) // 2] if ok else None
    contact_sheet(people, garments, outputs, args.out / "contact_sheet.png")
    (args.out / "results.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in results.items() if k != "pairs"}, indent=2))
    return 0 if all(r["status"] == "ok" for r in results["pairs"]) else 2


if __name__ == "__main__":
    sys.exit(main())
