# Performance (Linux, 4 logical CPUs) — 2026-12-06 18:03:09

| Workload | Cold (ms) | Warm p50 (ms) | +RSS (MB) | Process RSS (MB) | VRAM peak (MB) |
|---|---|---|---|---|---|
| classify (mediapipe, no attributes) | 430.9 | 19.2 | 126.8 | 194 | - |
| classify (mediapipe + colour/pattern) | 512.8 | 461.5 | 166.0 | 360 | - |
| segment product (GrabCut 512px) | 383.5 | 335.6 | 0.1 | 360 | - |
| segment person (MediaPipe multiclass) | 108.9 | 108.3 | 0.5 | 361 | - |
| pose estimate (MediaPipe lite) | 104.9 | 40.4 | 69.4 | 430 | - |
| analyze outfit (pose + seg + colour) | 143.0 | 157.7 | 1.5 | 432 | - |
