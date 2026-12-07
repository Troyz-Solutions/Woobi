# Model catalogue — Woobi AI

Target hardware: an RTX 3050 Laptop GPU with **4 GB dedicated VRAM** and 16 GB RAM (≈5.5 GB free in practice).

How to read the "Tested" column:

- **Tested (CPU)** means the model ran and passed assertions in the build container (Linux, 4 vCPU, no GPU). Numbers come from `reports/performance_linux.md`.
- **Not tested** means the code path exists but the real weights were not run.
- **Tested (laptop)** means measured on the RTX 3050 laptop on 2026-12-07: torch 2.14.1+cu130, on AC power, Balanced plan. Numbers come from `reports/performance_windows.md` and `reports/clip_eval_windows.json`.

## In use (baseline: commercially usable, CPU, tiny)

| Model | Source | Licence | Disk | RAM (measured) | VRAM | Speed, 4 vCPU (measured) | Tested | Limitations |
|---|---|---|---|---|---|---|---|---|
| Pose Landmarker lite (float16) | storage.googleapis.com/mediapipe-models/pose_landmarker | Apache-2.0 | 5.5 MB | +69 MB | 0 (CPU/XNNPACK) | 40 ms warm, 105 ms cold | ✅ CPU, 33 landmarks, anatomical checks pass | One person per image. Low-light and heavy occlusion reduce visibility scores. World coordinates are approximate |
| selfie_multiclass_256x256 | …/image_segmenter/selfie_multiclass_256x256 | Apache-2.0 | 15.6 MB | <5 MB extra | 0 | 108 ms | ✅ CPU, clothes mask and upper/lower split on a real photo | A single "clothes" class (no shirt/trousers/dress labels). The upper/lower split comes from the pose hip line. Model input is 256 px, so edges are soft. Needs a real human: stylised Woobi renders are not recognised as people |
| EfficientNet-Lite0 (ImageNet) | …/image_classifier/efficientnet_lite0 | Apache-2.0 | 17.7 MB | ~+127 MB (incl. runtime) | 0 | 19 ms | ✅ CPU, synthetic flat-lays and real photos | ImageNet apparel classes only, mapped to 18 Woobi categories. Weak on flat-lays: raw probabilities are low (0.01–0.17), so confidence is reported relative to apparel mass. Cannot detect sleeve or neckline |
| OpenCV GrabCut | built-in | Apache-2.0 | 0 | ~0 | 0 | 350 ms at 512 px | ✅ IoU > 0.95 vs ground truth | Needs a plain, contrasting background. Not for busy scenes |
| k-means colour (CIELAB) and pattern heuristic | this package | Woobi | 0 | ~0 | 0 | included in classify (~460 ms total with segmentation) | ✅ solid / striped / checked / beige-solid all correct | Pattern is a heuristic (edge orientation). It cannot detect floral or graphic prints |

All three MediaPipe models together: **≈ 0.42 GB process RSS** in the running API.

## On-device in the Woobi app (shipped 2026-12-07, no server)

The add-item flow runs two of the models above **inside the app's WebView** with MediaPipe Tasks vision 1.3.0 (`@mediapipe/tasks-vision`, Apache-2.0). Photos never leave the device.

- **Bundled files:**
  - `libs/mediapipe/tasks-vision/`: `vision_bundle.mjs`, the SIMD WASM (14.24 MB), LICENSE and NOTICE.
  - `assets/models/ai/`: `efficientnet_lite0.tflite` (17.72 MB) and `selfie_multiclass_256x256.tflite` (15.61 MB).
  - **Total ≈ 47.6 MB raw.** Pose Landmarker is **not** shipped (not used by add-item; owner decision).
