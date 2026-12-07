# Performance (Windows, 12 logical CPUs) — 2026-12-07 00:27:21

| Workload | Cold (ms) | Warm p50 (ms) | +RSS (MB) | Process RSS (MB) | VRAM peak (MB) |
|---|---|---|---|---|---|
| classify (mediapipe, no attributes) | 1035.7 | 27.0 | 102.5 | 153 | - |
| classify (mediapipe + colour/pattern) | 1038.8 | 970.1 | 103.8 | 257 | - |
| segment product (GrabCut 512px) | 759.4 | 764.6 | -0.7 | 256 | - |
| segment person (MediaPipe multiclass) | 260.3 | 258.7 | 1.8 | 258 | - |
| pose estimate (MediaPipe lite) | 204.3 | 68.1 | 65.1 | 323 | - |
| analyze outfit (pose + seg + colour) | 325.7 | 329.1 | 3.0 | 326 | - |
