# Hardware & software audit (Linux) — 2026-12-06 18:02

| Item | Value |
|---|---|
| OS | Linux-6.18.44-fc-v1252-x86_64-with-glibc2.39 |
| CPU | x86_64 (4C/4T) |
| RAM total / available | 16087 MB / 15194 MB |
| Disk free (WOOBI_AI_HOME drive) | 52.8 GB |
| NVIDIA driver / max CUDA | null |
| PyTorch | {"version": "2.15.0+cu132", "built_with_cuda": "13.2", "cuda_available": false} |
| Tier | no CUDA GPU: CPU-only (all baseline prototypes still work) |

## Tools

- **python_executable**: `/home/user/Woobi/services/woobi-ai/.venv/bin/python`
- **pip**: `/home/user/Woobi/services/woobi-ai/.venv/bin/python: No module named pip`
- **git**: `git version 2.43.0`
- **node**: `v22.23.5`
- **npm**: `10.9.9`
- **nvcc (CUDA toolkit)**: `not found`
- **nvidia-smi**: `not found`
- **py launcher (Windows)**: `not found`

## Python packages

- torch: 2.15.0+cu132
- torchvision: not installed
- transformers: 5.26.0
- mediapipe: 1.3.0
- cv2: 5.1.0
- numpy: 2.4.6
- onnxruntime: not installed
- fastapi: 0.165.2