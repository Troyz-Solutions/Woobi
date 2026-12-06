"""GLB (binary glTF 2.0) inspection and pose -> Woobi mannequin bone mapping.

Pure-Python (stdlib + numpy), read-only: it never modifies a GLB. Intended to
feed garment / avatar metadata into the existing Three.js 3D Studio without
replacing any of its modules.
"""
from __future__ import annotations

import json
import struct
from pathlib import Path
from typing import Any

import numpy as np

from ..shared.errors import InvalidImageError

GLB_MAGIC = 0x46546C67  # "glTF"
JSON_CHUNK = 0x4E4F534A
BIN_CHUNK = 0x004E4942

GARMENT_HINTS = {
    "top": ("top", "shirt", "tshirt", "blouse", "jacket", "coat", "hoodie", "sweater", "bra"),
    "bottom": ("bottom", "trouser", "pant", "jean", "skirt", "short", "brief"),
    "dress": ("dress", "gown"),
    "footwear": ("shoe", "footwear", "boot", "sneaker", "heel"),
    "body": ("body", "torso", "head", "skin", "hair", "eye", "teeth"),
}


def read_glb_json(path: str | Path) -> tuple[dict[str, Any], int]:
    path = Path(path)
    with path.open("rb") as fh:
        header = fh.read(12)
        if len(header) < 12:
            raise InvalidImageError(f"{path.name}: not a GLB file (too short).")
        magic, version, length = struct.unpack("<III", header)
        if magic != GLB_MAGIC:
            raise InvalidImageError(f"{path.name}: not a GLB file (bad magic).")
        if version != 2:
            raise InvalidImageError(f"{path.name}: glTF version {version} not supported (need 2).")
        chunk_len, chunk_type = struct.unpack("<II", fh.read(8))
        if chunk_type != JSON_CHUNK:
            raise InvalidImageError(f"{path.name}: first chunk is not JSON.")
        return json.loads(fh.read(chunk_len)), length


def _guess_role(name: str | None) -> str:
    n = (name or "").lower().replace("_", "").replace("-", "")
    for role, keys in GARMENT_HINTS.items():
        if any(k in n for k in keys):
            return role
    return "unknown"


def inspect_glb(path: str | Path) -> dict[str, Any]:
    gltf, total = read_glb_json(path)
    accessors = gltf.get("accessors", [])
    meshes = []
    all_min, all_max = [], []
    for m in gltf.get("meshes", []):
        verts = 0
        mins, maxs = [], []
        mats = set()
        for prim in m.get("primitives", []):
            pos = prim.get("attributes", {}).get("POSITION")
            if pos is not None:
                acc = accessors[pos]
                verts += acc.get("count", 0)
                if "min" in acc and "max" in acc:
                    mins.append(acc["min"]), maxs.append(acc["max"])
            if "material" in prim:
                mats.add(prim["material"])
        bbox = None
        if mins:
            lo, hi = np.min(mins, axis=0), np.max(maxs, axis=0)
            all_min.append(lo), all_max.append(hi)
            bbox = {"min": np.round(lo, 4).tolist(), "max": np.round(hi, 4).tolist(),
                    "size": np.round(hi - lo, 4).tolist()}
        meshes.append({
            "name": m.get("name"), "role_guess": _guess_role(m.get("name")),
            "primitives": len(m.get("primitives", [])), "vertices": verts,
            "materials": sorted(mats), "local_bbox": bbox,
        })
    materials = []
    for mat in gltf.get("materials", []):
        pbr = mat.get("pbrMetallicRoughness", {})
        materials.append({
            "name": mat.get("name"),
            "base_color_factor": pbr.get("baseColorFactor"),
            "has_base_color_texture": "baseColorTexture" in pbr,
            "has_normal_map": "normalTexture" in mat,
            "metallic": pbr.get("metallicFactor"), "roughness": pbr.get("roughnessFactor"),
            "alpha_mode": mat.get("alphaMode", "OPAQUE"),
        })
    nodes = gltf.get("nodes", [])
    skins = [{"name": s.get("name"), "joints": [nodes[i].get("name") for i in s.get("joints", [])]}
             for s in gltf.get("skins", [])]
    images = [{"name": im.get("name"), "mime_type": im.get("mimeType"), "uri": im.get("uri")}
              for im in gltf.get("images", [])]
    scene_bbox = None
    if all_min:
        lo, hi = np.min(all_min, axis=0), np.max(all_max, axis=0)
        scene_bbox = {"min": np.round(lo, 4).tolist(), "max": np.round(hi, 4).tolist(),
                      "size": np.round(hi - lo, 4).tolist(),
                      "note": "union of mesh-local bounds; node transforms not applied"}
    return {
        "file": Path(path).name,
        "file_size_mb": round(Path(path).stat().st_size / 2**20, 2),
        "glb_declared_length": total,
        "generator": gltf.get("asset", {}).get("generator"),
        "counts": {k: len(gltf.get(k, [])) for k in ("nodes", "meshes", "materials", "textures", "images", "skins", "animations")},
        "extensions_used": gltf.get("extensionsUsed", []),
        "meshes": meshes,
        "materials": materials,
        "images": images,
        "skins": skins,
        "animations": [a.get("name") for a in gltf.get("animations", [])],
        "scene_bbox": scene_bbox,
        "is_rigged": bool(skins),
    }


