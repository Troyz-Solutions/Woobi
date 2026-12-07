# FASHN VTON v1.5: Efficient Maskless Virtual Try-On in Pixel Space

<div align="center">
  <a href="https://fashn.ai/research/vton-1-5"><img src='https://img.shields.io/badge/Project-Page-1A1A1A?style=flat' alt='Project Page'></a>&ensp;
  <a href='https://huggingface.co/fashn-ai/fashn-vton-1.5'><img src='https://img.shields.io/badge/Hugging%20Face-Model-FFD21E?style=flat&logo=HuggingFace&logoColor=FFD21E' alt='Hugging Face Model'></a>&ensp;
  <a href="https://huggingface.co/spaces/fashn-ai/fashn-vton-1.5"><img src='https://img.shields.io/badge/Hugging%20Face-Spaces-FFD21E?style=flat&logo=HuggingFace&logoColor=FFD21E' alt='Hugging Face Spaces'></a>&ensp;
  <a href=""><img src='https://img.shields.io/badge/arXiv-Coming%20Soon-b31b1b?style=flat&logo=arXiv&logoColor=b31b1b' alt='arXiv'></a>&ensp;
  <a href="LICENSE"><img src='https://img.shields.io/badge/License-Apache--2.0-gray?style=flat' alt='License'></a>
</div>

