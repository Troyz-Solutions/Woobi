# Woobi AI — local, zero-cloud-cost AI services

A self-contained Python service for Woobi:

- garment classification and attributes
- garment segmentation
- human pose estimation
- outfit geometry
- GLB inspection
- an honest try-on feasibility check

It is built for an **RTX 3050 Laptop (4 GB VRAM) / 16 GB RAM** machine and runs fully on CPU when there is no GPU. No paid APIs, no cloud, no keys.

| Doc | Contents |
|---|---|
| [HARDWARE_AUDIT.md](HARDWARE_AUDIT.md) | What is verified about the hardware and how to run the audit |
| [MODEL_CATALOG.md](MODEL_CATALOG.md) | Every model: licence, size, RAM/VRAM, measured speed, limitations |
| [DATASET_CATALOG.md](DATASET_CATALOG.md) | Datasets: size, annotations, licence, status |
| [LICENSE_AUDIT.md](LICENSE_AUDIT.md) | Commercial-use decisions, with evidence |
| [integration/WOOBI_INTEGRATION.md](integration/WOOBI_INTEGRATION.md) | API design and how it plugs into Woobi |
| [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) | What is done, what is pending, and how to resume |
| [reports/FINAL_IMPLEMENTATION_REPORT.md](reports/FINAL_IMPLEMENTATION_REPORT.md) | Final report |

## Layout

```
services/woobi-ai/                 code (in git)
  src/woobi_ai/
    shared/              config, hardware/memory monitor, image I/O, model cache, errors
    fashion_intelligence/ classifier (MediaPipe | CLIP), colour, pattern, outfit geometry
    garment_segmentation/ person (MediaPipe multiclass) + product (GrabCut) segmentation
    pose_estimation/     MediaPipe pose, normalisation, measurements, visualisation
    virtual_tryon/       feasibility + guarded 501 endpoint
    three_d_intelligence/ GLB inspector, pose -> Woobi mannequin bones
    api/                 FastAPI app (python -m woobi_ai.api)
  scripts/               audit, setup (Windows), model/dataset download, health check, benchmark
  tests/                 44 tests (pytest), writes reports/test_results_<os>.json
  integration/           JS client + integration architecture
  reports/               audits, performance, test results, final report

C:\Woobi-AI\  (WOOBI_AI_HOME, outside git)
  .venv  models\mediapipe  models\hf  datasets\  examples\  logs\  reports\
```

## Windows setup (on the laptop)

From the Woobi repo root, run these three steps in order.

1. Audit. This is read-only and installs nothing:

```powershell
powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\audit.ps1
```

2. Set up. This creates `C:\Woobi-AI`, the venv, PyTorch matched to your driver, the models (~39 MB), then runs the tests and benchmark:

```powershell
powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\setup.ps1
```

3. Run the API at http://127.0.0.1:8765/docs:

```powershell
powershell -ExecutionPolicy Bypass -File services\woobi-ai\scripts\windows\run_api.ps1
```

Prerequisite: Python 3.11 from python.org, with the *py launcher* option ticked. `setup.ps1` stops with a message if Python is missing, and never installs system software itself. `-ExecutionPolicy Bypass` affects that one process only.

Zero-shot attributes (`/api/ai/fashion/classify?backend=clip`): `setup.ps1` downloads **Marqo-FashionSigLIP** (815 MB) when CUDA works, or **CLIP ViT-B/32** (577 MB) on CPU-only machines. That matches the API's `auto` choice. Skip the download with `-SkipZeroShot`, or download by hand:

```powershell
C:\Woobi-AI\.venv\Scripts\python.exe services\woobi-ai\scripts\download_models.py --fashion-siglip   # or --clip
```

```powershell
C:\Woobi-AI\.venv\Scripts\python.exe services\woobi-ai\scripts\clip_eval.py   # evaluates the model the API would use
```

**Neckline** is unreliable with both models, so the API returns it only when its confidence is above 0.6. Below that it appears under `suppressed_attributes` instead.

## Linux / macOS

```bash
cd services/woobi-ai && python3.11 -m venv .venv && .venv/bin/pip install -r requirements.txt -e .
```

```bash
.venv/bin/python scripts/download_models.py && .venv/bin/python scripts/make_examples.py
```

```bash
./scripts/run_tests.sh
```

On headless Linux, MediaPipe also needs `libegl1` and `libgles2`.

## Python usage

```python
from woobi_ai.fashion_intelligence.classifier import classify
from woobi_ai.garment_segmentation.segmenter import segment_garment
from woobi_ai.pose_estimation.estimator import estimate_pose
from woobi_ai.fashion_intelligence.outfit import analyze_outfit

classify("shirt.jpg")                         # category, confidence, colours, pattern
segment_garment("shirt.jpg", mode="product")  # mask/cutout PNG (base64), bbox, contour
estimate_pose("person.jpg")                   # 33 keypoints, normalised pose, visualisation
analyze_outfit("person.jpg")                  # sleeve length, leg coverage, garment colours
```

## Configuration (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `WOOBI_AI_HOME` | `C:\Woobi-AI` (Windows) / `.woobi-ai-home` | Models, datasets, logs, examples |
| `WOOBI_AI_DEVICE` | `auto` | `auto` / `cpu` / `cuda` for PyTorch models |
| `WOOBI_AI_MAX_SIDE` | `1024` | Downscale inputs to this longest side |
| `WOOBI_AI_MAX_UPLOAD_MB` | `15` | Upload limit |
| `WOOBI_AI_MIN_FREE_VRAM_MB` | `700` | Below this, use CPU instead of the GPU |
| `WOOBI_AI_MIN_FREE_RAM_MB` | `1024` | Refuse model loads below this |
| `WOOBI_AI_MIN_FREE_DISK_GB` | `20` | Refuse downloads that would go below this |
| `WOOBI_AI_UNLOAD_AFTER_INFERENCE` | `0` | Free PyTorch models after each call |
| `WOOBI_AI_CLIP_MODEL` | `auto` | Zero-shot model. `auto` = `Marqo/marqo-fashionSigLIP` when CUDA is available and it is downloaded, else `openai/clip-vit-base-patch32`. Set an id to force one |
| `WOOBI_AI_CLIP_REVISION` | (pinned) | Hugging Face revision for the CLIP model. Defaults to the safetensors revision of CLIP ViT-B/32 |
| `WOOBI_AI_NECKLINE_MIN_CONFIDENCE` | `0.6` | The API hides neckline at or below this confidence |

## Rules this service follows

- Only one inference runs at a time.
- Batch size is 1.
- Only dedicated VRAM is counted.
- There is a CPU fallback everywhere.
- Weights are SHA-256 pinned.
- No background training.
- No downloads without a disk check.
- It listens on localhost only.
