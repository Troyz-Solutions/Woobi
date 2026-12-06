# Implementation status

_Last updated: 2026-12-06. Branch: `claude/charming-hawking-bhzscc`._

**Build environment:** cloud Linux container, 4 vCPU, 16 GB RAM, **no GPU**. **The Windows laptop was not reachable from this session.** Every ✅ below was verified in the container. Items needing the laptop are marked ⏳.

## Phases

| # | Phase | Status | Evidence / next action |
|---|---|---|---|
| 1 | Hardware & software audit | ⚠️ Partial | Container audited (`reports/hardware_audit_linux.*`). Laptop: ⏳ run `scripts/windows/audit.ps1` (read-only) |
| 2 | Python & GPU environment | ✅ container / ⏳ laptop | Python 3.11 venv, pinned `requirements.txt`, `pyproject.toml`. Laptop: ⏳ run `scripts/windows/setup.ps1` |
| 3 | PyTorch CUDA verification | ⏳ | PyTorch 2.15 works on CPU. CUDA tests exist (`tests/test_02_torch_gpu.py`, `health_check.py` matmul TFLOPS) and were **skipped**: no GPU |
| 4 | Dataset discovery & licensing | ✅ | `DATASET_CATALOG.md`, `LICENSE_AUDIT.md` (6 verified, the rest flagged unverified). Fashion-MNIST downloaded and verified |
| 5 | Model selection | ✅ | `MODEL_CATALOG.md`. 3 Apache-2.0 MediaPipe models downloaded and SHA-256 pinned |
| 6 | Fashion classification prototype | ✅ (MediaPipe) / ⚠️ (CLIP) | Category + colour + pattern tested. CLIP code path tested with a tiny random model only; real weights need huggingface.co (blocked here) |
| 7 | Garment segmentation prototype | ✅ | Person (MediaPipe) + product (GrabCut, IoU > 0.95) + upper/lower split + RGBA cutout, visually checked |
| 8 | Pose estimation prototype | ✅ | 33 landmarks, normalisation, measurements, visualisation, mannequin bones; visually checked |
| 9 | FastAPI backend | ✅ | 10 endpoints, tested in-process and via a live uvicorn + curl + Node JS client |
| 10 | Woobi integration docs | ✅ | `integration/WOOBI_INTEGRATION.md`, `integration/woobiAiClient.js` (not wired into the app) |
| 11 | Tests & final report | ✅ container | 41 passed, 0 failed, 3 skipped (GPU). `reports/FINAL_IMPLEMENTATION_REPORT.md` |

## Resume checklist (on the laptop)

1. `git pull` on the branch above.
2. `audit.ps1`, then send the generated `C:\Woobi-AI\reports\hardware_audit_windows_raw.txt` back to update `HARDWARE_AUDIT.md`.
3. `setup.ps1`. This produces `reports/test_results_windows.json` and `reports/performance_windows.md`.
4. Optional: `download_models.py --clip`, then `benchmark.py --clip` for real CLIP GPU numbers.
5. Optional (needs approval, since it is several GB and may not fit): benchmark FASHN VTON v1.5 at 512 px with CPU offload.

## Known limitations (found during testing)

- **Crossed arms.** Sleeve length on the portrait test (crossed arms) comes out "three-quarter" when the true answer is long sleeve. It is flagged `sleeve_confidence: low`.
- **Stylised renders.** Woobi's own white avatar renders are not detected as people by the person segmenter, and GrabCut on white-on-white picks the hair. These are not valid test inputs.
- **Low raw probabilities.** The EfficientNet raw apparel probability on synthetic flat-lays is low (0.01–0.17), though the category ranking was correct in every test.
- **Pattern heuristic.** It detects solid, striped and checked only. Floral and graphic prints need CLIP.

## Not done (by design or by approval rule)

- No changes to existing Woobi files. The service lives entirely in `services/woobi-ai/`.
- No try-on model was run. The endpoint returns 501 with a feasibility report.
- No large dataset downloads, no training jobs, no paid or cloud resources.
