# Woobi integration architecture

## What the existing app actually is (inspected 2026-12-06)

The brief describes React + Vite + TypeScript. The repository is actually:

- **Front end.** Vanilla JavaScript ES modules: `index.html`, `app.js`, `studio3d.js`, `wardrobe3d.js`, and `modules/3d-studio`, `modules/3d-studio-features`, `modules/core`, `modules/settings`. **Three.js r128** comes from npm `three@^0.128.0`.
- **Back end.** Node `server.js` (no framework) with `modules/backend` (`ApiController.js`, `ApiContract.js` with a `{success, data}` envelope). Backend service classes (`modules/backend/fashn-vton`, `hunyuan3d`) call the local Python services in `services/fashn-vton` (127.0.0.1:8001) and `services/hunyuan3d` (127.0.0.1:8002).
- **Mobile.** `android-app/` (a WebView shell).

No React, Vite or TypeScript was found. Nothing in the existing app was modified.

## Where Woobi AI sits

```
 Browser / Android WebView                     Laptop (localhost only)
 ┌──────────────────────────┐   fetch    ┌──────────────────────────────┐
 │ index.html + studio3d.js │──────────► │ Node server.js :8080* (exist)│
 │ modules/3d-studio(-feat.)│            │  modules/backend ApiController│
 │                          │            │   └─(future proxy) /api/ai/* ─┼──┐
 │ (future) woobiAiClient.js│────────────┼──────── or direct ───────────┼──┤
 └──────────────────────────┘            └──────────────────────────────┘  │
                                         ┌──────────────────────────────┐  │
                                         │ services/woobi-ai  :8765     │◄─┘
                                         │ FastAPI, 127.0.0.1 only      │
                                         │  fashion/ segment/ pose/ 3d/ │
                                         │  models in C:\Woobi-AI\models│
                                         └──────────────────────────────┘
 * server.js binds the first free port of 8080 / 8085 / 5173 / 5000 / 3000.
   Existing Python services: FASHN VTON 127.0.0.1:8001 (FASHN_VTON_URL), Hunyuan3D 127.0.0.1:8002 (HUNYUAN3D_URL).
   Woobi AI uses 127.0.0.1:8765, with no conflict; a future backend adapter should read WOOBI_AI_URL the same way.
```

## Endpoints (implemented and tested)

| Method | Path | Purpose | Status |
|---|---|---|---|
| GET | `/api/ai/health` | Models present / loaded | ✅ |
| GET | `/api/ai/system` | RAM, dedicated VRAM, driver, torch, temperatures | ✅ |
| POST | `/api/ai/fashion/classify?backend=mediapipe\|clip&attributes=true` | Category, confidence, colours, pattern (+ sleeve, style, and neckline only when confidence > 0.6, with `backend=clip`: Marqo-FashionSigLIP on GPU, CLIP ViT-B/32 on CPU) | ✅ mediapipe; ✅ clip (needs the model `setup.ps1` downloads) |
| POST | `/api/ai/fashion/segment?mode=auto\|person\|product&split_by_pose=` | Mask PNG, RGBA cutout, bbox, contour polygon, upper/lower regions | ✅ |
| POST | `/api/ai/fashion/analyze-outfit` | Sleeve length, leg coverage, per-garment colours (person photo) | ✅ |
| POST | `/api/ai/pose/estimate?mannequin=true` | 33 landmarks, normalised pose, measurements, Woobi mannequin bone vectors | ✅ |
| GET | `/api/ai/tryon/feasibility` | Live VRAM check plus candidate evaluation | ✅ |
| POST | `/api/ai/tryon/generate` | **Returns 501** with feasibility details (no cleared model fits 4 GB yet) | ✅ (honest stub) |
| GET | `/api/ai/3d/inspect?name=<file>.glb` | Meshes, garment roles, materials, skeleton (repo root only, path-traversal guarded) | ✅ |
| POST | `/api/ai/models/unload` | Free RAM/VRAM | ✅ |

Errors use `{success:false, error, message, details}` with status codes 400 (invalid image), 413 (too large), 501 (not supported), 503 (model missing / insufficient RAM or VRAM) and 500.

## Privacy & safety

- Uvicorn binds **127.0.0.1**. CORS allows only `localhost` / `127.0.0.1` origins, and a foreign origin was verified to get no CORS header.
- `woobiAiClient.js` refuses any non-local base URL.
- Images are processed in memory and never written to disk or sent anywhere. No telemetry.
- There are no cloud dependencies and no API keys.

## Integration steps (proposed; not done: requires your approval)

1. **Dev-only proxy.** In `modules/backend/api/ApiController.js`, add a `WoobiAiService` (modelled on `FashnVtonService.js`, URL from `WOOBI_AI_URL`, default `http://127.0.0.1:8765`) that forwards `/api/ai/*`, and add the routes to `ApiContract.js`. This is a small additive change.
2. **Wardrobe upload.** On "add item", call `classify()` and pre-fill category and colour chips. Call `segment(mode='product')` to produce a background-free thumbnail, and keep the user's edit as the source of truth.
3. **3D Studio.** `estimatePose({mannequin:true})` returns per-bone unit vectors for `woobi_female_mannequin.glb`'s 12-bone rig. Apply them via `Quaternion.setFromUnitVectors` with per-rig rest-direction calibration. The calibration is still to be done against the actual bind pose.
4. **Garment textures.** The `cutout_png_b64` RGBA output can become a `THREE.Texture` for the existing `Wolf3D_Outfit_Top/Bottom` meshes (roles are detected automatically by `/api/ai/3d/inspect`).
5. **Production.** The 4 GB laptop is a development box. For users, either run the MediaPipe models **in the browser or app** (MediaPipe Tasks has a Web/Android SDK using the same `.task`/`.tflite` files, so no server is needed) or host this FastAPI service. Hosting is a cost decision for you.

## Module E (3D) research notes

- **GLB processing.** `three_d_intelligence/glb.py` reads any GLB without modifying it. Tested on `avatar_female.glb` (Top/Bottom/Footwear roles detected) and `woobi_female_mannequin.glb` (rigged, 12 joints).
- **Garment image to 3D.** No commercially-cleared image-to-3D model fits 4 GB (Hunyuan3D-2.1 needs about 10 GB+, plus licence review). The practical local route is texture projection: segment the cutout, then UV-map it onto existing template garment meshes. This keeps the Three.js studio unchanged.
- **Avatar alignment.** Pose → bone directions is implemented. Body-shape fitting (shoulder and hip width in torso units, from `measurements_torso_units`) can scale the mannequin's bones.