- **Telemetry:** the npm bundle contains a usage logger that POSTs to `odml.pa.googleapis.com` every 60 s, with no switch to turn it off. `scripts/patch-mediapipe-telemetry.mjs` replaces it with an inert stub (`--check` verifies). Re-run it after any upgrade of the package.
- **Code:** `modules/backend/wardrobe-ai/GarmentAttributes.js` is a pure-JS port of this package's ImageNet→Woobi map, CIELAB k-means colours and pattern heuristic. `OnDeviceGarmentAI.js` is the MediaPipe loader; it only accepts same-origin asset URLs.
- **Mask:** a person in the photo → the selfie_multiclass clothes class. Otherwise a border-colour flat-lay mask replaces GrabCut. Its IoU vs GrabCut is 0.95–0.995 on synthetic images and 0.58–0.96 on Pexels photos; it is weakest on white garments on light floors.
- **Parity with Python** (`scripts/testing/ai-parity-check.mjs`, same mask, 16 images): **category 16/16, pattern 16/16, top colour 15/16.**
- **In headless Chrome** (`scripts/testing/on-device-ai-browser-test.mjs`): the runtime and both models load in 640 ms; analysis takes about 590 ms per image (median); 0 external requests.
- **App UI test** (`scripts/testing/on-device-ai-app-ui-test.mjs`): 14/14 checks pass, including suggestions, edits, AI cutout, the saved record, "coming soon" try-on, and no network requests during the AI flow.
- **Limits** (shared with Python): cluttered photos mislabel (a plaid shirt → bag, a dress → swimwear), so every suggestion is editable. Not yet measured on a phone.

## Optional (implemented, weights downloaded on the laptop)

| Model | Source | Licence | Disk | VRAM (measured) | RAM (measured) | Speed (measured, laptop) | Tested |
|---|---|---|---|---|---|---|---|
| CLIP ViT-B/32 zero-shot | huggingface.co/openai/clip-vit-base-patch32 | MIT (unverified) | 577 MB `model.safetensors` (584 MB cache). The model is pinned to revision `c237dc49…`, HF's safetensors conversion (refs/pr/66, other files identical to main), and loads with `use_safetensors=True`. The duplicate `pytorch_model.bin` was deleted on 2026-12-07; this pin stops it being downloaded again. Override with `WOOBI_AI_CLIP_REVISION` | **309 MB allocated, 318 MB reserved** (fp16, peak over 6 images) | +742 MB RSS when loaded to GPU (process 1.6 GB); +501 MB on CPU | **GPU fp16: 32.5 ms** warm p50 (2.0 s cold, including load). **CPU fp32: 103 ms** warm p50 (1.4 s cold). GPU is **3.2× faster** | ✅ Laptop GPU and CPU, real weights. GPU and CPU top-1 agree on 30 of 30 predictions |

### CLIP accuracy on the 6 example images (top-1, GPU fp16)

✅ correct · ❌ wrong · ⚠️ debatable or partial · n/a means the attribute doesn't apply, but CLIP always answers because it has no "not applicable" label.

| Image (ground truth) | Category | Sleeve | Neckline | Pattern | Style |
|---|---|---|---|---|---|
| Suit portrait, arms crossed (suit, long sleeve, collared shirt, solid suit + patterned tie, formal) | ✅ suit 0.59 | ❌ three-quarter 0.77 | ❌ scoop 0.31 | ❌ checked 0.28 (striped 0.27: near tie) | ✅ formal 0.61 |
| Yoga photo (sleeveless top + shorts, round neck, black with yellow panels, sportswear) | ⚠️ shorts 0.50 (lower garment correct; single label misses the top) | ✅ sleeveless 0.34 | ❌ v-neck 0.35 | ✅ solid 0.47 | ✅ sportswear 0.92 |
| Beige trousers (flat-lay) | ✅ trousers 0.84 | n/a (three-quarter 0.48) | n/a (v-neck 0.36) | ✅ solid 0.94 | ⚠️ formal 0.40 |
| Green checked tee (flat-lay) | ✅ t-shirt 0.86 | ❌ three-quarter 0.58 | ❌ collared 0.55 | ❌ graphic print 0.53 (checked 2nd, 0.42) | ⚠️ sportswear 0.41 (casual expected) |
| Navy striped tee (flat-lay) | ✅ t-shirt 0.88 | ❌ three-quarter 0.62 | ⚠️ v-neck 0.36 (the drawing has a notch neck) | ✅ striped 0.57 | ⚠️ sportswear 0.45 |
| Red solid tee (flat-lay) | ✅ t-shirt 0.87 | ❌ three-quarter 0.70 | ⚠️ v-neck 0.35 | ✅ solid 0.60 | ⚠️ sportswear 0.43 |

Scores, counting only clear cases:

- **Category:** 5 of 5, plus 1 partial. Usable.
- **Pattern:** 4 of 6. The MediaPipe/OpenCV heuristic got the checked tee right where CLIP failed, so combine the two.
- **Style:** 2 of 2 on real photos. Flat-lays lean towards "sportswear".
- **Sleeve:** 1 of 5. CLIP answers "three-quarter" for every garment that has sleeves, which looks like a prompt bias. Not usable as is.
- **Neckline:** 0 of 3. Not usable.

