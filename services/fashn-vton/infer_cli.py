#!/usr/bin/env python3
"""
Woobi x FASHN VTON v1.5 Single-Shot CLI Runner (JSON over stdin/stdout).
Allows Node.js backend to execute FASHN VTON v1.5 when local weights exist
without requiring a separately launched daemon.
"""

import json
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from server import TryOnRequest, _decode_image, _encode_png_data_url, _get_pipeline


def main():
    try:
        payload = json.loads(sys.stdin.read() or "{}")
        req = TryOnRequest(**payload)
        person_pil = _decode_image(req.person_image)
        garment_pil = _decode_image(req.garment_image)
        pipeline = _get_pipeline()
        out = pipeline(
            person_image=person_pil,
            garment_image=garment_pil,
            category=req.category,
            garment_photo_type=req.garment_photo_type,
            num_samples=req.num_samples,
            num_timesteps=req.num_timesteps,
            guidance_scale=req.guidance_scale,
            seed=req.seed,
            segmentation_free=req.segmentation_free,
        )
        encoded = [_encode_png_data_url(im) for im in out.images]
        sys.stdout.write(json.dumps({
            "success": True,
            "engine": "fashn-vton-1.5",
            "provider": "local-python-cli",
            "device": str(pipeline.device),
            "primary_image": encoded[0] if encoded else None,
            "images": encoded,
        }))
    except Exception as exc:
        sys.stdout.write(json.dumps({
            "success": False,
            "error": str(exc),
        }))
        sys.exit(1)


if __name__ == "__main__":
    main()
