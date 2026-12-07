"""Dataset manager: list the catalogue, and download ONLY small, commercially-usable datasets.

    python scripts/datasets.py list
    python scripts/datasets.py download fashion_mnist

Large or restricted datasets are never downloaded by this script: their entries
carry `auto_download: False` and point at DATASET_CATALOG.md / LICENSE_AUDIT.md.
Each download checks free disk space first and writes LICENSE + SOURCE notes
next to the data.
"""
from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import shutil
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from woobi_ai.shared.config import settings  # noqa: E402

_FM = "https://raw.githubusercontent.com/zalandoresearch/fashion-mnist/master/data/fashion"

DATASETS = {
    "fashion_mnist": {
        "licence": "MIT (Zalando SE) — verified on github.com/zalandoresearch/fashion-mnist",
        "commercial_use": True,
        "attribution": "Keep the MIT copyright + permission notice: 'Copyright (c) 2017 Zalando SE'",
        "size_mb": 30.0,
        "auto_download": True,
        "files": {
            "train-images-idx3-ubyte.gz": f"{_FM}/train-images-idx3-ubyte.gz",
            "train-labels-idx1-ubyte.gz": f"{_FM}/train-labels-idx1-ubyte.gz",
            "t10k-images-idx3-ubyte.gz": f"{_FM}/t10k-images-idx3-ubyte.gz",
            "t10k-labels-idx1-ubyte.gz": f"{_FM}/t10k-labels-idx1-ubyte.gz",
        },
        "classes": ["T-shirt/top", "Trouser", "Pullover", "Dress", "Coat", "Sandal", "Shirt", "Sneaker", "Bag", "Ankle boot"],
    },
    "amazon_berkeley_objects": {"licence": "CC BY 4.0 (verified)", "commercial_use": True, "size_mb": 100_000,  # estimate: full set incl. renders
                                "auto_download": False, "note": "Mostly home goods; subset manually via S3 listings."},
    "fashionpedia": {"licence": "annotations CC BY 4.0; images mixed (unverified)", "commercial_use": None,
                     "size_mb": 3_500, "auto_download": False, "note": "Verify image licences before commercial training."},
    "deepfashion2": {"licence": "none stated; access by request form", "commercial_use": False, "size_mb": 15_000,
                     "auto_download": False, "note": "Excluded from commercial workflows."},
    "modanet": {"licence": "CC BY-NC 4.0 (verified)", "commercial_use": False, "size_mb": 100,
                "auto_download": False, "note": "Excluded: non-commercial."},
    "viton_hd": {"licence": "CC BY-NC 4.0 (verified)", "commercial_use": False, "size_mb": 4_000,
                 "auto_download": False, "note": "Excluded: non-commercial."},
}


def cmd_list() -> None:
    for name, d in DATASETS.items():
        flag = {True: "COMMERCIAL-OK", False: "EXCLUDED", None: "REVIEW"}[d["commercial_use"]]
        print(f"{name:26s} {flag:14s} {d['size_mb']:>9,.0f} MB  auto={d['auto_download']}  {d['licence']}")


def _read_idx(path: Path):
    import numpy as np
    with gzip.open(path, "rb") as fh:
        data = fh.read()
    magic = int.from_bytes(data[2:4], "big")
    dims = data[3]
    shape = [int.from_bytes(data[4 + 4 * i: 8 + 4 * i], "big") for i in range(dims)]
    return np.frombuffer(data, dtype=np.uint8, offset=4 + 4 * dims).reshape(shape), magic


def cmd_download(name: str) -> int:
    d = DATASETS.get(name)
    if not d:
        print(f"unknown dataset {name}")
        return 2
    if not d["auto_download"] or d["commercial_use"] is not True:
        print(f"refusing: {name} is not marked as a small commercially-usable dataset ({d['licence']}). See LICENSE_AUDIT.md.")
        return 2
    settings.ensure_dirs()
    free_gb = shutil.disk_usage(settings.home).free / 2**30
    if free_gb - d["size_mb"] / 1024 < settings.min_free_disk_gb:
        print(f"refusing: {free_gb:.1f} GB free; would drop below {settings.min_free_disk_gb} GB")
        return 1
    dest = settings.datasets_dir / name
    raw = dest / "raw"
    raw.mkdir(parents=True, exist_ok=True)
    manifest = {}
    for fname, url in d["files"].items():
        target = raw / fname
        if not target.exists():
            print(f"  downloading {fname}")
            urllib.request.urlretrieve(url, target)  # noqa: S310
        manifest[fname] = hashlib.sha256(target.read_bytes()).hexdigest()
    (dest / "LICENSE.txt").write_text(f"{d['licence']}\nAttribution: {d['attribution']}\n", encoding="utf-8")
    (dest / "manifest.json").write_text(json.dumps({"source": d["files"], "sha256": manifest, "classes": d.get("classes")}, indent=2), encoding="utf-8")
    if name == "fashion_mnist":
        x, _ = _read_idx(raw / "train-images-idx3-ubyte.gz")
        y, _ = _read_idx(raw / "train-labels-idx1-ubyte.gz")
        xt, _ = _read_idx(raw / "t10k-images-idx3-ubyte.gz")
        print(f"  verified: train {x.shape}, labels {y.shape} (10 classes: {sorted(set(y.tolist())) == list(range(10))}), test {xt.shape}")
    size = sum(f.stat().st_size for f in dest.rglob("*") if f.is_file()) / 2**20
    print(f"[ok] {name} -> {dest} ({size:.1f} MB)")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    dl = sub.add_parser("download")
    dl.add_argument("name")
    a = ap.parse_args()
    if a.cmd == "list":
        cmd_list()
        return 0
    return cmd_download(a.name)


if __name__ == "__main__":
    raise SystemExit(main())
