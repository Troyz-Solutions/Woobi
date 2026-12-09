"""API contract, 3D inspection, try-on guard and 12. memory consumption."""
import base64
import os

import psutil
import pytest
from fastapi.testclient import TestClient

from woobi_ai.api.app import app
from tests_paths import REPO

client = TestClient(app)


def _post(path, file, **params):
    with open(file, "rb") as fh:
        return client.post(path, params=params, files={"file": (os.path.basename(file), fh, "image/png")})


def test_health():
    r = client.get("/api/ai/health")
    assert r.status_code == 200 and r.json()["success"] is True


def test_system_report_has_no_shared_memory_as_vram():
    d = client.get("/api/ai/system").json()["data"]
    assert "memory" in d and "ram_total_mb" in d["memory"]
    if d["torch"] and d["torch"]["cuda_available"]:
        assert d["torch"]["dedicated_vram_mb"] < 64 * 1024


@pytest.mark.usefixtures("models_present")
def test_api_classify(examples):
    r = _post("/api/ai/fashion/classify", examples / "synthetic_tshirt_red_solid.png")
    body = r.json()
    assert r.status_code == 200 and body["success"]
    assert body["data"]["predictions"][0]["category"] == "top"
    assert not any(k.startswith("_") for k in body["data"])


@pytest.mark.usefixtures("models_present")
def test_api_segment_returns_png(examples):
    r = _post("/api/ai/fashion/segment", examples / "synthetic_trousers_beige.png", mode="product")
    d = r.json()["data"]
    png = base64.b64decode(d["mask_png_b64"])
    assert png[:8] == b"\x89PNG\r\n\x1a\n"
    assert d["garment"]["bbox"]["height"] > 400


@pytest.mark.usefixtures("models_present")
def test_api_pose_with_mannequin(person_photo):
    r = _post("/api/ai/pose/estimate", person_photo, mannequin="true", visualization="false")
    d = r.json()["data"]
    assert d["person_found"] and "mannequin" in d and "visualization_png_b64" not in d


@pytest.mark.usefixtures("models_present")
def test_api_tryon_parse_returns_fashn_label_map(person_photo):
    """Endpoint used by services/fashn-vton (fashn_vton.remote_parser) instead of FASHN's non-commercial parser."""
    import io

    import numpy as np
    from PIL import Image

    r = _post("/api/ai/tryon/parse", person_photo)
    d = r.json()["data"]
    assert r.status_code == 200 and d["person_found"]
    labels = np.asarray(Image.open(io.BytesIO(base64.b64decode(d["labels_png_b64"]))))
    assert labels.ndim == 2 and labels.dtype == np.uint8 and labels.shape == (d["height"], d["width"])
    assert labels.max() < len(d["label_names"]) == 18 and d["label_names"][3] == "top"
    present = {d["label_names"][i] for i in np.unique(labels)}
    assert {"background", "face", "arms"} <= present


def test_api_invalid_image_is_400(tmp_path):
    bad = tmp_path / "bad.png"
    bad.write_bytes(b"hello")
    r = _post("/api/ai/fashion/classify", bad)
    assert r.status_code == 400 and r.json() == {
        "success": False, "error": "invalid_image", "message": r.json()["message"], "details": {}}


def test_api_upload_too_large(tmp_path, monkeypatch):
    from woobi_ai.api import app as app_mod
    monkeypatch.setattr(app_mod.settings, "max_upload_mb", 1)
    big = tmp_path / "big.png"
    big.write_bytes(b"0" * (2 * 2**20))
    assert _post("/api/ai/fashion/classify", big).status_code == 413


def test_api_tryon_is_honest_501(examples):
    f = examples / "synthetic_tshirt_red_solid.png"
    with open(f, "rb") as a, open(f, "rb") as b:
        r = client.post("/api/ai/tryon/generate", files={"person": ("p.png", a), "garment": ("g.png", b)})
    assert r.status_code == 501 and r.json()["error"] == "not_supported"
    assert r.json()["details"]["candidates"]


def test_api_3d_inspect_repo_mannequin():
    r = client.get("/api/ai/3d/inspect", params={"name": "woobi_female_mannequin.glb"})
    d = r.json()["data"]
    assert d["is_rigged"] and "UpperArm_L" in d["skins"][0]["joints"]


def test_api_3d_inspect_blocks_path_traversal():
    r = client.get("/api/ai/3d/inspect", params={"name": "../../etc/passwd"})
    assert r.status_code == 400


def test_glb_avatar_garment_roles():
    from woobi_ai.three_d_intelligence.glb import inspect_glb
    d = inspect_glb(REPO / "avatar_female.glb")
    roles = {m["name"]: m["role_guess"] for m in d["meshes"]}
    assert roles["Wolf3D_Outfit_Top"] == "top" and roles["Wolf3D_Outfit_Bottom"] == "bottom"
    assert roles["Wolf3D_Outfit_Footwear"] == "footwear"


@pytest.mark.usefixtures("models_present")
def test_memory_budget(person_photo, examples):
    """All three prototypes loaded together must stay well inside a 16 GB laptop's budget."""
    from woobi_ai.fashion_intelligence.classifier import classify
    from woobi_ai.pose_estimation.estimator import estimate_pose
    from woobi_ai.shared.models import model_cache
    proc = psutil.Process()
    classify(examples / "synthetic_tshirt_red_solid.png")
    estimate_pose(person_photo)
    rss_loaded = proc.memory_info().rss / 2**20
    for _ in range(5):  # repeated inference must not leak
        classify(person_photo)
        estimate_pose(person_photo)
    rss_after = proc.memory_info().rss / 2**20
    assert rss_after - rss_loaded < 150, (rss_loaded, rss_after)
    model_cache.unload()
    assert model_cache.loaded() == []


def test_unload_endpoint():
    r = client.post("/api/ai/models/unload")
    assert r.status_code == 200 and "memory" in r.json()["data"]