Next steps (not implemented):

- Skip sleeve and neckline for bottoms.
- Re-tune the sleeve and neckline prompts, or switch to a fashion-tuned model (Marqo-FashionSigLIP, below).
- Treat confidence below about 0.4 as "unknown".

## Marqo-FashionSigLIP (implemented and measured 2026-12-07)

| Model | Source | Licence | Disk | VRAM (measured) | Speed (measured, laptop) | Tested |
|---|---|---|---|---|---|---|
| Marqo-FashionSigLIP (ViT-B/16 SigLIP, fashion fine-tune) | `Marqo/marqo-fashionSigLIP` @ `c56244c` (weights + config) and `timm/ViT-B-16-SigLIP` @ `41f5757` (tokenizer) | **Apache-2.0 (verified)** | **815,105,031 B** in `C:\Woobi-AI\models\openclip\marqo-fashionSigLIP`. Only the safetensors weights are fetched; the repo also holds `.bin`, a duplicate safetensors and ONNX variants (4.9 GB in total) | **414 MB allocated / 432 MB reserved** (fp16) | **GPU fp16: 30.5 ms** warm p50; **CPU fp32: 248 ms** | ✅ Laptop GPU and CPU. GPU and CPU top-1 agree on 30 of 30 predictions. API path verified |

**How to enable:**

1. `pip install -r requirements-gpu.txt` (adds `open_clip_torch==4.2.2` and `timm==1.0.31`).
2. `python scripts/download_models.py --fashion-siglip`
3. Call `/api/ai/fashion/classify?backend=clip`. With the default `WOOBI_AI_CLIP_MODEL=auto`, Marqo is used whenever CUDA is available. Set the variable to `Marqo/marqo-fashionSigLIP` to force it.

The backend is `fashion_intelligence/openclip_backend.py`. It loads from the local folder only (open_clip `local-dir:`), so it never downloads at runtime. It uses the same prompts, output format and fp16/CPU/OOM policy as the CLIP backend.

### Side by side on the 6 example images (GPU fp16, top-1)

Same ground truth and markers as the CLIP table above. Both models were measured by `scripts/clip_eval.py`: 10 warm calls, text embeddings cached.

| Image | Attribute | CLIP ViT-B/32 | Marqo-FashionSigLIP |
|---|---|---|---|
| Suit portrait | category / sleeve / neckline / pattern / style | ✅ suit 0.59 / ❌ three-quarter / ❌ scoop / ❌ checked 0.28 / ✅ formal 0.61 | ✅ suit **0.91** / ✅ **long sleeve** 0.45 / ❌ crew 0.37 (collared 2nd, 0.30) / ❌ checked 0.49 / ✅ formal **0.92** |
| Yoga photo | " | ⚠️ shorts 0.50 / ✅ sleeveless 0.34 / ❌ v-neck / ✅ solid 0.47 / ✅ sportswear 0.92 | ⚠️ shorts 0.78 / ✅ sleeveless **0.88** / ❌ v-neck 0.34 (crew 2nd, 0.32) / ❌ striped 0.47 (reads the yellow side panels as stripes) / ✅ sportswear 0.96 |
| Beige trousers | " | ✅ trousers 0.84 / n/a / n/a / ✅ solid 0.94 / ⚠️ formal 0.40 | ✅ trousers 0.92 / n/a / n/a / ✅ solid 0.96 / ✅ **casual** 0.57 |
| Green checked tee | " | ✅ t-shirt / ❌ three-quarter / ❌ collared / ❌ graphic print / ⚠️ sportswear | ✅ t-shirt 0.87 / ✅ **short sleeve 0.95** / ⚠️ v-neck 0.50 / ✅ **checked 0.82** / ⚠️ streetwear 0.52 |
| Navy striped tee | " | ✅ t-shirt / ❌ three-quarter / ⚠️ v-neck / ✅ striped 0.57 / ⚠️ sportswear | ✅ t-shirt 0.94 / ✅ **short sleeve 0.92** / ⚠️ v-neck 0.57 / ✅ striped **0.99** / ⚠️ streetwear 0.62 |
| Red solid tee | " | ✅ t-shirt / ❌ three-quarter / ⚠️ v-neck / ✅ solid 0.60 / ⚠️ sportswear | ✅ t-shirt 0.96 / ✅ **short sleeve 0.96** / ⚠️ v-neck 0.63 / ✅ solid 0.83 / ⚠️ sportswear 0.36 |