# MediaPipe landmark pairs that define each Woobi mannequin bone (see woobi_female_mannequin.glb).
MANNEQUIN_BONES: dict[str, tuple[str, str]] = {
    "UpperArm_L": ("left_shoulder", "left_elbow"),
    "Forearm_L": ("left_elbow", "left_wrist"),
    "UpperArm_R": ("right_shoulder", "right_elbow"),
    "Forearm_R": ("right_elbow", "right_wrist"),
    "Thigh_L": ("left_hip", "left_knee"),
    "Shin_L": ("left_knee", "left_ankle"),
    "Thigh_R": ("right_hip", "right_knee"),
    "Shin_R": ("right_knee", "right_ankle"),
}


def pose_to_mannequin(keypoints: list[dict], min_visibility: float = 0.5) -> dict[str, Any]:
    """Convert pose landmarks into per-bone directions for the Woobi mannequin rig.

    Uses MediaPipe world landmarks (metres, hip-centred, y down) when present,
    otherwise image-plane coordinates. Output vectors are unit length in a
    Three.js-style frame (x right, y up, z towards camera) so the 3D Studio can
    aim each bone with Quaternion.setFromUnitVectors(restDir, dir).
    """
    kp = {p["name"]: p for p in keypoints}
    bones: dict[str, Any] = {}
    for bone, (a, b) in MANNEQUIN_BONES.items():
        if a not in kp or b not in kp:
            continue
        pa, pb = kp[a], kp[b]
        vis = min(pa.get("visibility", 1.0), pb.get("visibility", 1.0))
        if "world_m" in pa and "world_m" in pb:
            v = np.subtract(pb["world_m"], pa["world_m"]).astype(float)
            source = "world"
        else:
            v = np.array([pb["x"] - pa["x"], pb["y"] - pa["y"], 0.0])
            source = "image"
        v = v * np.array([1.0, -1.0, -1.0])  # MediaPipe (y down, z away) -> Three.js (y up, z toward camera)
        n = float(np.linalg.norm(v))
        if n < 1e-6:
            continue
        bones[bone] = {
            "direction": np.round(v / n, 4).tolist(),
            "length": round(n, 4),
            "visibility": round(float(vis), 3),
            "reliable": vis >= min_visibility,
            "source": source,
        }
    return {"rig": "woobi_mannequin_v1", "bones": bones, "frame": "threejs (x right, y up, z toward camera)"}
