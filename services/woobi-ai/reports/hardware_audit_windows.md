# Hardware & software audit (Windows) — 2026-12-07 00:26

| Item | Value |
|---|---|
| OS | Windows-10-10.0.26300-SP0 |
| CPU | AMD64 Family 25 Model 124 Stepping 0, AuthenticAMD (6C/12T) |
| RAM total / available | 15636 MB / 3206 MB |
| Disk free (WOOBI_AI_HOME drive) | 248.7 GB |
| NVIDIA driver / max CUDA | {"driver_cuda_version": "13.1", "gpus": [{"name": "NVIDIA GeForce RTX 3050 Laptop GPU", "driver_version": "591.91", "memory.total": "4096", "memory.used": "69", "memory.free": "3894", "temperature.gpu": "46", "utilization.gpu": "0", "power.draw": "14.05"}]} |
| PyTorch | {"version": "2.14.1+cu130", "built_with_cuda": "13.0", "cuda_available": true, "device_name": "NVIDIA GeForce RTX 3050 Laptop GPU", "dedicated_vram_mb": 4095, "compute_capability": "8.6", "bf16_supported": true, "cudnn": 92400} |
| Tier | <=4 GB: small models, fp16, batch 1, <=768 px |

## Tools

- **python_executable**: `C:\Woobi-AI\.venv\Scripts\python.exe`
- **pip**: `pip 26.3 from C:\Woobi-AI\.venv\Lib\site-packages\pip (python 3.11)`
- **git**: `git version 2.56.1.windows.2`
- **node**: `v26.14.0`
- **npm**: `11.21.3`
- **nvcc (CUDA toolkit)**: `not found`
- **nvidia-smi**: `Mon Dec  7 00:26:14 2026       `
- **py launcher (Windows)**: `not found`

## Python packages

- torch: 2.14.1+cu130
- torchvision: not installed
- transformers: 5.26.0
- mediapipe: 1.3.0
- cv2: 5.1.0
- numpy: 2.4.6
- onnxruntime: not installed
- fastapi: 0.165.2

## Windows CIM

```json
{
  "disks": {
    "Name": "C",
    "UsedGB": 198.4,
    "FreeGB": 248.7
  },
  "cpu": {
    "Name": "AMD Ryzen 7 7445HS w/ Radeon 740M Graphics     ",
    "NumberOfCores": 6,
    "NumberOfLogicalProcessors": 12,
    "MaxClockSpeed": 3201
  },
  "gpus": [
    {
      "Name": "AMD Radeon 740M Graphics",
      "DriverVersion": "32.0.31033.3",
      "AdapterRAM": 536870912
    },
    {
      "Name": "NVIDIA GeForce RTX 3050 Laptop GPU",
      "DriverVersion": "32.0.15.9191",
      "AdapterRAM": 4293918720
    }
  ],
  "os": {
    "Caption": "Microsoft Windows 11 Home Single Language",
    "Version": "10.0.26300",
    "BuildNumber": "26300",
    "OSArchitecture": "64-bit"
  },
  "ram": {
    "Capacity": 17179869184,
    "Speed": 5600,
    "SMBIOSMemoryType": 34
  }
}
```