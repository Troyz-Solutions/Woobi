"""Human pose estimation with MediaPipe Pose Landmarker (lite, Apache-2.0).

Outputs 33 landmarks in pixel and normalised coordinates, a Woobi-friendly
subset (shoulders, elbows, wrists, hips, knees, ankles), a torso-normalised pose
(origin = hip midpoint, unit = torso length) that is independent of image size
and the subject's distance from the camera, and simple body measurements in
torso units for avatar alignment.
"""
from __future__ import annotations

from typing import Any

import cv2
import numpy as np

from ..shared.errors import InvalidImageError
from ..shared.image_io import ImageInput, encode_png_b64, load_rgb
from ..shared.models import ensure_model, model_cache

LANDMARK_NAMES = [
    "nose", "left_eye_inner", "left_eye", "left_eye_outer", "right_eye_inner", "right_eye",
    "right_eye_outer", "left_ear", "right_ear", "mouth_left", "mouth_right", "left_shoulder",
    "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist", "left_pinky",
    "right_pinky", "left_index", "right_index", "left_thumb", "right_thumb", "left_hip", "right_hip",
    "left_knee", "right_knee", "left_ankle", "right_ankle", "left_heel", "right_heel",
    "left_foot_index", "right_foot_index",
]
CORE = [
    "left_shoulder", "right_shoulder", "left_elbow", "right_elbow", "left_wrist", "right_wrist",
    "left_hip", "right_hip", "left_knee", "right_knee", "left_ankle", "right_ankle",
]
SKELETON = [
    ("left_shoulder", "right_shoulder"), ("left_shoulder", "left_elbow"), ("left_elbow", "left_wrist"),
    ("right_shoulder", "right_elbow"), ("right_elbow", "right_wrist"), ("left_shoulder", "left_hip"),
    ("right_shoulder", "right_hip"), ("left_hip", "right_hip"), ("left_hip", "left_knee"),
    ("left_knee", "left_ankle"), ("right_hip", "right_knee"), ("right_knee", "right_ankle"),
    ("nose", "left_shoulder"), ("nose", "right_shoulder"),
]


def _landmarker():
    def build():
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision

        opts = vision.PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(ensure_model("pose_lite"))),
            running_mode=vision.RunningMode.IMAGE,
            num_poses=1,
            min_pose_detection_confidence=0.5,
        )
        return vision.PoseLandmarker.create_from_options(opts), mp
    return model_cache.get("pose_lite", build)


def _dist(a: dict, b: dict) -> float:
    return float(np.hypot(a["x"] - b["x"], a["y"] - b["y"]))


def normalise(kp: dict[str, dict]) -> dict[str, Any] | None:
    """Translate to hip midpoint and scale by torso length (shoulder mid -> hip mid)."""
    try:
        hip = np.array([(kp["left_hip"]["x"] + kp["right_hip"]["x"]) / 2, (kp["left_hip"]["y"] + kp["right_hip"]["y"]) / 2])
        sh = np.array([(kp["left_shoulder"]["x"] + kp["right_shoulder"]["x"]) / 2, (kp["left_shoulder"]["y"] + kp["right_shoulder"]["y"]) / 2])
    except KeyError:
        return None
    torso = float(np.linalg.norm(sh - hip))
    if torso < 1e-6:
        return None
    pts = {n: [round((p["x"] - hip[0]) / torso, 4), round((p["y"] - hip[1]) / torso, 4)] for n, p in kp.items()}
    return {"origin": "hip_midpoint", "unit": "torso_length", "torso_length_px": round(torso, 1), "points": pts}


