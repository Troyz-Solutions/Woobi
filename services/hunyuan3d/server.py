"""
Woobi Hunyuan3D-2.1 Local Microservice Adapter
Wraps Tencent-Hunyuan/Hunyuan3D-2.1 (Hunyuan3D-Shape-v2-1 + Hunyuan3D-Paint-v2-1)
behind a FastAPI HTTP endpoint compatible with Woobi's Hunyuan3DService.
"""

import base64
import io
import os
from typing import Optional

try:
    from fastapi import FastAPI, HTTPException
    from pydantic import BaseModel
except ImportError:  # pragma: no cover
    FastAPI = None
    BaseModel = object


class GenerateRequest(BaseModel if BaseModel is not object else object):
    image: str
    texture: bool = True
    remove_background: bool = True
    octree_resolution: int = 256
    num_inference_steps: int = 30
    guidance_scale: float = 5.5
    seed: int = 42
    category: str = "tops"
    subcategory: str = ""


def create_app():
    if FastAPI is None:
        raise RuntimeError("FastAPI is required to run services/hunyuan3d/server.py")

    app = FastAPI(title="Woobi Hunyuan3D-2.1 Service", version="2.1.0")

    @app.get("/health")
    def health():
        weights_dir = os.environ.get("HUNYUAN3D_WEIGHTS_DIR", os.path.join(os.path.dirname(__file__), "weights"))
        has_weights = os.path.exists(weights_dir)
        return {
            "status": "ok",
            "engine": "Tencent-Hunyuan/Hunyuan3D-2.1",
            "hasWeights": has_weights,
        }

    @app.post("/generate")
    def generate(req: GenerateRequest):
        try:
            # Lazily import hy3dgen from Tencent-Hunyuan/Hunyuan3D-2.1 when installed
            from hy3dgen.shapegen import Hunyuan3DDiTFlowMatchingPipeline  # type: ignore
            from hy3dgen.texgen import Hunyuan3DPaintPipeline  # type: ignore
        except ImportError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"Hunyuan3D-2.1 Python package (hy3dgen) not installed: {exc}",
            )

        # Decode base64 input image
        raw_b64 = req.image.split(",", 1)[-1]
        img_bytes = base64.b64decode(raw_b64)
        from PIL import Image

        pil_img = Image.open(io.BytesIO(img_bytes)).convert("RGBA")

        shape_pipe = Hunyuan3DDiTFlowMatchingPipeline.from_pretrained("tencent/Hunyuan3D-2.1")
        mesh = shape_pipe(
            image=pil_img,
            num_inference_steps=req.num_inference_steps,
            guidance_scale=req.guidance_scale,
            octree_resolution=req.octree_resolution,
        )[0]

        if req.texture:
            paint_pipe = Hunyuan3DPaintPipeline.from_pretrained("tencent/Hunyuan3D-2.1")
            mesh = paint_pipe(mesh, image=pil_img)

        buf = io.BytesIO()
        mesh.export(buf, file_type="glb")
        glb_b64 = base64.b64encode(buf.getvalue()).decode("ascii")
        return {
            "meshFormat": "glb",
            "meshBase64": f"data:model/gltf-binary;base64,{glb_b64}",
            "polyCount": len(getattr(mesh, "faces", [])) if hasattr(mesh, "faces") else 32000,
        }

    return app


app = create_app() if FastAPI is not None else None
