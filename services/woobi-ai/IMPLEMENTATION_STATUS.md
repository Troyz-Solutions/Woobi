# Implementation status

_Last updated: 2026-12-07. Branch: `claude/charming-hawking-bhzscc`._

**Environments:**

- **Laptop (measured 2026-12-07):** Windows 11 Home 26300, AMD Ryzen 7 7445HS (6C/12T), 16 GB DDR5-5600 (only 2.5–3.2 GB free during the run), NVIDIA RTX 3050 Laptop GPU with **4 GB VRAM**, driver 591.91 (CUDA 13.1), 251 GB free on C:.
- **Cloud container (2026-12-06):** 4 vCPU, 16 GB RAM, no GPU.

## Phases

| # | Phase | Status | Evidence / next action |
|---|---|---|---|
| 1 | Hardware & software audit | ✅ | `HARDWARE_AUDIT.md`, `reports/hardware_audit_windows.*`, raw: `C:\Woobi-AI\reports\hardware_audit_windows_raw.txt` |
| 2 | Python & GPU environment | ✅ | Laptop venv `C:\Woobi-AI\.venv` on the **uv-managed CPython 3.11.18**. The laptop has no `py` launcher, so `setup.ps1` gained a `-Python <path>` option. Setup log: `C:\Woobi-AI\logs\setup_20261207_001526.log` |
| 3 | PyTorch CUDA verification | ✅ | **torch 2.14.1+cu130** (the cu130 index tops out at 2.14.1, not the 2.15 tested on CPU). CUDA available, sm_86, bf16 supported, cuDNN 9.24, 4095 MB dedicated VRAM. GPU **fp16 matmul 3.5 TFLOPS**. GPU tests all pass |
| 4 | Dataset discovery & licensing | ✅ | `DATASET_CATALOG.md`, `LICENSE_AUDIT.md` |
| 5 | Model selection | ✅ | `MODEL_CATALOG.md`. 3 MediaPipe models downloaded on the laptop (5.5 + 17.7 + 15.6 MB, SHA-256 checked) |
| 6 | Fashion classification prototype | ✅ (MediaPipe) / ✅ (Marqo-FashionSigLIP: category, sleeve, style) / ⚠️ (neckline unusable with both models) | Real CLIP ViT-B/32 weights run on the RTX 3050. **GPU fp16: 32.5 ms vs CPU: 103 ms; peak VRAM 309 MB.** Category is accurate (5 of 5 plus 1 partial) and pattern 4 of 6. Sleeve (1 of 5) and neckline (0 of 3) are not usable yet. See `MODEL_CATALOG.md`, `reports/clip_eval_windows.json` |
| 7 | Garment segmentation prototype | ✅ | Passes on the laptop |
| 8 | Pose estimation prototype | ✅ | Passes on the laptop |
| 9 | FastAPI backend | ✅ | API tests pass on the laptop; start with `scripts/windows/run_api.ps1` |
| 10 | Woobi integration | ✅ | `integration/WOOBI_INTEGRATION.md`. The app runs an on-device port (checklist item 10); the Python API is not called by the app |
| 11 | Tests & final report | ✅ | **Laptop: 44 passed, 0 failed, 0 skipped** (`reports/test_results_windows.json`). Container: 41 passed, 3 skipped (GPU) |

## Laptop GPU test results

| Check | Result |
|---|---|
| CUDA available, NVIDIA device, dedicated VRAM reported (not shared memory) | ✅ RTX 3050 Laptop GPU, 4095 MB |
| GPU matmul fp32 + fp16 | ✅ (health check: 3.5 TFLOPS fp16) |
| Device selection: CPU override, low-VRAM fallback, forced-CUDA error | ✅ |
| CLIP backend GPU fp16 (tiny test model) | ✅ |
| CLIP ViT-B/32 real weights, GPU fp16 | ✅ 32.5 ms warm, 309 MB peak VRAM allocated (318 MB reserved). Top-1 identical to CPU fp32 on 30 of 30 predictions |
| System report never counts shared GPU memory as VRAM | ✅ |
| Memory budget (no leak over repeated runs) | ✅ |
| GPU temperature at idle | 46–48 °C |

