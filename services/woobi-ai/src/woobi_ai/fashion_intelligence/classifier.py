"""Fashion image classification.

Backends
--------
``mediapipe`` (default, always available, CPU, Apache-2.0)
    EfficientNet-Lite0 trained on ImageNet-1k. ImageNet contains ~45 apparel /
    accessory classes; their scores are aggregated into Woobi garment categories.
    Good at broad categories (top, trousers, coat, dress, footwear, bag ...).
    It cannot judge sleeve length or neckline.

``clip`` (optional, GPU fp16 or CPU, MIT weights, see clip_backend.py)
    Zero-shot CLIP over Woobi prompt sets: category, pattern, sleeve length,
    neckline, style. Needs torch + transformers + ~600 MB of weights.

Every result also carries classical-CV attributes that need no model: dominant
colours (k-means in CIELAB over the garment mask) and a pattern heuristic.
"""
from __future__ import annotations

from collections import defaultdict
from typing import Any

import numpy as np

from ..shared.config import settings
from ..shared.errors import InvalidImageError
from ..shared.image_io import ImageInput, load_rgb
from ..shared.models import ensure_model, model_cache
from .color import dominant_colours
from .pattern import detect_pattern

# ImageNet label -> Woobi category. Labels are as emitted by the MediaPipe model.
IMAGENET_TO_WOOBI: dict[str, str] = {
    "jersey": "top", "sweatshirt": "top", "cardigan": "knitwear", "pajama": "sleepwear",
    "jean": "trousers", "miniskirt": "skirt", "overskirt": "skirt", "hoopskirt": "skirt", "sarong": "skirt",
    "trench coat": "outerwear", "fur coat": "outerwear", "lab coat": "outerwear", "poncho": "outerwear",
    "cloak": "outerwear", "bulletproof vest": "outerwear",
    "suit": "suit", "military uniform": "suit", "academic gown": "dress", "gown": "dress",
    "kimono": "dress", "abaya": "dress", "vestment": "dress", "apron": "apron",
    "bikini": "swimwear", "maillot": "swimwear", "swimming trunks": "swimwear",
    "brassiere": "underwear",
    "running shoe": "footwear", "loafer": "footwear", "clog": "footwear", "cowboy boot": "footwear",
    "sandal": "footwear", "Christmas stocking": "hosiery", "sock": "hosiery",
    "sombrero": "headwear", "cowboy hat": "headwear", "bonnet": "headwear", "mortarboard": "headwear",
    "shower cap": "headwear", "swimming cap": "headwear", "crash helmet": "headwear",
    "bow tie": "accessory", "Windsor tie": "accessory", "stole": "accessory", "feather boa": "accessory",
    "bib": "accessory", "mitten": "accessory", "sunglass": "accessory", "sunglasses": "accessory",
    "necklace": "jewellery", "purse": "bag", "backpack": "bag", "mailbag": "bag", "wallet": "bag",
    "wool": "textile", "velvet": "textile", "chain mail": "textile",
}


def _classifier():
    def build():
        import mediapipe as mp
        from mediapipe.tasks.python import BaseOptions, vision

        opts = vision.ImageClassifierOptions(
            base_options=BaseOptions(model_asset_path=str(ensure_model("classifier_effnet_lite0"))),
            max_results=50,
        )
        return vision.ImageClassifier.create_from_options(opts), mp
    return model_cache.get("classifier_effnet_lite0", build)


def imagenet_scores(rgb: np.ndarray) -> list[tuple[str, float]]:
    clf, mp = _classifier()
    res = clf.classify(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(rgb)))
    return [(c.category_name, float(c.score)) for c in res.classifications[0].categories]


def classify_mediapipe(rgb: np.ndarray, top_k: int = 3) -> dict[str, Any]:
    raw = imagenet_scores(rgb)
    agg: dict[str, float] = defaultdict(float)
    evidence: dict[str, list] = defaultdict(list)
    for label, score in raw:
        cat = IMAGENET_TO_WOOBI.get(label)
        if cat:
            agg[cat] += score
            evidence[cat].append({"imagenet_label": label, "score": round(score, 4)})
    apparel_mass = sum(agg.values())
    ranked = sorted(agg.items(), key=lambda kv: -kv[1])[:top_k]
    preds = [
        {
            "category": cat,
            # share among apparel classes, plus the raw probability mass for honesty
            "confidence": round(score / apparel_mass, 3) if apparel_mass else 0.0,
            "raw_probability": round(score, 4),
            "evidence": evidence[cat][:3],
        }
        for cat, score in ranked
    ]
    return {
        "backend": "mediapipe_efficientnet_lite0",
        "predictions": preds,
        "apparel_probability": round(apparel_mass, 4),
        "is_fashion_image": apparel_mass >= 0.15,
        "imagenet_top5": [{"label": l, "score": round(s, 4)} for l, s in raw[:5]],
        "unsupported_attributes": ["sleeve_length", "neckline"],
    }


def classify(
    source: ImageInput,
    backend: str = "mediapipe",
    with_attributes: bool = True,
    segmentation_mode: str = "auto",
) -> dict[str, Any]:
    """Classify a clothing image and extract attributes.

    The colour/pattern attributes use the garment mask from the segmentation
    module so the background does not pollute the colour palette.
    """
    rgb = load_rgb(source)
    if backend == "mediapipe":
        result = classify_mediapipe(rgb)
    elif backend == "clip":
        from .clip_backend import get_clip_classifier

        result = get_clip_classifier().classify(rgb)
    else:
        raise InvalidImageError(f"Unknown backend '{backend}'. Use 'mediapipe' or 'clip'.")
    if with_attributes:
        from ..garment_segmentation.segmenter import segment_garment

        seg = segment_garment(rgb, mode=segmentation_mode, return_images=False)
        mask = seg["_mask"] if seg["garment_found"] else None
        attrs: dict[str, Any] = {
            "segmentation_mode": seg["mode"],
            "garment_bbox": seg["garment"]["bbox"] if seg["garment"] else None,
            "colours": dominant_colours(rgb, mask),
        }
        heuristic = detect_pattern(rgb, mask)
        attrs["pattern"] = result.get("attributes", {}).get("pattern") or heuristic
        attrs["pattern_heuristic"] = heuristic
        if "attributes" in result:  # CLIP zero-shot attributes win when present
            for k, v in result["attributes"].items():
                attrs.setdefault(k, v)
        result["attributes"] = attrs
    return apply_attribute_policy(result)


def apply_attribute_policy(result: dict[str, Any]) -> dict[str, Any]:
    """Hide attributes that are too unreliable to show users.

    Neckline was 0/3 correct with CLIP ViT-B/32 and 0/2 with Marqo-FashionSigLIP on the laptop eval
    (MODEL_CATALOG.md), so it is returned only when its confidence is above
    WOOBI_AI_NECKLINE_MIN_CONFIDENCE (default 0.6). Hidden values are listed in ``suppressed_attributes``.
    """
    threshold = settings.neckline_min_confidence
    attrs = result.get("attributes") or {}
    neck = attrs.get("neckline")
    if isinstance(neck, dict) and "confidence" in neck and not neck["confidence"] > threshold:
        attrs.pop("neckline")
        result.setdefault("suppressed_attributes", {})["neckline"] = {
            "reason": "low_confidence", "confidence": neck["confidence"], "min_confidence": threshold}
        (result.get("attribute_candidates") or {}).pop("neckline", None)
    return result
