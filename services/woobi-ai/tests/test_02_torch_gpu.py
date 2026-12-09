"""2. PyTorch, 3. CUDA availability, 4. NVIDIA recognition, 5. GPU matmul, 11. CPU fallback."""
import os

import pytest

torch = pytest.importorskip("torch")
needs_cuda = pytest.mark.skipif(not torch.cuda.is_available(), reason="CUDA not available on this machine")


def test_torch_cpu_matmul():
    a = torch.randn(256, 256)
    assert torch.allclose(a @ torch.eye(256), a, atol=1e-5)


@pytest.mark.gpu
@needs_cuda
def test_cuda_device_is_nvidia_and_dedicated_vram_reported():
    props = torch.cuda.get_device_properties(0)
    assert "NVIDIA" in props.name or "GeForce" in props.name or "RTX" in props.name
    vram_gb = props.total_memory / 2**30
    # dedicated memory only; on the target laptop this is ~4 GB (never the 7.6 GB "shared" figure)
    assert 1 < vram_gb < 100


@pytest.mark.gpu
@needs_cuda
def test_gpu_matmul_fp32_and_fp16():
    a = torch.randn(2048, 2048, device="cuda")
    b = torch.randn(2048, 2048, device="cuda")
    ref = (a.cpu() @ b.cpu())
    assert torch.allclose((a @ b).cpu(), ref, rtol=1e-2, atol=1e-1)
    h = (a.half() @ b.half()).float().cpu()
    assert torch.isfinite(h).all()
    del a, b
    torch.cuda.empty_cache()


def test_select_device_honours_cpu_override(monkeypatch):
    from woobi_ai.shared import hardware
    monkeypatch.setattr(hardware.settings, "device", "cpu")
    assert hardware.select_device() == "cpu"


def test_select_device_falls_back_when_vram_low(monkeypatch):
    from woobi_ai.shared import hardware
    monkeypatch.setattr(hardware.settings, "device", "auto")
    monkeypatch.setattr(hardware, "cuda_usable", lambda: True)
    snap = hardware.memory_snapshot()
    snap.vram_free_mb = 100
    monkeypatch.setattr(hardware, "memory_snapshot", lambda: snap)
    assert hardware.select_device(min_free_vram_mb=700) == "cpu"


def test_forcing_cuda_without_gpu_raises(monkeypatch):
    from woobi_ai.shared import hardware
    from woobi_ai.shared.errors import ResourceError
    monkeypatch.setattr(hardware.settings, "device", "cuda")
    monkeypatch.setattr(hardware, "cuda_usable", lambda: False)
    with pytest.raises(ResourceError):
        hardware.select_device()
