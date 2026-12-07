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


def test_openclip_missing_files_is_clean_error(monkeypatch, tmp_path):
    from woobi_ai.fashion_intelligence import openclip_backend
    from woobi_ai.shared.errors import ModelUnavailableError
    monkeypatch.setattr(openclip_backend.settings, "home", tmp_path)
    with pytest.raises(ModelUnavailableError, match="download_models.py --fashion-siglip"):
        openclip_backend.OpenClipFashionClassifier(model_id="Marqo/marqo-fashionSigLIP", device="cpu")


@pytest.mark.parametrize("configured, cuda, files, expected", [
    ("auto", True, True, "Marqo/marqo-fashionSigLIP"),           # GPU + downloaded -> Marqo
    ("auto", True, False, "openai/clip-vit-base-patch32"),       # GPU but Marqo missing -> CLIP
    ("auto", False, True, "openai/clip-vit-base-patch32"),       # CPU-only -> CLIP
    ("openai/clip-vit-base-patch32", True, True, "openai/clip-vit-base-patch32"),  # explicit wins
    ("Marqo/marqo-fashionSigLIP", False, True, "Marqo/marqo-fashionSigLIP"),
])
def test_resolve_clip_model(monkeypatch, configured, cuda, files, expected):
    from woobi_ai.fashion_intelligence import clip_backend
    monkeypatch.setattr(clip_backend.settings, "clip_model_id", configured)
    monkeypatch.setattr(torch.cuda, "is_available", lambda: cuda)
    monkeypatch.setattr(clip_backend, "openclip_files_present", lambda model_id: files)
    assert clip_backend.resolve_clip_model() == expected


def test_clip_hf_model_id_never_returns_auto_or_openclip(monkeypatch):
    from woobi_ai.shared.config import settings
    for configured in ("auto", "Marqo/marqo-fashionSigLIP"):
        monkeypatch.setattr(settings, "clip_model_id", configured)
        assert settings.clip_hf_model_id == "openai/clip-vit-base-patch32"
        assert settings.clip_load_kwargs["revision"] == "c237dc49a33fc61debc9276459120b7eac67e7ef"


def test_get_clip_classifier_builds_openclip_for_marqo(monkeypatch):
    from woobi_ai.fashion_intelligence import clip_backend, openclip_backend
    from woobi_ai.shared.models import model_cache
    monkeypatch.setattr(clip_backend, "resolve_clip_model", lambda: "Marqo/marqo-fashionSigLIP")
    monkeypatch.setattr(model_cache, "get", lambda key, factory: factory())
    monkeypatch.setattr(openclip_backend.OpenClipFashionClassifier, "__init__",
                        lambda self, model_id=None, device=None: setattr(self, "model_id", model_id))
    clf = clip_backend.get_clip_classifier()
    assert isinstance(clf, openclip_backend.OpenClipFashionClassifier) and clf.model_id == "Marqo/marqo-fashionSigLIP"


def _result(neck_conf):
    return {"attributes": {"neckline": {"label": "v-neck", "confidence": neck_conf}, "sleeve_length": {"label": "short sleeve", "confidence": 0.9}},
            "attribute_candidates": {"neckline": [{"label": "v-neck", "confidence": neck_conf}], "sleeve_length": []}}


def test_neckline_hidden_at_or_below_threshold():
    from woobi_ai.fashion_intelligence.classifier import apply_attribute_policy
    for conf in (0.35, 0.6):
        out = apply_attribute_policy(_result(conf))
        assert "neckline" not in out["attributes"] and "neckline" not in out["attribute_candidates"]
        assert out["suppressed_attributes"]["neckline"] == {"reason": "low_confidence", "confidence": conf, "min_confidence": 0.6}
        assert "sleeve_length" in out["attributes"]


def test_neckline_shown_above_threshold():
    from woobi_ai.fashion_intelligence.classifier import apply_attribute_policy
    out = apply_attribute_policy(_result(0.61))
    assert out["attributes"]["neckline"]["label"] == "v-neck" and "suppressed_attributes" not in out


def test_policy_ignores_results_without_neckline():
    from woobi_ai.fashion_intelligence.classifier import apply_attribute_policy
    assert apply_attribute_policy({"attributes": {"colours": []}}) == {"attributes": {"colours": []}}


def _fashion_siglip_present() -> bool:
    from woobi_ai.shared.config import OPENCLIP_MODELS, settings
    spec = OPENCLIP_MODELS["Marqo/marqo-fashionSigLIP"]
    return all((settings.models_dir / spec["dir"] / f).is_file() for _, _, f, _ in spec["files"])


@pytest.mark.gpu
@pytest.mark.skipif(not torch.cuda.is_available(), reason="CUDA not available on this machine")
def test_fashion_siglip_real_weights_gpu():
    pytest.importorskip("open_clip")
    if not _fashion_siglip_present():
        pytest.skip("Marqo-FashionSigLIP not downloaded (scripts/download_models.py --fashion-siglip)")
    from woobi_ai.fashion_intelligence.openclip_backend import OpenClipFashionClassifier
    from woobi_ai.shared.config import settings
    from woobi_ai.shared.image_io import load_rgb
    clf = OpenClipFashionClassifier(model_id="Marqo/marqo-fashionSigLIP", device="cuda")
    out = clf.classify(load_rgb(settings.examples_dir / "synthetic_tshirt_navy_striped.png"))
    clf.close()
    assert out["backend"] == "openclip_zero_shot:Marqo/marqo-fashionSigLIP"
    assert out["precision"] == "float16"
    assert out["predictions"][0]["category"] == "t-shirt"
    assert out["attributes"]["pattern"]["label"] == "striped"
    assert out["attributes"]["sleeve_length"]["label"] == "short sleeve"


def test_clip_missing_weights_is_clean_error(monkeypatch):
    from woobi_ai.fashion_intelligence import clip_backend
    from woobi_ai.shared.errors import ModelUnavailableError
    monkeypatch.setattr(clip_backend.settings, "clip_model_id", "woobi/does-not-exist")
    monkeypatch.setenv("HF_HUB_OFFLINE", "1")
    with pytest.raises(ModelUnavailableError):
        clip_backend.ClipFashionClassifier(device="cpu")
