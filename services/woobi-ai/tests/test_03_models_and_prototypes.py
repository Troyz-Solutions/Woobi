"""7. Model loading, 8. fashion classification, 9. garment segmentation, 10. pose estimation."""
import numpy as np
import pytest

from woobi_ai.shared.models import MEDIAPIPE_MODELS, _sha256

pytestmark = pytest.mark.usefixtures("models_present")


@pytest.mark.parametrize("key", list(MEDIAPIPE_MODELS))
def test_model_checksum(key):
    spec = MEDIAPIPE_MODELS[key]
    assert _sha256(spec.path) == spec.sha256


def test_models_load_and_unload():
    from woobi_ai.shared.models import model_cache
    from woobi_ai.pose_estimation.estimator import _landmarker
    _landmarker()
    assert "pose_lite" in model_cache.loaded()
    model_cache.unload("pose_lite")
    assert "pose_lite" not in model_cache.loaded()


# ---- Prototype 1: classifier -------------------------------------------------
def test_classify_tshirt_flatlay(examples):
    from woobi_ai.fashion_intelligence.classifier import classify
    r = classify(examples / "synthetic_tshirt_red_solid.png")
    assert r["predictions"][0]["category"] == "top"
    assert 0 < r["predictions"][0]["confidence"] <= 1
    assert r["attributes"]["colours"][0]["name"] == "red"
    assert r["attributes"]["pattern"]["label"] == "solid"


@pytest.mark.parametrize("name,pattern,colour", [
    ("synthetic_tshirt_navy_striped.png", "striped", "navy"),
    ("synthetic_tshirt_green_checked.png", "checked", None),
    ("synthetic_trousers_beige.png", "solid", "beige"),
])
def test_attributes(examples, name, pattern, colour):
    from woobi_ai.fashion_intelligence.classifier import classify
    a = classify(examples / name)["attributes"]
    assert a["pattern"]["label"] == pattern
    if colour:
        assert a["colours"][0]["name"] == colour


def test_classify_person_photo(person_photo):
    from woobi_ai.fashion_intelligence.classifier import classify
    r = classify(person_photo)
    assert r["is_fashion_image"]
    assert r["attributes"]["segmentation_mode"] == "person"


def test_classifier_rejects_unknown_backend(examples):
    from woobi_ai.fashion_intelligence.classifier import classify
    from woobi_ai.shared.errors import InvalidImageError
    with pytest.raises(InvalidImageError):
        classify(examples / "synthetic_tshirt_red_solid.png", backend="nope")


# ---- Prototype 2: segmentation -----------------------------------------------
def test_segment_product_mask_matches_drawn_shape(examples):
    import cv2
    from woobi_ai.garment_segmentation.segmenter import segment_garment
    r = segment_garment(examples / "synthetic_tshirt_red_solid.png", mode="product")
    truth = np.zeros((640, 640), np.uint8)
    import sys
    sys.path.insert(0, str(__import__("pathlib").Path(__file__).resolve().parents[1] / "scripts"))
    from make_examples import tshirt_polygon
    cv2.fillPoly(truth, [tshirt_polygon()], 255)
    pred = r["_mask"] > 0
    iou = (pred & (truth > 0)).sum() / (pred | (truth > 0)).sum()
    assert iou > 0.95, iou
    assert r["mask_png_b64"] and r["cutout_png_b64"]
    assert len(r["garment"]["contour"]) >= 8


def test_segment_person_with_pose_split(person_photo):
    from woobi_ai.garment_segmentation.segmenter import segment_garment
    from woobi_ai.pose_estimation.estimator import estimate_pose
    pose = estimate_pose(person_photo, return_visualization=False)
    r = segment_garment(person_photo, mode="auto", pose_landmarks=pose, return_images=False)
    assert r["mode"] == "person" and r["garment_found"]
    assert r["class_share"]["clothes"] > 0.01
    assert r["regions"]["upper_body"] and r["regions"]["lower_body"]
    # clothes bbox must sit inside the person's shoulder..ankle span
    kp = pose["_kp"]
    bb = r["garment"]["bbox"]
    assert bb["y"] >= kp["nose"]["y"] and bb["y"] + bb["height"] <= kp["left_ankle"]["y"]


def test_segment_rejects_bad_mode(examples):
    from woobi_ai.garment_segmentation.segmenter import segment_garment
    from woobi_ai.shared.errors import InvalidImageError
    with pytest.raises(InvalidImageError):
        segment_garment(examples / "synthetic_tshirt_red_solid.png", mode="x")


# ---- Prototype 3: pose -------------------------------------------------------
def test_pose_keypoints(person_photo):
    from woobi_ai.pose_estimation.estimator import estimate_pose
    r = estimate_pose(person_photo)
    assert r["person_found"] and len(r["keypoints"]) == 33
    kp = r["_kp"]
    assert r["mean_core_visibility"] > 0.8
    # anatomical sanity: shoulders above hips above knees above ankles (image y grows downward)
    for side in ("left", "right"):
        assert kp[f"{side}_shoulder"]["y"] < kp[f"{side}_hip"]["y"] < kp[f"{side}_knee"]["y"] < kp[f"{side}_ankle"]["y"]
    # arms are outstretched in the test photo: wrists far outside the shoulders
    assert abs(kp["left_wrist"]["x"] - kp["right_wrist"]["x"]) > 3 * abs(kp["left_shoulder"]["x"] - kp["right_shoulder"]["x"])
    n = r["normalized_pose"]
    assert n["points"]["left_hip"][1] == pytest.approx(0, abs=0.2)
    assert r["visualization_png_b64"]


def test_pose_no_person():
    from woobi_ai.pose_estimation.estimator import estimate_pose
    blank = np.full((256, 256, 3), 200, np.uint8)
    assert estimate_pose(blank)["person_found"] is False


def test_outfit_geometry(person_photo):
    from woobi_ai.fashion_intelligence.outfit import analyze_outfit
    r = analyze_outfit(person_photo)
    assert r["sleeve_length"] == "sleeveless"
    assert r["leg_coverage"] == "shorts or above-knee"


def test_pose_to_mannequin(person_photo):
    from woobi_ai.pose_estimation.estimator import estimate_pose
    from woobi_ai.three_d_intelligence.glb import pose_to_mannequin
    m = pose_to_mannequin(estimate_pose(person_photo, return_visualization=False)["keypoints"])
    assert set(m["bones"]) >= {"UpperArm_L", "UpperArm_R", "Thigh_L", "Shin_R"}
    for b in m["bones"].values():
        assert abs(np.linalg.norm(b["direction"]) - 1) < 1e-3
    # outstretched arms are roughly horizontal
    assert abs(m["bones"]["UpperArm_L"]["direction"][1]) < 0.5