## Laptop benchmark (`reports/performance_windows.md`, 2026-12-07 09:09, on AC, Balanced power plan)

| Workload | Device | Cold (ms) | Warm p50 (ms) | Peak VRAM | Container warm p50 (ms) |
|---|---|---|---|---|---|
| Classify (category only) | CPU | 1797 | **30** | – | 19 |
| Classify + colour/pattern | CPU | 1180 | **1012** | – | 462 |
| Segment product (GrabCut 512 px) | CPU | 845 | **826** | – | 336 |
| Segment person (MediaPipe) | CPU | 274 | **260** | – | 108 |
| Pose (MediaPipe lite) | CPU | 259 | **71** | – | 40 |
| Outfit analysis | CPU | 344 | **330** | – | 158 |
| CLIP ViT-B/32 classify | **GPU fp16** | 1992 | **32.5** | **309 MB** | – |
| CLIP ViT-B/32 classify | CPU fp32 | 1412 | **103** | – | – |

(The benchmark prints "VRAM peak 8" on the CPU CLIP row. That is left over from the GPU row, not GPU use.)

- **MediaPipe models use no VRAM.** They run on the CPU, because MediaPipe's GPU delegate isn't available on Windows. CLIP is the only GPU workload, and it leaves about 3.6 GB of VRAM free.
- **About 2× slower than the container.** The cause wasn't investigated. Likely factors are the Balanced power plan and the low free RAM (about 3 GB). Pose and category-only classification are still interactive. GrabCut product segmentation (about 0.77 s) is the bottleneck.
- **Memory use:** process RSS grows by about 100 MB for classification and about 65 MB for pose.

## Resume checklist

1. ✅ `audit.ps1` (2026-12-07)
2. ✅ `setup.ps1 -Python "%APPDATA%\uv\python\cpython-3.11.18-windows-x86_64-none\python.exe"` (2026-12-07)
3. ✅ `download_models.py --clip`, `benchmark.py --clip` and `clip_eval.py` (2026-12-07). Free RAM before loading was 2.60 GB. The first download came to 1,158 MB because the weights were fetched twice (`.bin` + `.safetensors`). **Fixed:** the duplicate `pytorch_model.bin` was deleted (approved), and the default CLIP is now pinned to the safetensors revision, so the cache holds 584 MB. Verified that it loads offline and online with nothing re-downloaded, that predictions are identical before and after (30 of 30), and that the tests pass (44 of 44).
4. ✅ FASHN VTON v1.5 benchmarked at 504×336 (2026-12-07). Nothing was downloaded: the 2.38 GB of weights were already on disk and their SHA-256 hashes verified. **Works: 37.8 s per try-on, 2.6 GB peak VRAM, 2.7 GB peak RAM.** Blocked for commercial use, because its human parser is NVIDIA-SegFormer non-commercial. See `MODEL_CATALOG.md` → Try-on.
5. ⏳ Optional: re-run `benchmark.py` on the "Best performance" power plan to see whether the 2× CPU gap closes.
6. ✅ Marqo-FashionSigLIP (2026-12-07): licence verified Apache-2.0, **815,105,031 B** downloaded (pinned safetensors only), new open_clip backend selected with `WOOBI_AI_CLIP_MODEL=Marqo/marqo-fashionSigLIP`. **GPU fp16 30.5 ms, 414 MB peak VRAM. Sleeve 5 of 5 (CLIP: 1 of 5).** 47 tests pass. See `MODEL_CATALOG.md`.
   - **Adopted 2026-12-07** as the default on CUDA machines (`WOOBI_AI_CLIP_MODEL=auto`); CPU-only machines use CLIP ViT-B/32.
   - `setup.ps1` downloads the matching model.
   - The API hides neckline unless confidence is above 0.6 (`suppressed_attributes`).
   - Verified through the API on GPU and with CUDA hidden; 59 tests pass.
