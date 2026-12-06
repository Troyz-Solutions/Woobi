"""CLIP zero-shot backend: code path with a tiny random model (real weights are tested on the laptop)."""
import numpy as np
import pytest

torch = pytest.importorskip("torch")
transformers = pytest.importorskip("transformers")


def _tiny_clip():
    from transformers import CLIPConfig, CLIPModel
    cfg = CLIPConfig(
        text_config=dict(vocab_size=512, hidden_size=32, intermediate_size=64, num_hidden_layers=1,
                         num_attention_heads=2, max_position_embeddings=32),
        vision_config=dict(hidden_size=32, intermediate_size=64, num_hidden_layers=1, num_attention_heads=2,
                           image_size=32, patch_size=8),
        projection_dim=16,
    )
    torch.manual_seed(0)
    return CLIPModel(cfg)


def _tokenize(texts):
    ids = [[1] + [hash(w) % 500 + 2 for w in t.split()][:30] for t in texts]
    width = max(map(len, ids))
    ids = [r + [0] * (width - len(r)) for r in ids]
    t = torch.tensor(ids)
    return {"input_ids": t, "attention_mask": (t != 0).long()}


def _preprocess(img):
    import cv2
    x = cv2.resize(img, (32, 32)).astype(np.float32) / 255.0
    return {"pixel_values": torch.from_numpy(x).permute(2, 0, 1)[None]}


def test_clip_backend_cpu_path():
    from woobi_ai.fashion_intelligence.clip_backend import PROMPT_SETS, ClipFashionClassifier
    clf = ClipFashionClassifier(model=_tiny_clip(), tokenize=_tokenize, preprocess=_preprocess, device="cpu")
    out = clf.classify(np.random.default_rng(0).integers(0, 255, (64, 64, 3), dtype=np.uint8))
    assert out["device"] == "cpu" and out["precision"] == "float32"
    assert len(out["predictions"]) == 3
    assert sum(p["confidence"] for p in out["attribute_candidates"]["sleeve_length"]) <= 1.0001
    assert set(out["attributes"]) == set(PROMPT_SETS) - {"category"}
    assert "elapsed_ms" in out["perf"]


@pytest.mark.gpu
@pytest.mark.skipif(not torch.cuda.is_available(), reason="CUDA not available on this machine")
def test_clip_backend_gpu_fp16():
    from woobi_ai.fashion_intelligence.clip_backend import ClipFashionClassifier
    clf = ClipFashionClassifier(model=_tiny_clip(), tokenize=_tokenize, preprocess=_preprocess, device="cuda")
    out = clf.classify(np.zeros((64, 64, 3), np.uint8))
    assert out["device"] == "cuda" and out["precision"] == "float16"
    assert out["perf"]["vram_peak_mb"] < 4096


def test_clip_missing_weights_is_clean_error(monkeypatch):
    from woobi_ai.fashion_intelligence import clip_backend
    from woobi_ai.shared.errors import ModelUnavailableError
    monkeypatch.setattr(clip_backend.settings, "clip_model_id", "woobi/does-not-exist")
    monkeypatch.setenv("HF_HUB_OFFLINE", "1")
    with pytest.raises(ModelUnavailableError):
        clip_backend.ClipFashionClassifier(device="cpu")
