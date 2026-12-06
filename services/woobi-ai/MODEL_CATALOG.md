# Model catalogue — Woobi AI

Target hardware: an RTX 3050 Laptop GPU with **4 GB dedicated VRAM** and 16 GB RAM (≈5.5 GB free in practice).

How to read the "Tested" column:

- **Tested (CPU)** means the model ran and passed assertions in the build container (Linux, 4 vCPU, no GPU). Numbers come from `reports/performance_linux.md`.
- **Not tested** means the code path exists but the real weights were not run.

Nothing in this file claims GPU results. They must come from running `scripts/benchmark.py --clip` on the laptop.

## In use (baseline: commercially usable, CPU, tiny)

| Model | Source | Licence | Disk | RAM (measured) | VRAM | Speed, 4 vCPU (measured) | Tested | Limitations |
|---|---|---|---|---|---|---|---|---|
| Pose Landmarker lite (float16) | storage.googleapis.com/mediapipe-models/pose_landmarker | Apache-2.0 | 5.5 MB | +69 MB | 0 (CPU/XNNPACK) | 40 ms warm, 105 ms cold | ✅ CPU, 33 landmarks, anatomical checks pass | One person per image. Low-light and heavy occlusion reduce visibility scores. World coordinates are approximate |
| selfie_multiclass_256x256 | …/image_segmenter/selfie_multiclass_256x256 | Apache-2.0 | 15.6 MB | <5 MB extra | 0 | 108 ms | ✅ CPU, clothes mask and upper/lower split on a real photo | A single "clothes" class (no shirt/trousers/dress labels). The upper/lower split comes from the pose hip line. Model input is 256 px, so edges are soft. Needs a real human: stylised Woobi renders are not recognised as people |
| EfficientNet-Lite0 (ImageNet) | …/image_classifier/efficientnet_lite0 | Apache-2.0 | 17.7 MB | ~+127 MB (incl. runtime) | 0 | 19 ms | ✅ CPU, synthetic flat-lays and real photos | ImageNet apparel classes only, mapped to 18 Woobi categories. Weak on flat-lays: raw probabilities are low (0.01–0.17), so confidence is reported relative to apparel mass. Cannot detect sleeve or neckline |
| OpenCV GrabCut | built-in | Apache-2.0 | 0 | ~0 | 0 | 350 ms at 512 px | ✅ IoU > 0.95 vs ground truth | Needs a plain, contrasting background. Not for busy scenes |
| k-means colour (CIELAB) and pattern heuristic | this package | Woobi | 0 | ~0 | 0 | included in classify (~460 ms total with segmentation) | ✅ solid / striped / checked / beige-solid all correct | Pattern is a heuristic (edge orientation). It cannot detect floral or graphic prints |

All three MediaPipe models together: **≈ 0.42 GB process RSS** in the running API.

## Optional (implemented, needs weights)

| Model | Source | Licence | Disk | Expected VRAM | Expected RAM | Tested | Notes |
|---|---|---|---|---|---|---|---|
| CLIP ViT-B/32 zero-shot | huggingface.co/openai/clip-vit-base-patch32 | MIT (unverified) | ~600 MB | ~0.4 GB fp16 (estimate) | ~1.5 GB | ⚠️ Code path tested on CPU with a tiny random CLIP. **Real weights not tested** (HF blocked in the build env). GPU fp16 path not tested (no GPU) | Adds category, pattern, sleeve, neckline and style. Falls back to CPU on low VRAM or OOM. Install with `python scripts/download_models.py --clip`, then `python scripts/benchmark.py --clip` |

## Evaluated, not adopted

| Model | Licence | Fits 4 GB? | Verdict |
|---|---|---|---|
| Marqo-FashionSigLIP (~200M params) | Apache-2.0 (unverified) | Likely (~0.8 GB fp16) | Best next upgrade for fashion attributes. Verify the licence, then swap in via `WOOBI_AI_CLIP_MODEL` (needs an open_clip loader; not implemented yet) |
| SegFormer-B2 clothes (mattmdjaga) | MIT card, ATR training data | Yes (~0.3 GB) | 18 fine-grained clothing classes. Blocked on training-data provenance (ATR is research-only) |
| RTMPose / DWPose (ONNX) | Apache-2.0 | Yes | Higher accuracy than MediaPipe and already used inside FASHN VTON. Adopt if MediaPipe accuracy is insufficient |
| YOLO11-pose / -seg | AGPL-3.0 | Yes | Excluded: licence |
| FASHN VTON v1.5 | Apache-2.0 (README) | Uncertain: ~2 GB bf16 weights + activations | See Module D. Benchmark on the laptop at 512 px with offload |
| IDM-VTON, OOTDiffusion, CatVTON | CC BY-NC-SA | No (8–16 GB+) | Excluded: licence and VRAM |
| Hunyuan3D-2.1 | Tencent community licence | No (≈10 GB shape, more for texture) | External compute only, after legal review |
| TripoSR / InstantMesh (image to 3D) | MIT / Apache-2.0 (unverified) | Marginal / no (~6 GB+) | Research on external GPU; not on this laptop |

## Optimisation rules applied in code

- Images are downscaled to ≤ 1024 px (`WOOBI_AI_MAX_SIDE`). GrabCut works at ≤ 512 px. MediaPipe models run at their native 256 px.
- Batch size is 1. One inference runs at a time: an asyncio semaphore in the API plus a GPU lock in `gpu_job`.
- PyTorch models use fp16 on CUDA and fp32 on CPU. The device is chosen only if free **dedicated** VRAM ≥ `WOOBI_AI_MIN_FREE_VRAM_MB` (700). OOM falls back to CPU.
- Models are loaded lazily and can be dropped: `POST /api/ai/models/unload`, or `WOOBI_AI_UNLOAD_AFTER_INFERENCE=1`.
- PyTorch is never imported just to read memory statistics. Importing it costs about 0.5 GB RSS; this was measured and fixed.
- RAM and disk are checked before model loads and downloads.