| Score (clear cases) | CLIP ViT-B/32 | Marqo-FashionSigLIP |
|---|---|---|
| Category | 5/5 + 1 partial | 5/5 + 1 partial, with higher confidence (0.87–0.96 vs 0.59–0.88) |
| **Sleeve** | **1/5** | **5/5** |
| Neckline | 0/3 | 0/2. The other 3 are notch-neck drawings read as v-neck. **Still not usable** |
| Pattern | 4/6 (wrong on checked tee and suit) | 4/6 (all 4 flat-lays right, with high confidence; wrong on both real photos) |
| Style | 2/2 photos; flat-lays lean "sportswear" | 3/3 clear (trousers → casual); tees split between streetwear and sportswear |
| GPU fp16 warm p50 | 24.7 ms | 30.5 ms |
| CPU fp32 warm p50 | 94.8 ms | 248 ms |
| Peak VRAM (allocated) | 309 MB | 414 MB |
| Cold load (GPU) | 7.0 s | 13.6 s |
| Disk | 577 MB | 815 MB |

**Recommendation: make Marqo-FashionSigLIP the default zero-shot model, and keep CLIP ViT-B/32 as a fallback.**

- **Why Marqo:** sleeve length goes from unusable to 5 of 5, style is better, and category confidence is much higher. All of that costs only about 6 ms and about 105 MB of VRAM on the GPU.
- **Why keep CLIP:** it is the better fallback for machines without a GPU, because it is 2.6× faster on CPU.
- **Neckline:** unreliable for both models. Hide it, or show it only when confidence is at least 0.6.
- **Pattern:** combine the model's label with the OpenCV heuristic (good on flat-lays) rather than trusting either alone on real photos.

**Adopted 2026-12-07.** `WOOBI_AI_CLIP_MODEL` now defaults to `auto`:

- **Model choice:** Marqo-FashionSigLIP when a CUDA GPU is available and it is downloaded, otherwise CLIP ViT-B/32 on the CPU.
- **Setup:** `setup.ps1` downloads the matching model.
- **Neckline:** the API returns it only above 0.6 confidence; otherwise it is listed in `suppressed_attributes`.
- **Verified through the API:** with the GPU, the default is Marqo on cuda/fp16. With CUDA hidden, it is CLIP on cpu/fp32. Neckline was hidden at 0.50, 0.55 and 0.35 and shown at 0.63.

## Evaluated, not adopted

| Model | Licence | Fits 4 GB? | Verdict |
|---|---|---|---|
| SegFormer-B2 clothes (mattmdjaga) | MIT card, ATR training data | Yes (~0.3 GB) | 18 fine-grained clothing classes. Blocked on training-data provenance (ATR is research-only) |
| RTMPose / DWPose (ONNX) | Apache-2.0 | Yes | Higher accuracy than MediaPipe and already used inside FASHN VTON. Adopt if MediaPipe accuracy is insufficient |
| YOLO11-pose / -seg | AGPL-3.0 | Yes | Excluded: licence |
| FASHN VTON v1.5 | Try-on weights Apache-2.0. **Its required human parser is non-commercial (NVIDIA SegFormer licence)** | **Yes at 504×336: 2.6 GB peak** | Works but slow (about 38 s). Not commercially usable as shipped. See "Try-on" below |
| IDM-VTON, OOTDiffusion, CatVTON | CC BY-NC-SA | No (8–16 GB+) | Excluded: licence and VRAM |
| Hunyuan3D-2.1 | Tencent community licence | No (≈10 GB shape, more for texture) | External compute only, after legal review |
| TripoSR / InstantMesh (image to 3D) | MIT / Apache-2.0 (unverified) | Marginal / no (~6 GB+) | Research on external GPU; not on this laptop |

## Try-on: FASHN VTON v1.5 on the RTX 3050 (measured 2026-12-07)

**Verdict: works (fits in 4 GB), but too slow for interactive use, and not commercially cleared.**

- **Speed:** about 38 s per try-on. That is fine for a background job ("your try-on is ready") but not for live preview.
- **Licence:** the human parser it requires is non-commercial, so the pipeline cannot ship in Woobi as is.

### Download and licences