def measurements(kp: dict[str, dict]) -> dict[str, float]:
    torso = None
    out: dict[str, float] = {}
    try:
        sh_mid = {"x": (kp["left_shoulder"]["x"] + kp["right_shoulder"]["x"]) / 2, "y": (kp["left_shoulder"]["y"] + kp["right_shoulder"]["y"]) / 2}
        hip_mid = {"x": (kp["left_hip"]["x"] + kp["right_hip"]["x"]) / 2, "y": (kp["left_hip"]["y"] + kp["right_hip"]["y"]) / 2}
        torso = _dist(sh_mid, hip_mid)
    except KeyError:
        return out
    pairs = {
        "shoulder_width": ("left_shoulder", "right_shoulder"),
        "hip_width": ("left_hip", "right_hip"),
        "left_upper_arm": ("left_shoulder", "left_elbow"), "right_upper_arm": ("right_shoulder", "right_elbow"),
        "left_forearm": ("left_elbow", "left_wrist"), "right_forearm": ("right_elbow", "right_wrist"),
        "left_thigh": ("left_hip", "left_knee"), "right_thigh": ("right_hip", "right_knee"),
        "left_shin": ("left_knee", "left_ankle"), "right_shin": ("right_knee", "right_ankle"),
    }
    for name, (a, b) in pairs.items():
        if a in kp and b in kp:
            out[name] = round(_dist(kp[a], kp[b]) / torso, 3)
    out["torso_length_px"] = round(torso, 1)
    return out


def draw_pose(rgb: np.ndarray, kp: dict[str, dict], min_vis: float = 0.5) -> np.ndarray:
    vis = rgb.copy()
    t = max(2, round(max(vis.shape[:2]) / 300))
    for a, b in SKELETON:
        if a in kp and b in kp and min(kp[a]["visibility"], kp[b]["visibility"]) >= min_vis:
            cv2.line(vis, (int(kp[a]["x"]), int(kp[a]["y"])), (int(kp[b]["x"]), int(kp[b]["y"])), (255, 200, 0), t, cv2.LINE_AA)
    for n, p in kp.items():
        if p["visibility"] >= min_vis:
            colour = (255, 60, 60) if n in CORE else (60, 200, 255)
            cv2.circle(vis, (int(p["x"]), int(p["y"])), t + 2, colour, -1, cv2.LINE_AA)
    return vis


def estimate_pose(source: ImageInput, return_visualization: bool = True) -> dict[str, Any]:
    rgb = load_rgb(source)
    h, w = rgb.shape[:2]
    landmarker, mp = _landmarker()
    res = landmarker.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb)))
    if not res.pose_landmarks:
        return {"person_found": False, "image_size": {"width": w, "height": h}, "keypoints": [], "backend": "mediapipe_pose_landmarker_lite"}
    lms = res.pose_landmarks[0]
    world = res.pose_world_landmarks[0] if res.pose_world_landmarks else None
    keypoints = []
    kp: dict[str, dict] = {}
    for i, lm in enumerate(lms):
        p = {
            "name": LANDMARK_NAMES[i],
            "x": round(lm.x * w, 1), "y": round(lm.y * h, 1),
            "x_norm": round(lm.x, 4), "y_norm": round(lm.y, 4), "z": round(lm.z, 4),
            "visibility": round(float(lm.visibility or 0.0), 3),
        }
        if world is not None:  # metres, origin at hip centre
            p["world_m"] = [round(world[i].x, 4), round(world[i].y, 4), round(world[i].z, 4)]
        keypoints.append(p)
        kp[p["name"]] = p
    out: dict[str, Any] = {
        "person_found": True,
        "backend": "mediapipe_pose_landmarker_lite",
        "image_size": {"width": w, "height": h},
        "keypoints": keypoints,
        "core_keypoints": {n: {k: kp[n][k] for k in ("x", "y", "visibility")} for n in CORE},
        "normalized_pose": normalise(kp),
        "measurements_torso_units": measurements(kp),
        "mean_core_visibility": round(float(np.mean([kp[n]["visibility"] for n in CORE])), 3),
    }
    if return_visualization:
        out["visualization_png_b64"] = encode_png_b64(draw_pose(rgb, kp))
    out["_rgb"] = rgb
    out["_kp"] = kp
    return out


def validate_person(result: dict) -> None:
    if not result.get("person_found"):
        raise InvalidImageError("No person detected in the image.")
