"""Download the small, commercially-usable baseline models (~39 MB total) and example images.

    python scripts/download_models.py            # MediaPipe models + example photos
    python scripts/download_models.py --clip     # also CLIP ViT-B/32 (~600 MB, needs huggingface.co)

Every MediaPipe file is checked against a pinned SHA-256. Free disk space is
checked before each download (WOOBI_AI_MIN_FREE_DISK_GB, default 20 GB).
"""
from __future__ import annotations

import argparse
import shutil
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from woobi_ai.shared.config import settings  # noqa: E402
from woobi_ai.shared.models import MEDIAPIPE_MODELS, ensure_model  # noqa: E402

# Test photos published with MediaPipe's own test assets. Used for local testing only;
# they are NOT bundled with Woobi or committed to git.
EXAMPLE_PHOTOS = {
    "person_pose.jpg": "https://storage.googleapis.com/mediapipe-assets/pose.jpg",
    "person_portrait.jpg": "https://storage.googleapis.com/mediapipe-assets/portrait.jpg",
}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--clip", action="store_true", help="also download CLIP weights (~600 MB)")
    args = ap.parse_args()
    settings.ensure_dirs()
    free = shutil.disk_usage(settings.home).free / 2**30
    print(f"WOOBI_AI_HOME = {settings.home}  (free disk: {free:.1f} GB)")
    ok = True
    for key, spec in MEDIAPIPE_MODELS.items():
        try:
            path = ensure_model(key, download=True)
            print(f"  [ok] {key:26s} {spec.size_mb:5.1f} MB  {spec.licence}  -> {path}")
        except Exception as exc:
            ok = False
            print(f"  [FAIL] {key}: {exc}")
    for name, url in EXAMPLE_PHOTOS.items():
        dest = settings.examples_dir / name
        if dest.exists():
            print(f"  [ok] example {name} (cached)")
            continue
        try:
            urllib.request.urlretrieve(url, dest)  # noqa: S310
            print(f"  [ok] example {name}")
        except Exception as exc:
            ok = False
            print(f"  [FAIL] example {name}: {exc}")
    if args.clip:
        if free < settings.min_free_disk_gb + 1:
            print(f"  [SKIP] CLIP: only {free:.1f} GB free")
            return 1
        try:
            from transformers import CLIPModel, CLIPProcessor

            kw = settings.clip_load_kwargs
            CLIPProcessor.from_pretrained(settings.clip_model_id, cache_dir=kw["cache_dir"], revision=kw.get("revision"))
            CLIPModel.from_pretrained(settings.clip_model_id, **kw)
            print(f"  [ok] {settings.clip_model_id} @ {kw.get('revision', 'main')} (safetensors) -> {kw['cache_dir']}")
        except Exception as exc:
            ok = False
            print(f"  [FAIL] CLIP {settings.clip_model_id}: {exc}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
