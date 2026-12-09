"""MediaPipe -> FASHN label mapping (pure numpy; no models needed)."""
import numpy as np

from woobi_ai.virtual_tryon.mediapipe_human_parser import (
    FASHN_LABELS, L, MP_BODY, MP_CLOTHES, MP_FACE, MP_HAIR, MP_OTHERS, colorize, to_fashn_labels,
)


def _kp():
    pts = {
        "left_shoulder": (30, 30), "right_shoulder": (70, 30), "left_elbow": (20, 55), "right_elbow": (80, 55),
        "left_wrist": (15, 80), "right_wrist": (85, 80), "left_index": (14, 88), "right_index": (86, 88),
        "left_pinky": (12, 86), "right_pinky": (88, 86), "left_thumb": (18, 86), "right_thumb": (82, 86),
        "left_hip": (38, 100), "right_hip": (62, 100), "left_knee": (38, 140), "right_knee": (62, 140),
        "left_ankle": (38, 180), "right_ankle": (62, 180), "left_heel": (36, 188), "right_heel": (64, 188),
        "left_foot_index": (30, 192), "right_foot_index": (70, 192),
    }
    return {n: {"x": float(x), "y": float(y), "visibility": 0.99} for n, (x, y) in pts.items()}


def test_label_ids_match_fashn_numbering():
    assert len(FASHN_LABELS) == 18
    assert (L["background"], L["top"], L["pants"], L["arms"], L["hands"], L["legs"], L["feet"], L["torso"]) == \
        (0, 3, 6, 12, 13, 14, 15, 16)


def test_mapping_splits_clothes_and_skin_with_pose():
    cat = np.zeros((200, 100), np.uint8)
    cat[5:20, 40:60] = MP_FACE
    cat[0:5, 40:60] = MP_HAIR
    cat[30:100, 30:70] = MP_CLOTHES      # shirt above the hip line
    cat[100:178, 30:70] = MP_CLOTHES     # trousers below it
    cat[184:195, 28:40] = MP_CLOTHES     # shoe near the left foot
    cat[40:75, 14:24] = MP_BODY          # forearm/upper arm skin
    cat[84:92, 10:20] = MP_BODY          # hand
    cat[2:6, 70:75] = MP_OTHERS
    out = to_fashn_labels(cat, _kp())
    assert out[60, 50] == L["top"]
    assert out[150, 50] == L["pants"]
    assert out[190, 32] == L["feet"]
    assert out[50, 18] == L["arms"]
    assert out[88, 14] == L["hands"]
    assert out[10, 50] == L["face"] and out[2, 50] == L["hair"] and out[3, 72] == L["jewelry"]
    assert out[150, 5] == L["background"]


def test_mapping_without_pose_falls_back_to_top_and_torso():
    cat = np.zeros((20, 20), np.uint8)
    cat[:10] = MP_CLOTHES
    cat[10:] = MP_BODY
    out = to_fashn_labels(cat, None)
    assert set(np.unique(out)) == {L["top"], L["torso"]}
    assert colorize(out).shape == (20, 20, 3)