7. ✅ FASHN commercial-parser experiment (2026-12-07): the MediaPipe + pose stand-in for FASHN's non-commercial human parser lives in `virtual_tryon/mediapipe_human_parser.py`; `services/fashn-vton` is untouched.
   - **Default segmentation-free mode: acceptable.** Output is practically indistinguishable from the FASHN-parser run (mean abs diff 2.2/255, PSNR 27.7 dB); garment-mask IoU 0.86.
   - **Masked mode: not acceptable** (artefacts; FASHN's own parser also degrades there).
   - Tested on one image pair only.
   - 50 tests pass.
8. ✅ FASHN without `fashn-human-parser` (2026-12-07, approved change to `services/fashn-vton`):
   - **Labels:** new Apache-2.0 `fashn_vton/labels.py`; `pipeline.py` and `agnostic.py` import from it.
   - **Pluggable parser:** `TryOnPipeline(human_parser=...)`; the FASHN parser is only a lazy, research-only fallback.
   - **Sidecar:** `server.py` uses `WoobiAiHumanParser` → new `POST /api/ai/tryon/parse`. It returns 503 if Woobi AI is down, and `/health` shows the parser.
   - **Package removed:** `pyproject.toml` moves the package to a `research` extra, and it is uninstalled from the repo venv. A check confirmed it's not importable and never lands in `sys.modules` on the server path.
   - **End-to-end try-on through HTTP:** 36.8 s, 2.6 GB VRAM, matches the earlier MediaPipe run (MAE 1.46/255).
   - 60 tests pass.
   - **The FASHN sidecar now needs the Woobi AI API running** (`run_api.ps1`).
9. ✅ Wider try-on test (2026-12-07): 24 pairs (4 people × 6 Pexels garments) at 504×336, MediaPipe parser, default mode, `scripts/fashn_vton_batch.py`.
   - **Performance:** 0 errors, **23.6 s per pair** with the model loaded once, 2.6 GB VRAM.
   - **Results: 1 pass, 5 minor issue, 18 fail.**
   - **Causes:** cluttered garment photos (props and background bleed in), side poses, and folded garments. The only clean flat-lay worked on front-facing people. The parser isn't used in this mode, so the swap didn't cause the failures.
   - **Kept out of the repo:** images, `SOURCES.md` and the contact sheet stay in `C:\Woobi-AI`. Only the anonymised table is committed: `reports/tryon_wide_test.md`.
10. ✅ On-device AI inside the Woobi app (2026-12-07, approved plan, commit `ad5b726`). No server is needed.
    - **Add-item flow:** after a camera shot, a file pick or the sample photo, an editable "AI suggestions" panel appears with type (and a "Move to Shirts/Pants/Shoes" hint), colours (remove/add), pattern, and Background (Standard / AI cutout / Original). The edited values are saved as `aiAttributes` on the wardrobe item.
    - **Runtime:** MediaPipe Tasks vision 1.3.0 with EfficientNet-Lite0 and selfie_multiclass, bundled locally (≈ 47.6 MB). The usage-logging code was patched out. Pose is not shipped.
    - **Try-on:** behind `WOOBI_FEATURES.aiTryOn` (default `false`). Both entry points show "Soon", and tapping shows a "coming soon" toast. The FASHN client code is intact.
    - **Parity with this service:** category 16/16, pattern 16/16, top colour 15/16. The app UI test passes 14/14, with 0 external requests during the AI flow; `npm test` passes 51/51 suites. Details are in `MODEL_CATALOG.md` → "On-device in the Woobi app".
    - **Bug fixed in both Python and JS:** perfectly clean stripes were labelled "checked", because the second orientation peak was an arbitrary empty bin. A second orientation now counts only if it holds at least 10% of strong edges. 60 Python tests pass.
11. ⚠️ Release build (2026-12-07): **not built.**
    - **No JDK or Android SDK on this laptop.** `java` is not on PATH, `JAVA_HOME`/`ANDROID_HOME` are unset, and there's no `%LOCALAPPDATA%\Android\Sdk` or `local.properties`. The project needs **JDK 21** (`JavaVersion.VERSION_21`), **Android SDK platform 36** with build-tools, AGP 9.0.1 and Gradle 9.1.0 (the wrapper downloads Gradle).
    - **The upload keystore `android-app/upload-keystore.jks` is not on this laptop.** The owner chose to skip the signed build for now.
    - **Done:** `npm run sync:android` (the WASM and both `.tflite` files are in `android-app/app/src/main/assets`, the bundle hash matches); `versionCode` 47 → **48** and `versionName` 2.0.27 → **2.0.28**. `MainActivity.kt` serves `.wasm` as `application/wasm` on its fallback path (WebViewAssetLoader already does).
    - **Not done:** `bundleRelease`, `jarsigner -verify`, the .aab size. Expected size increase from the AI files ≈ 47.6 MB raw (`.tflite` and `.wasm` compress poorly).

## Known limitations (found during testing)

- **Crossed arms.** Sleeve length on the portrait test (crossed arms) comes out "three-quarter" when the true answer is long sleeve. It is flagged `sleeve_confidence: low`.
- **Stylised renders.** Woobi's white avatar renders are not detected as people by the person segmenter, and GrabCut on white-on-white picks the hair.
- **Low raw probabilities.** The EfficientNet raw apparel probability on synthetic flat-lays is low (0.01–0.17), though the category ranking was correct in every test.
- **Pattern heuristic.** It detects solid, striped and checked only. Floral and graphic prints need CLIP.
- **Low free RAM on the laptop.** Only 2.5–3.2 GB was free during setup. The baseline API (about 0.42 GB) fits, but CLIP's free-RAM guard may refuse to load if other apps are open.
- **Noisy logs.** MediaPipe/LiteRT prints harmless logs on Windows: an `ALREADY_EXISTS` engine-registration error and "Sparsity tensors" warnings. Tests are unaffected.

## Not done (by design or by approval rule)

- The Woobi app does **not** call this Python service. Since 2026-12-07 (item 10) the app runs its own on-device port of the classifier, colours and pattern code. The approved, additive app changes are in `app.js`, `index.html`, `styles.css`, `server.js` (MIME types), `MainActivity.kt` (MIME types) and `scripts/testing/run-all-tests.js`.
- **No signed release .aab** (item 11): the JDK, Android SDK and upload keystore are missing.
- **Signing passwords are hard-coded** in `android-app/app/build.gradle.kts`, and have been in git history since `d548e97`. Recommended: move them to a gitignored `key.properties` and reset the upload key in Play Console.
- **The app still loads Google Fonts and the face-mesh scripts from jsdelivr** at start-up. That code was already there; the new AI code makes no network calls.
- The woobi-ai try-on endpoint still returns 501. Try-on is served by the separate FASHN sidecar (`services/fashn-vton/server.py`), which now uses this service's `/api/ai/tryon/parse` instead of the non-commercial parser. It takes about 37 s per call on the RTX 3050, so it needs to run as a background job.
- No large datasets, no training jobs, no paid or cloud resources.

## Fixes made on 2026-12-07

- **UTF-8 report writing.** `write_text()` calls in `benchmark.py`, `audit_hardware.py`, `datasets.py`, `tests/conftest.py` and `examples/demo.py` now pass `encoding="utf-8"`. Without it, Windows wrote reports in cp1252. `hardware_audit_windows.md` and `performance_windows.md` were converted to UTF-8.
