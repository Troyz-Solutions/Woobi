# Wider try-on test: FASHN VTON v1.5 + MediaPipe parser (2026-12-07)

**Setup**

| Setting | Value |
|---|---|
| Pairs | 24 (4 people × 6 garments) |
| Size | 504×336 |
| Steps / seed | 30 / 42 |
| Mode | default `segmentation_free=True`, `garment_photo_type="flat-lay"` |
| Parser | Woobi AI `/api/ai/tryon/parse` (MediaPipe, Apache-2.0) |
| GPU | RTX 3050 Laptop, 4 GB |

- **Script:** `scripts/fashn_vton_batch.py`.
- **Inputs:** free-licence Pexels photos, kept outside the repo. Images and the contact sheet stay in the local `WOOBI_AI_HOME` folder only; neither is committed.

**Performance**

| Metric | Value |
|---|---|
| Errors / OOM | 0 / 24 |
| Median time per pair | **23.6 s** (model loaded once, 4.8 s) |
| Peak VRAM | 2,182 MB (torch) / 2,621 MB (nvidia-smi) |
| Peak RAM | 2.6 GB |

The single-run benchmark was 36.8 s per try-on. That figure included warm-up and the pose detector on its first call.

**Important:** in this mode, FASHN does not use the parser output. The person map is unused when `segmentation_free=True`, and the garment map is unused for flat-lays. **The failures below are therefore FASHN v1.5 limits and input-quality problems, not caused by replacing the parser.**

## Inputs (anonymised)

| Id | Person photo |
|---|---|
| P1 | woman, studio, front-facing, arms crossed, tank top + jeans |
| P2 | man, studio, front-facing, one arm across body, tee + jeans |
| P3 | woman, studio, **three-quarter side pose**, crop top + trousers |
| P4 | man, **outdoor street**, front-facing, tee + jeans |

| Id | Garment photo | Category used |
|---|---|---|
| G1 | plain white t-shirt, **clean flat-lay on a plain background** | tops |
| G2 | printed-text t-shirt with denim shorts and sunglasses in shot | tops |
| G3 | plaid short-sleeve shirt, **folded**, with sneakers and accessories | tops |
| G4 | jeans with sneakers, tee and sunglasses in shot | bottoms |
| G5 | short white dress on a **red background** with gift and accessories | one-pieces |
| G6 | long white dress on a **wooden floor** with props (closest available to a kurta) | one-pieces |

## Results

**Verdicts:** ✅ pass = the garment transferred plausibly; ⚠️ minor issue = usable, but with a visible error; ❌ fail = not usable.

| Pair | Verdict | Type of failure / note |
|---|---|---|
| P1×G1 | ⚠️ | Sleeves rendered long (sweater-like) instead of short; colour and fit fine |
| P1×G2 | ❌ | **Face lost** (replaced by hair); print garbled; props merged into top |
| P1×G3 | ❌ | Partial transfer: plaid on one shoulder, white blob and phone from the props |
| P1×G4 | ⚠️ | No visible change: the person already wears similar jeans (inconclusive) |
| P1×G5 | ❌ | Background and prop bleed: red stripes on the dress and arms |
| P1×G6 | ❌ | **Face lost**; garment garbled with wood and prop colours |
| P2×G1 | ⚠️ | Long sleeves and a v-neck instead of a short-sleeve crew neck |
| P2×G2 | ❌ | Print not transferred; multicoloured shoulder artefacts |
| P2×G3 | ❌ | Partial: plaid on the shoulders only, white body patch |
| P2×G4 | ⚠️ | No visible change: similar jeans already worn (inconclusive) |
| P2×G5 | ❌ | Background bleed: red jacket-like top, striped legs |
| P2×G6 | ❌ | **Whole person replaced** by garment and prop texture |
| P3×G1 | ❌ | Side pose: an apron-like panel instead of a tee; blue sleeve artefact |
| P3×G2 | ❌ | Side pose: grey panel plus a blue arm patch; print lost |
| P3×G3 | ❌ | Side pose: garment not transferred, only a blue sleeve patch |
| P3×G4 | ❌ | Side pose: grey skirt panel above jean legs |
| P3×G5 | ❌ | Side pose plus background bleed: red straps across the dress |
| P3×G6 | ❌ | Wrong colour (mint gradient) plus side pose |
| P4×G1 | ✅ | White tee transferred; short sleeves correct; slightly flat shading |
| P4×G2 | ❌ | Print partly transferred; one sleeve missing; white body block |
| P4×G3 | ❌ | Plaid sleeves only, white body block |
| P4×G4 | ⚠️ | No visible change: dark jeans already worn (inconclusive) |
| P4×G5 | ❌ | Background bleed: red flare, red streaks |
| P4×G6 | ❌ | Prop and wood colours, garbled hem |

**Totals: 1 pass, 5 minor issue, 18 fail.**

## Failure types

| Type | Pairs | Cause |
|---|---|---|
| Props or background in the garment photo bleed into the result | 12 (all of G2, G3, G5, G6 except where another cause dominates) | FASHN treats the whole flat-lay frame as the garment |
| Side / three-quarter pose | 6 (all of P3) | FASHN v1.5 needs a roughly front-facing person |
| Identity loss (face or whole person replaced) | 3 (P1×G2, P1×G6, P2×G6) | Severe garment-photo clutter |
| Folded garment gives a partial transfer | 4 (G3) | The garment's shape is not visible |
| Bottoms show no visible change | 4 (G4) | Target jeans similar to the worn jeans; inconclusive, not a model failure |
| Sleeve length wrong | 2 (P1×G1, P2×G1) | Crossed or bent arms hide the sleeve region |

## What this means

- **The only clean input worked.** G1 is a single garment on a plain background, and front-facing people got 1 pass plus 2 minor issues. Every cluttered garment photo failed.
- **Before try-on, a garment photo needs:**
  1. a cutout of the single garment on a plain background (the app's on-device cutout, Phase B);
  2. the garment laid flat and unfolded;
  3. a front-facing person photo.
- **Next test:** re-run this test with cutout garments before judging FASHN further. Dresses and bottoms need clean inputs to be tested properly.
- **Not production-ready** for arbitrary user photos. The app keeps try-on behind a feature flag ("Coming soon").
