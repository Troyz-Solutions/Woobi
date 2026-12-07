# Performance (Windows, 12 logical CPUs) — 2026-12-07 09:09:12

| Workload | Cold (ms) | Warm p50 (ms) | +RSS (MB) | Process RSS (MB) | VRAM peak (MB) |
|---|---|---|---|---|---|
| classify (mediapipe, no attributes) | 1797.2 | 30.2 | 101.8 | 152 | - |
| classify (mediapipe + colour/pattern) | 1180.1 | 1011.5 | 103.5 | 256 | - |
| segment product (GrabCut 512px) | 845.0 | 825.5 | 0.1 | 256 | - |
| segment person (MediaPipe multiclass) | 273.5 | 259.6 | 0.9 | 257 | - |
| pose estimate (MediaPipe lite) | 258.6 | 70.9 | 65.4 | 322 | - |
| analyze outfit (pose + seg + colour) | 343.8 | 330.4 | 4.0 | 326 | - |
| classify CLIP ViT-B/32 (cuda) | 1991.9 | 32.5 | 742.0 | 1644 | 309 |
| classify CLIP ViT-B/32 (cpu) | 1411.9 | 103.4 | 500.8 | 2160 | 8 |