by [FASHN AI](https://fashn.ai)

Virtual try-on model that generates photorealistic images directly in pixel space without requiring segmentation masks.

<p align="center">
  <img src="https://static.fashn.ai/repositories/fashn-vton-v15/results/hero_collage.webp" alt="FASHN VTON v1.5 examples" width="900">
</p>

This repo contains minimal inference code to run virtual try-on with the FASHN VTON v1.5 model weights. Given a person image and a garment image, the model generates a photorealistic image of the person wearing the garment. Supports both model photos and flat-lay product shots as garment inputs.

---

## Woobi changes (2026-12-07): no non-commercial human parser by default

Upstream FASHN VTON depends on `fashn-human-parser`. That package and its weights are under the **NVIDIA Source Code License for SegFormer**, which permits **research or evaluation use only (non-commercial)**. The try-on model and DWPose are Apache-2.0. Woobi made the smallest change that keeps the parser out of the commercial path:

| File | Change |
|---|---|
| `src/fashn_vton/labels.py` (new, Apache-2.0) | The 18 label names/ids and the category → body-coverage tables, identical to fashn-human-parser 0.1.1. These are plain constants, no model code. |
| `src/fashn_vton/preprocessing/agnostic.py`, `src/fashn_vton/pipeline.py` | Import those constants from `.labels` instead of `fashn_human_parser`. |
| `src/fashn_vton/pipeline.py` | New optional `TryOnPipeline(..., human_parser=...)`: any object with `predict(rgb) -> HxW label map`. If none is given, `FashnHumanParser` is imported **lazily**, so only research setups that install it ever load it. |
| `src/fashn_vton/remote_parser.py` (new, Apache-2.0) | `WoobiAiHumanParser`: gets the label map from the local Woobi AI service (`POST http://127.0.0.1:8765/api/ai/tryon/parse`), built from Apache-2.0 MediaPipe models. Standard library + numpy + Pillow only. |
| `server.py` | Uses `WoobiAiHumanParser` by default (`FASHN_VTON_HUMAN_PARSER=woobi-ai`). `/health` reports the parser and whether Woobi AI is reachable; a try-on returns **503** if it is not. `FASHN_VTON_HUMAN_PARSER=fashn` restores the upstream parser (research only). |
| `pyproject.toml` | `fashn-human-parser` moved from the dependencies to an optional `research` extra. |
| `scripts/download_weights.py` | Skips the parser weights when the package is not installed. |

**Running the sidecar:** start Woobi AI first (`services/woobi-ai/scripts/windows/run_api.ps1`), or set `WOOBI_AI_URL`. Then run `python server.py`.

**Research only:** to use FASHN's own parser, run `pip install -e ".[research]"` and set `FASHN_VTON_HUMAN_PARSER=fashn`. This is subject to the NVIDIA licence, so it is not for production.

**Quality:** this was measured on one person/garment pair at 504×336 (`services/woobi-ai/MODEL_CATALOG.md`). In the default `segmentation_free=True` mode, the output matches the upstream parser closely (MAE 2.4/255). With a flat-lay garment, the parse map is not used at all. Masked mode (`segmentation_free=False`) shows artefacts with the MediaPipe map.

---

## Local Installation

We recommend using a virtual environment:

```bash
git clone https://github.com/fashn-AI/fashn-vton-1.5.git
cd fashn-vton-1.5
python -m venv .venv && source .venv/bin/activate
pip install -e .
```

**Note:** Installation includes `onnxruntime-gpu` for GPU-accelerated pose detection. Ensure CUDA is properly configured on your system. For CPU-only environments, replace with the CPU version:

```bash
pip uninstall onnxruntime-gpu && pip install onnxruntime
```

---

## Model Weights

Download the required model weights (~2 GB total):

```bash
python scripts/download_weights.py --weights-dir ./weights
```

This downloads:
- `model.safetensors` — TryOnModel weights from [HuggingFace](https://huggingface.co/fashn-ai/fashn-vton-1.5)
- `dwpose/` — DWPose ONNX models for pose detection

**Note (Woobi):** the upstream human parser (~244 MB, non-commercial) is no longer installed by default. See "Woobi changes" above. With the `research` extra installed, its weights download on first use to the HuggingFace cache folder (set `HF_HOME` to change the location).

---

## Usage

```python
from fashn_vton import TryOnPipeline
from PIL import Image

# Initialize pipeline (automatically uses GPU if available)
pipeline = TryOnPipeline(weights_dir="./weights")

# Load images
person = Image.open("examples/data/model.webp").convert("RGB")
garment = Image.open("examples/data/garment.webp").convert("RGB")

# Run inference
result = pipeline(
    person_image=person,
    garment_image=garment,
    category="tops",  # "tops" | "bottoms" | "one-pieces"
)

# Save output
result.images[0].save("output.png")
```

### CLI

```bash
python examples/basic_inference.py \
    --weights-dir ./weights \
    --person-image examples/data/model.webp \
    --garment-image examples/data/garment.webp \
    --category tops
```

**Note:** The pipeline automatically uses GPU if available. The try-on model weights are stored in bfloat16 and will run in bf16 precision on Ampere+ GPUs (RTX 30xx/40xx, A100, H100). On older hardware or CPU, weights are converted to float32.

See [`examples/basic_inference.py`](examples/basic_inference.py) for additional options.

---

## Categories

| Category | Description |
|----------|-------------|
| `tops` | Upper body: t-shirts, blouses, jackets |
| `bottoms` | Lower body: pants, skirts, shorts |
| `one-pieces` | Full body: dresses, jumpsuits |

---

## API

FASHN provides a suite of [fashion AI APIs](https://fashn.ai/products/api) including virtual try-on, model generation, image-to-video, and more. See the [docs](https://docs.fashn.ai/) to get started.

---

## Citation

If you use FASHN VTON v1.5 in your research, please cite:

```bibtex
@article{bochman2026fashnvton,
  title={FASHN VTON v1.5: Efficient Maskless Virtual Try-On in Pixel Space},
  author={Bochman, Dan and Bochman, Aya},
  journal={arXiv preprint},
  year={2026},
  note={Paper coming soon}
}
```

---

## License

Apache-2.0. See [LICENSE](LICENSE) for details.

**Third-party components:**
- [DWPose](https://github.com/IDEA-Research/DWPose) (Apache-2.0)
- [YOLOX](https://github.com/Megvii-BaseDetection/YOLOX) (Apache-2.0)
- [fashn-human-parser](https://github.com/fashn-AI/fashn-human-parser) ([License](https://github.com/fashn-AI/fashn-human-parser?tab=readme-ov-file#license): NVIDIA SegFormer, non-commercial). **Optional `research` extra only since the Woobi change; not installed or imported by default.**
- Woobi AI human parser (default, via `remote_parser.py`): MediaPipe selfie_multiclass + pose landmarker (Apache-2.0)

