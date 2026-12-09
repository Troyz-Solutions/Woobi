# Copyright 2026 Woobi. Licensed under the Apache License, Version 2.0 (see ../../LICENSE).
"""Human parser client for the local Woobi AI service (Woobi addition, 2026-12-07).

Calls ``POST /api/ai/tryon/parse`` on the Woobi AI API (services/woobi-ai, localhost only), which
builds FASHN-format 18-label maps (``fashn_vton.labels``) from Apache-2.0 MediaPipe models. This
replaces FASHN's own parser (NVIDIA SegFormer licence, non-commercial) in Woobi's commercial path.
Standard library + numpy + Pillow only; images never leave 127.0.0.1 by default.
"""
from __future__ import annotations

import base64
import io
import json
import os
import urllib.error
import urllib.request
import uuid

import numpy as np
from PIL import Image

DEFAULT_URL = os.environ.get("WOOBI_AI_URL", "http://127.0.0.1:8765")


class HumanParserUnavailable(RuntimeError):
    pass


class WoobiAiHumanParser:
    """``predict(rgb uint8 HxWx3) -> HxW uint8`` FASHN label map, computed by the Woobi AI service."""

    def __init__(self, base_url: str = DEFAULT_URL, timeout: float = 60.0):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout

    def health(self) -> dict:
        try:
            with urllib.request.urlopen(f"{self.base_url}/api/ai/health", timeout=5) as r:
                return {"reachable": True, "url": self.base_url, **json.loads(r.read()).get("data", {})}
        except Exception as exc:  # noqa: BLE001
            return {"reachable": False, "url": self.base_url, "error": str(exc)}

    def predict(self, image) -> np.ndarray:
        rgb = np.asarray(image.convert("RGB") if isinstance(image, Image.Image) else image, dtype=np.uint8)
        h, w = rgb.shape[:2]
        buf = io.BytesIO()
        Image.fromarray(rgb).save(buf, format="PNG")
        boundary = uuid.uuid4().hex
        body = (f"--{boundary}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"image.png\"\r\n"
                f"Content-Type: image/png\r\n\r\n").encode() + buf.getvalue() + f"\r\n--{boundary}--\r\n".encode()
        req = urllib.request.Request(f"{self.base_url}/api/ai/tryon/parse", data=body, method="POST",
                                     headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
        try:
            with urllib.request.urlopen(req, timeout=self.timeout) as r:
                payload = json.loads(r.read())
        except urllib.error.HTTPError as exc:
            raise HumanParserUnavailable(f"Woobi AI parse failed ({exc.code}): {exc.read()[:300]!r}") from exc
        except OSError as exc:
            raise HumanParserUnavailable(
                f"Woobi AI service not reachable at {self.base_url} ({exc}). Start it with "
                "services/woobi-ai/scripts/windows/run_api.ps1 or set WOOBI_AI_URL.") from exc
        if not payload.get("success"):
            raise HumanParserUnavailable(f"Woobi AI parse error: {payload.get('error')}: {payload.get('message')}")
        labels = Image.open(io.BytesIO(base64.b64decode(payload["data"]["labels_png_b64"])))
        if labels.size != (w, h):
            labels = labels.resize((w, h), Image.NEAREST)
        return np.asarray(labels, dtype=np.uint8)
