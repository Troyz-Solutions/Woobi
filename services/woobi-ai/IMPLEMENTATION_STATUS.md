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
| 6 | Fashion classification prototype | ✅ (MediaPipe) / ⚠️ (CLIP) | CLIP GPU fp16 code path passes on the RTX 3050 using the tiny test model. **Real CLIP weights are still not downloaded** |
| 7 | Garment segmentation prototype | ✅ | Passes on the laptop |
| 8 | Pose estimation prototype | ✅ | Passes on the laptop |
| 9 | FastAPI backend | ✅ | API tests pass on the laptop; start with `scripts/windows/run_api.ps1` |
| 10 | Woobi integration docs | ✅ | `integration/WOOBI_INTEGRATION.md` (not wired into the app) |
| 11 | Tests & final report | ✅ | **Laptop: 44 passed, 0 failed, 0 skipped** (`reports/test_results_windows.json`). Container: 41 passed, 3 skipped (GPU) |

## Laptop GPU test results

| Check | Result |
|---|---|
| CUDA available, NVIDIA device, dedicated VRAM reported (not shared memory) | ✅ RTX 3050 Laptop GPU, 4095 MB |
| GPU matmul fp32 + fp16 | ✅ (health check: 3.5 TFLOPS fp16) |
| Device selection: CPU override, low-VRAM fallback, forced-CUDA error | ✅ |
| CLIP backend GPU fp16 (tiny test model) | ✅ |
| System report never counts shared GPU memory as VRAM | ✅ |
| Memory budget (no leak over repeated runs) | ✅ |
| GPU temperature at idle | 46–48 °C |

## Laptop benchmark (`reports/performance_windows.md`, CPU, on AC, Balanced power plan)

| Workload | Cold (ms) | Warm p50 (ms) | Container warm p50 (ms) |
|---|---|---|---|
| Classify (category only) | 1036 | **27** | 19 |
| Classify + colour/pattern | 1039 | **970** | 462 |
| Segment product (GrabCut 512 px) | 759 | **765** | 336 |
| Segment person (MediaPipe) | 260 | **259** | 108 |
| Pose (MediaPipe lite) | 204 | **68** | 40 |
| Outfit analysis | 326 | **329** | 158 |

- **No VRAM used.** All of these models run on the CPU, because MediaPipe's GPU delegate isn't available on Windows. The GPU stays free for CLIP and the browser's 3D studio.
- **About 2× slower than the container.** The cause wasn't investigated. Likely factors are the Balanced power plan and the low free RAM (about 3 GB). Pose and category-only classification are still interactive. GrabCut product segmentation (about 0.77 s) is the bottleneck.
- **Memory use:** process RSS grows by about 100 MB for classification and about 65 MB for pose.

## Resume checklist

1. ✅ `audit.ps1` (2026-12-07)
2. ✅ `setup.ps1 -Python "%APPDATA%\uv\python\cpython-3.11.18-windows-x86_64-none\python.exe"` (2026-12-07)
3. ⏳ **Needs approval (about 600 MB):** `download_models.py --clip`, then `benchmark.py --clip` for real CLIP GPU numbers. Close other apps first: CLIP needs at least 1.5 GB of free RAM.
4. ⏳ **Needs approval (several GB):** benchmark FASHN VTON v1.5 at 512 px with CPU offload.
5. ⏳ Optional: re-run `benchmark.py` on the "Best performance" power plan to see whether the 2× CPU gap closes.

## Known limitations (found during testing)

- **Crossed arms.** Sleeve length on the portrait test (crossed arms) comes out "three-quarter" when the true answer is long sleeve. It is flagged `sleeve_confidence: low`.
- **Stylised renders.** Woobi's white avatar renders are not detected as people by the person segmenter, and GrabCut on white-on-white picks the hair.
- **Low raw probabilities.** The EfficientNet raw apparel probability on synthetic flat-lays is low (0.01–0.17), though the category ranking was correct in every test.
- **Pattern heuristic.** It detects solid, striped and checked only. Floral and graphic prints need CLIP.
- **Low free RAM on the laptop.** Only 2.5–3.2 GB was free during setup. The baseline API (about 0.42 GB) fits, but CLIP's free-RAM guard may refuse to load if other apps are open.
- **Noisy logs.** MediaPipe/LiteRT prints harmless logs on Windows: an `ALREADY_EXISTS` engine-registration error and "Sparsity tensors" warnings. Tests are unaffected.

## Not done (by design or by approval rule)

- No changes to existing Woobi app files. The service lives entirely in `services/woobi-ai/`.
- No try-on model was run. The endpoint returns 501 with a feasibility report.
- No CLIP weights, no large datasets, no training jobs, no paid or cloud resources.