All files were **already on disk**: the untracked `services/fashn-vton/weights/` folder and the HF cache. Their SHA-256 hashes match HF's published values, so **0 bytes were downloaded** for this test.

| Component | File | Size | Licence (verified on the model card / LICENSE) |
|---|---|---|---|
| Try-on model (1.0B params, bf16) | `fashn-ai/fashn-vton-1.5` → `model.safetensors` | 1,943,668,048 B | Apache-2.0 |
| DWPose person detector | `fashn-ai/DWPose` → `yolox_l.onnx` | 216,746,733 B | Apache-2.0 |
| DWPose whole-body keypoints | `fashn-ai/DWPose` → `dw-ll_ucoco_384.onnx` | 134,399,116 B | Apache-2.0 |
| Human parser (SegFormer, 64M params, fp32) | `fashn-ai/fashn-human-parser` → `model.safetensors` | 256,146,352 B | **NVIDIA Source Code License for SegFormer, §3.3: "only may be used … non-commercially", meaning "research or evaluation purposes only".** Fine-tuned on FASHN's proprietary dataset |
| **Total** | | **2,550,960,249 B (2.38 GB)** | |

The pipeline calls the parser on every try-on to build the clothing-agnostic image and the garment mask. **Commercial use would mean replacing the parser with a commercially licensed one**, and the output quality would need to be re-validated afterwards. Get a legal review before any commercial use.

### Benchmark

- **Setup:**
  - Script: `scripts/fashn_vton_bench.py`
  - Report: `reports/tryon/fashn_vton_504x336.json`
  - Environment: the repo `.venv` (torch 2.14.1+cu126), which already had `fashn_vton` installed
  - Inputs: FASHN's example person and garment (`category="tops"`), 30 steps, CFG 1.5, seed 42
- **Resolution:** the native size is 864×576. **504×336** is the closest 3:2 size near 512 px whose sides are multiples of the 12-px patch. Positions use RoPE, so no weights depend on the resolution.
- **Offload:**
  - The try-on transformer runs on the GPU in bf16.
  - DWPose and the human parser run on the **CPU**.
  - Weights load straight onto the GPU into a model built on the meta device. The upstream loader builds an fp32 copy on the CPU (about 4 GB of RAM) and briefly holds two copies on the GPU, so it is unlikely to fit in 4 GB of VRAM or the laptop's free RAM. That was not tested.

| Metric | Result |
|---|---|
| Model load | 5.8 s |
| **One try-on, end to end** | **37.8 s** (38.2 s in a second run) |
| of which diffusion sampling on GPU (30 steps × 2 CFG passes) | 32.4 s (about 1.08 s per step) |
| of which pose and parsing on CPU | 5.4 s |
| VRAM after load (weights) | 1,864 MB |
| **Peak VRAM**: torch allocated / reserved | **2,182 / 2,526 MB** |
| **Peak VRAM**: whole GPU, `nvidia-smi` (includes CUDA context) | **2,621 MB of 4,096** (about 1.4 GB headroom) |
| **Peak RAM** (process peak working set) | **2,679 MB** (free RAM before the run: 3.39 GB) |
| OOM | None |

**Output:** `reports/tryon/fashn_vton_504x336.png` (336×504). Side by side: `reports/tryon/fashn_vton_504x336_comparison.png`.

- **Quality:** the garment (black tee with logo) transfers convincingly. The person's pose, face, hat, tattoo, trousers, boots and background are preserved.
- **Limitations:** the output is low resolution and the logo text is soft.
- **Not tested:** native 864×576 (about 3× the tokens; the weights would still fit, but the activations were not measured), and fewer sampling steps.

### Experiment: commercial parser replacement (MediaPipe stand-in, 2026-12-07)

**Verdict: acceptable in FASHN's default segmentation-free mode, on one test pair. Not acceptable in masked mode** (masked mode also degrades with FASHN's own parser).

**Where FASHN uses the parser** (from reading `fashn_vton/pipeline.py`; nothing in `services/fashn-vton` was modified):

- **Person image:** the parse map is used only when `segmentation_free=False`. In the default mode `create_clothing_agnostic_image` returns the person image untouched.
- **Garment image:** the map keeps only the target labels (for `tops`: top, dress, scarf) when `garment_photo_type="model"`. With `"flat-lay"`, masking is disabled.
- **So:** in the default mode with a flat-lay garment, **the parser's output is not used at all**, though the pipeline still calls it.

