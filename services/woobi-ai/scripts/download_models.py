"""Download the small, commercially-usable baseline models (~39 MB total) and example images.

    python scripts/download_models.py            # MediaPipe models + example photos
    python scripts/download_models.py --clip     # also CLIP ViT-B/32 (577 MB safetensors, needs huggingface.co)
    python scripts/download_models.py --fashion-siglip   # also Marqo-FashionSigLIP (815 MB, needs open_clip_torch)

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
    ap.add_argument("--clip", action="store_true", help="also download CLIP weights (577 MB)")
    ap.add_argument("--fashion-siglip", action="store_true", help="also download Marqo-FashionSigLIP (815 MB)")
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
            CLIPProcessor.from_pretrained(settings.clip_hf_model_id, cache_dir=kw["cache_dir"], revision=kw.get("revision"))
            CLIPModel.from_pretrained(settings.clip_hf_model_id, **kw)
            print(f"  [ok] {settings.clip_hf_model_id} @ {kw.get('revision', 'main')} (safetensors) -> {kw['cache_dir']}")
        except Exception as exc:
            ok = False
            print(f"  [FAIL] CLIP {settings.clip_hf_model_id}: {exc}")
    if args.fashion_siglip:
        ok = download_openclip("Marqo/marqo-fashionSigLIP", free) and ok
    return 0 if ok else 1


def download_openclip(model_id: str, free_gb: float) -> bool:
    """Fetch exactly the pinned files of an open_clip model into its local-dir folder and check sizes."""
    from huggingface_hub import hf_hub_download

    from woobi_ai.shared.config import OPENCLIP_MODELS

    spec = OPENCLIP_MODELS[model_id]
    folder = settings.models_dir / spec["dir"]
    need_gb = sum(size for *_, size in spec["files"]) / 2**30
    if free_gb - need_gb < settings.min_free_disk_gb:
        print(f"  [SKIP] {model_id}: needs {need_gb:.2f} GB, only {free_gb:.1f} GB free")
        return False
    folder.mkdir(parents=True, exist_ok=True)
    ok = True
    for repo, rev, filename, size in spec["files"]:
        dest = folder / filename
        try:
            if not (dest.is_file() and dest.stat().st_size == size):
                hf_hub_download(repo, filename, revision=rev, local_dir=str(folder))  # written straight into folder
            actual = dest.stat().st_size
            status = "ok" if actual == size else "SIZE MISMATCH"
            ok = ok and actual == size
            print(f"  [{status}] {repo}@{rev[:7]}/{filename}  {actual:,d} B -> {dest}")
        except Exception as exc:
            ok = False
            print(f"  [FAIL] {repo}/{filename}: {exc}")
    return ok


if __name__ == "__main__":
    raise SystemExit(main())
