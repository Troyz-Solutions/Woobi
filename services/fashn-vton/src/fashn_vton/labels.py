# Copyright 2026 Woobi. Licensed under the Apache License, Version 2.0 (see ../../LICENSE).
"""Human-parsing label names used by FASHN VTON's preprocessing.

Woobi change (2026-12-07): these constants used to be imported from the ``fashn-human-parser``
package, whose LICENSE points to the NVIDIA Source Code License for SegFormer (non-commercial,
research/evaluation only). They are plain label names and ids, re-declared here so that importing
``fashn_vton`` no longer pulls in that package. Ids/names match fashn-human-parser 0.1.1 exactly,
so any parser that emits this 18-label scheme (e.g. Woobi AI's MediaPipe stand-in) can be used.
"""
from typing import Dict, List

IDS_TO_LABELS: Dict[int, str] = {
    0: "background", 1: "face", 2: "hair", 3: "top", 4: "dress", 5: "skirt", 6: "pants", 7: "belt",
    8: "bag", 9: "hat", 10: "scarf", 11: "glasses", 12: "arms", 13: "hands", 14: "legs", 15: "feet",
    16: "torso", 17: "jewelry",
}
LABELS_TO_IDS: Dict[str, int] = {v: k for k, v in IDS_TO_LABELS.items()}

CATEGORY_TO_BODY_COVERAGE: Dict[str, str] = {"tops": "upper", "bottoms": "lower", "one-pieces": "full"}

BODY_COVERAGE_TO_LABELS: Dict[str, List[str]] = {
    "upper": ["top", "dress", "scarf"],
    "lower": ["skirt", "pants", "belt"],
    "full": ["top", "dress", "scarf", "skirt", "pants", "belt"],
}

# Labels preserved during try-on
IDENTITY_LABELS: List[str] = ["face", "hair", "jewelry", "bag", "glasses", "hat"]