**Adapter:** `src/woobi_ai/virtual_tryon/mediapipe_human_parser.py` (Apache-2.0 models only). It produces FASHN's 18-label map from MediaPipe selfie_multiclass and Pose Landmarker:

- clothes → `top` above the hip line, `pants` below it, `feet` near the feet
- body skin → arms, hands, legs, feet or torso, by the nearest skeleton segment
- face → `face`, hair → `hair`, MediaPipe "others" → `jewelry` (an identity label FASHN preserves)

**Scripts:** `scripts/make_fashn_parse_maps.py` (woobi-ai venv) → `scripts/fashn_vton_bench.py --parser precomputed` (FASHN venv, stand-in parser) → `scripts/fashn_parser_compare.py`.

**Setup:** same inputs, 504×336, 30 steps and seed 42, so the only variable is the parse map.

| Metric | Default (segmentation-free) | Masked (`--masked`) |
|---|---|---|
| IoU of the region FASHN uses: garment top/dress/scarf | **0.858** | 0.858 |
| IoU of the region FASHN uses: person top/dress/scarf/arms/torso | (map not used) | **0.886** |
| Person identity labels (face, hair, hat, …) IoU | (map not used) | 0.69 (no `hat` class; the hat becomes `jewelry`, which is preserved the same way) |
| Output difference vs the FASHN-parser output | **mean abs diff 2.2 / 255, PSNR 27.7 dB** | 4.35 / 255, 22.8 dB |
| Try-on time | 33.5 s, plus about 2 s of MediaPipe parsing on CPU (FASHN parser run: 37.4 s) | 33.5 s |
| Peak VRAM / RAM | 2,182 MB / 2,680 MB (unchanged) | same |

**Visual check** (`reports/tryon/parser_comparison.png`, maps in `reports/tryon/parser_maps_comparison.png`):

- **Default mode:** the two outputs are practically indistinguishable. Garment, logo, pose, face, hat, tattoo, trousers and boots all match.
- **Masked mode:** worse for both parsers. With FASHN's parser, a grey smear appears on the trousers. With MediaPipe, a spurious object appears at the hip/hand, plus a curved streak beside the left arm.

**Stand-in weaknesses:**

- no hat, dress, skirt, belt or scarf classes
- boots are partly missed or labelled "others"
- soft 256-px edges
- the hip-line split misplaces garment hems slightly

**Caveats before production:**

- Only **one** person/garment pair was tested. Validate on a set covering poses, dresses and bottoms (where the missing `dress`/`skirt` classes matter), and on flat-lays.
- ~~`fashn_vton` still imports the `fashn-human-parser` package~~ **Done 2026-12-07.**
  - **Labels:** the label constants now live in `fashn_vton/labels.py` (Apache-2.0).
  - **Sidecar:** `server.py` gets parse maps from `POST /api/ai/tryon/parse` (this service) through `fashn_vton/remote_parser.py`.
  - **Package removed:** `fashn-human-parser` is only an optional `research` extra and is uninstalled from the repo venv. It is never imported on that path.
  - **End to end through HTTP:** 36.8 s, 2.6 GB VRAM, MAE 1.46/255 vs the precomputed-MediaPipe run and 2.39/255 vs the FASHN-parser run (`reports/tryon/fashn_vton_504x336_woobi_api.png`). See `services/fashn-vton/README.md` → "Woobi changes".
- Try-on still takes about 34 s per image on the RTX 3050. Use it as a background job only.

## Optimisation rules applied in code

- Images are downscaled to ≤ 1024 px (`WOOBI_AI_MAX_SIDE`). GrabCut works at ≤ 512 px. MediaPipe models run at their native 256 px.
- Batch size is 1. One inference runs at a time: an asyncio semaphore in the API plus a GPU lock in `gpu_job`.
- PyTorch models use fp16 on CUDA and fp32 on CPU. The device is chosen only if free **dedicated** VRAM ≥ `WOOBI_AI_MIN_FREE_VRAM_MB` (700). OOM falls back to CPU.
- Models are loaded lazily and can be dropped: `POST /api/ai/models/unload`, or `WOOBI_AI_UNLOAD_AFTER_INFERENCE=1`.
- PyTorch is never imported just to read memory statistics. Importing it costs about 0.5 GB RSS; this was measured and fixed.
- RAM and disk are checked before model loads and downloads.
