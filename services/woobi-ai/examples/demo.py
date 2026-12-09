"""Run all three prototypes on the example images and save outputs to WOOBI_AI_HOME/examples/outputs.

    python examples/demo.py [optional/path/to/your/photo.jpg]
"""
import base64
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))
from woobi_ai.fashion_intelligence.classifier import classify  # noqa: E402
from woobi_ai.fashion_intelligence.outfit import analyze_outfit  # noqa: E402
from woobi_ai.garment_segmentation.segmenter import segment_garment  # noqa: E402
from woobi_ai.pose_estimation.estimator import estimate_pose  # noqa: E402
from woobi_ai.shared.config import settings  # noqa: E402

ex = settings.examples_dir
out = ex / "outputs"
out.mkdir(parents=True, exist_ok=True)
person = Path(sys.argv[1]) if len(sys.argv) > 1 else ex / "person_pose.jpg"
garment = ex / "synthetic_tshirt_navy_striped.png"


def strip(d):
    return {k: v for k, v in d.items() if not k.startswith("_") and not k.endswith("_b64")}


c = classify(garment)
print("1. classify:", c["predictions"][0], "| colours:", [x["name"] for x in c["attributes"]["colours"]],
      "| pattern:", c["attributes"]["pattern"]["label"])
s = segment_garment(person)
(out / "cutout.png").write_bytes(base64.b64decode(s["cutout_png_b64"]))
(out / "mask.png").write_bytes(base64.b64decode(s["mask_png_b64"]))
print("2. segment:", s["mode"], s["garment"] and s["garment"]["bbox"])
p = estimate_pose(person)
if p["person_found"]:
    (out / "pose.png").write_bytes(base64.b64decode(p["visualization_png_b64"]))
print("3. pose: person_found =", p["person_found"], "| core visibility", p.get("mean_core_visibility"))
o = analyze_outfit(person)
print("4. outfit:", o.get("sleeve_length"), "/", o.get("leg_coverage"))
(out / "results.json").write_text(json.dumps({"classify": strip(c), "segment": strip(s), "pose": strip(p), "outfit": o}, indent=2, default=str), encoding="utf-8")
print("outputs ->", out)
