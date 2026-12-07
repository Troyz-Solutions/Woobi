# Woobi AI — Final implementation report

_Date: 2026-12-06. Location: `services/woobi-ai/` in the Woobi repository (the brief's `C:\Woobi-AI` holds the venv, models and datasets on Windows)._

## 0. Read this first: what was and was not possible

The brief assumed direct access to the Windows laptop. **This session ran in a cloud Linux container, and no computer was connected**, so:

- **Not measured.** Nothing about the RTX 3050 laptop was measured: no `nvidia-smi`, no Windows audit, no GPU benchmark.
- **Built and tested here.** Everything that does not need the laptop was built and **tested for real** on CPU in the container.
- **Ready to run on the laptop.** Everything that does need the laptop is scripted and ready: `scripts/windows/audit.ps1` (read-only) and `scripts/windows/setup.ps1`.
- **Not executed.** No PowerShell runtime was available in the container, so the `.ps1` scripts were written carefully but **not run**. Treat their first run as a test.
- **Blocked hosts.** huggingface.co (and several licence pages) were blocked by the container's network policy. CLIP weights could not be downloaded and some licences could not be re-verified. Every such item is labelled *unverified*.

## 1. Hardware audit

See [HARDWARE_AUDIT.md](../HARDWARE_AUDIT.md).

- **Laptop.** The owner-reported specs are recorded as assumptions; the audit is pending (run `audit.ps1`).
- **Container** (measured): 4 vCPU, 16 GB RAM, no GPU, Python 3.11.18, Node 22.23.5, git 2.43.0, no CUDA toolkit.

## 2. Installed software inventory (venv, tested)

- Python 3.11.18
- mediapipe 1.3.0, opencv-contrib-python 5.1.0.95, numpy 2.4.6, pillow 13.0.0, psutil 7.2.2
- fastapi 0.165.2, uvicorn 0.55.0, python-multipart 0.0.34, matplotlib 3.11.2
- pytest 9.2.0, httpx 0.29.0
- Optional: torch 2.15.0 and transformers 5.26.0

Pinned in `requirements.txt` and `requirements-gpu.txt`.

Deliberately **not** installed:

- the CUDA Toolkit (PyTorch wheels bundle the runtime)
- Ultralytics (AGPL)
- ONNX Runtime GPU and HF Datasets (no model needs them yet)

## 3. Python environment

Working. The container venv is at `services/woobi-ai/.venv` (git-ignored); on Windows it is `C:\Woobi-AI\.venv`. The package is installable with `pip install -e services/woobi-ai`.

## 4. CUDA / PyTorch verification

| Check | Result |
|---|---|
| PyTorch import, CPU matmul | ✅ passed |
| CUDA available / NVIDIA recognised / dedicated VRAM / GPU fp32+fp16 matmul | ⏭ **skipped**: no GPU in the build environment |
| Device selection: CPU override, low-VRAM fallback, forced-CUDA error | ✅ passed (simulated) |

`setup.ps1` picks the newest PyTorch CUDA wheel (cu132 down to cu121) that the driver supports and that actually initialises, and otherwise installs the CPU wheel.

## 5–6. Datasets and licence audit

See [DATASET_CATALOG.md](../DATASET_CATALOG.md) and [LICENSE_AUDIT.md](../LICENSE_AUDIT.md).

- **Downloaded:** **Fashion-MNIST** (MIT, verified): 60k + 10k images, 29.4 MB, checksummed.
- **Commercial candidates:** ABO (CC BY 4.0, verified); Fashionpedia, Open Images and COCO (annotations CC BY 4.0, images need review).
- **Excluded:** ModaNet and VITON-HD (CC BY-NC, verified), DeepFashion2 (no licence stated, verified), IDM-VTON (CC BY-NC-SA, verified), and DeepFashion, DressCode, LIP/ATR and YOLO (AGPL).
- **Safeguard:** `scripts/datasets.py` refuses to download excluded or large datasets, and checks disk space first.

## 7. Model catalogue

See [MODEL_CATALOG.md](../MODEL_CATALOG.md).

- **Baseline:** three Apache-2.0 MediaPipe models (39 MB total) plus OpenCV.
- **Optional:** CLIP ViT-B/32, with code written and tested on a tiny random model. The real weights are untested.
- **Try-on:** no commercially-cleared photoreal try-on model is known to fit 4 GB. FASHN VTON v1.5 (Apache-2.0) is the candidate to benchmark.

## 8–10. Prototypes (all tested; outputs visually inspected)

| Prototype | Input → output | Real-image result |
|---|---|---|
| **1. Fashion classifier** | Image → category + confidence, colours (name/hex/share), pattern; plus sleeve/neckline/style with CLIP | Red tee → `top`, red, solid. Navy striped → `top`, navy/white, striped. Green checked → `top`, checked. Beige trousers → `trousers`, beige, solid. Suit portrait → `suit` (0.88). Yoga photo → swimwear/athletic (0.89) |
| **2. Garment segmentation** | Image → mask PNG, RGBA cutout, bbox, contour polygon, upper/lower regions | Product mask IoU **> 0.95** vs ground truth. Real photo: clean vest + shorts cutout, split at the hips |
| **3. Pose estimator** | Photo → 33 keypoints (px, normalised, world metres), torso-normalised pose, limb measurements, skeleton overlay, Woobi mannequin bone vectors | Core visibility 0.994; skeleton overlay accurate on a lunging yoga pose |
| Bonus: outfit geometry | Person photo → sleeve length, leg coverage, per-garment colours | Yoga photo: **sleeveless**, **shorts**. Portrait with crossed arms: wrong (three-quarter), but flagged low confidence |

## 11. FastAPI local backend

Ten endpoints under `/api/ai/*`, listed in [integration/WOOBI_INTEGRATION.md](../integration/WOOBI_INTEGRATION.md).

- **How it was verified:** in-process tests, a live `uvicorn` server driven with `curl`, and the JS reference client driven from Node.
- **Network exposure:** it binds 127.0.0.1 only and uses a localhost-only CORS rule (a foreign origin was verified to be refused).
- **Response format:** the same `{success, data}` envelope as `ApiContract.js`, with clean 400, 413, 501 and 503 errors.

## 12. Woobi integration architecture

The repo is **vanilla JS + Three.js r128 + Node `server.js`**, not React/Vite/TS as the brief stated. **No existing file was modified.**

The proposed (unapplied) integration:

- A `WoobiAiService` backend adapter, modelled on `FashnVtonService.js`.
- Wardrobe auto-tagging and background removal.
- Pose → mannequin bone vectors for `woobi_female_mannequin.glb`'s 12-bone rig.
- For production: run the same MediaPipe models on-device through MediaPipe's Web/Android SDKs, so no server is needed.

## 13. Automated test results

`reports/test_results_linux.json`: **41 passed, 0 failed, 3 skipped**.

| Required check | Result |
|---|---|
| 1 Python env | ✅ |
| 2 PyTorch | ✅ CPU |
| 3 CUDA | ⏭ skipped |
| 4 NVIDIA recognition | ⏭ skipped |
| 5 GPU matmul | ⏭ skipped |
| 6 OpenCV | ✅ |
| 7 Model loading (+ SHA-256, unload) | ✅ |
| 8 Classification | ✅ |
| 9 Segmentation | ✅ |
| 10 Pose | ✅ |
| 11 CPU fallback | ✅ |
| 12 Memory (no leak over 5 runs, < 150 MB growth) | ✅ |
| CLIP GPU fp16 | ⏭ skipped |
| CLIP real weights | ⏳ untested |

## 14. Memory and performance (measured, 4 vCPU, CPU only)

From `reports/performance_linux.md`:

| Workload | Warm p50 | Cold |
|---|---|---|
| Classify (category only) | 19 ms | 431 ms |
| Classify + colour/pattern (includes segmentation) | 462 ms | 513 ms |
| Segment product (GrabCut 512 px) | 336 ms | — |
| Segment person | 108 ms | — |
| Pose | 40 ms | 105 ms |
| Outfit analysis | 158 ms | — |

- **Memory:** the API with all 3 models loaded uses **≈ 0.42 GB RSS**, with no VRAM used. That fits the laptop's ~5.5 GB free RAM with a wide margin and leaves the full 4 GB of VRAM free.
- **Bug fixed:** memory monitoring had been importing PyTorch, which cost about 0.5 GB RSS. It was measured, fixed and retested.

## 15. Setup and usage documentation

[README.md](../README.md) covers setup (Windows and Linux), Python usage, configuration variables and the layout. [IMPLEMENTATION_STATUS.md](../IMPLEMENTATION_STATUS.md) has the resume checklist.

## 16. Update 2026-12-07: laptop run, in-app AI and release build

Sections 0–15 describe the cloud-container build on 2026-12-06. On 2026-12-07 everything was re-run on the RTX 3050 laptop; the details are in `IMPLEMENTATION_STATUS.md` (items 1–11).

**Shipped (in the repo, tested):**

- **Laptop setup and GPU verification:** 60 Python tests pass.
- **Attribute models:** Marqo-FashionSigLIP is the default on CUDA (sleeve 5/5, 30.5 ms, 414 MB VRAM), and CLIP ViT-B/32 is used on CPU. Neckline is hidden unless confidence is above 0.6.
- **FASHN VTON v1.5** runs on 4 GB VRAM (≈ 24–38 s per try-on, 2.6 GB VRAM). Its non-commercial human parser was replaced by an Apache-2.0 MediaPipe stand-in and removed from the commercial path.
- **On-device AI in the Woobi app:** editable type, colour and pattern suggestions plus an AI cutout when adding a garment. It uses MediaPipe Tasks, bundled offline (≈ 47.6 MB), with the usage logging patched out. It matches the Python service: category 16/16, pattern 16/16, colour 15/16. **No user photo leaves the device** (verified in the app: 0 external requests during the AI flow).
- **AI Try-On** is behind a feature flag (`WOOBI_FEATURES.aiTryOn = false`) and shows "coming soon".
- **Android:** web assets synced into `android-app`; version bumped to **48 / 2.0.28**.

**Not shipped:**

- **Signed release .aab.** This laptop has no JDK or Android SDK, and the upload keystore is missing (the owner chose to skip the signed build). Nothing was uploaded to Play Console.
- **Photoreal try-on in the app.** The wider test gave 1 pass, 5 minor issues and 18 fails out of 24 pairs. Cluttered garment photos and side poses fail, so try-on needs clean garment cutouts and a GPU server first.
- **Pose Landmarker in the app.** It isn't used by add-item yet.
- **Untested combinations:** no kurta flat-lay was found under a free licence (a long white dress was substituted), and on-device AI has not been timed on a phone.

## Decisions waiting on you

1. **Install the Android build tools, then build.** You need **JDK 21** (for example Android Studio, which bundles it, or `winget install Microsoft.OpenJDK.21`) and the **Android SDK with platform 36** (Android Studio → SDK Manager). Then put `upload-keystore.jks` in `android-app/` and run `npm run build:bundle`.
2. **Signing passwords.** They are hard-coded in `build.gradle.kts` and in git history since `d548e97`. Move them to a gitignored `key.properties` and reset the upload key in Play Console.
3. **Open-source notices screen.** Add the MediaPipe Tasks LICENSE/NOTICE and the "modified to disable usage logging" line to the app.
4. **App start-up still uses the network.** Bundle Google Fonts and the jsdelivr face-mesh scripts if the app must be fully offline.
5. **Commission a legal review** of the ⚠️ items in LICENSE_AUDIT.md before any commercial training or shipping.
