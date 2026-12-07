"""Benchmark one FASHN VTON v1.5 try-on on a small GPU (4 GB) without modifying services/fashn-vton.

Run with the interpreter that has fashn_vton installed (the repo's .venv), from the repo root:

    .venv\\Scripts\\python.exe services\\woobi-ai\\scripts\\fashn_vton_bench.py --height 504 --width 336

Memory strategy (differs from upstream TryOnPipeline, which builds the model in fp32 on CPU, ~4 GB RAM,
then holds a second copy on the GPU while converting, and so does not fit 4 GB of VRAM):
  * TryOnModel is built on the meta device and its bf16 safetensors are loaded straight onto the GPU
    with assign=True, so weights exist once (~2 GB VRAM) and never as fp32;
  * "CPU offload": DWPose (ONNX) and the FASHN human parser run on the CPU, leaving VRAM to the
    diffusion transformer;
  * input_shape is reduced from the native 864x576 to --height x --width (multiples of 12, RoPE positions).
Stops (exit 2) on CUDA out-of-memory. Writes the output image, a comparison strip and a JSON report.
"""
from __future__ import annotations

import argparse
import ctypes
import ctypes.wintypes as wt
import json
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image

from fashn_vton.pipeline import TryOnPipeline
from fashn_vton.dwpose import DWposeDetector
from fashn_vton.tryon_mmdit import TryOnModel
from safetensors.torch import load_file

REPO = Path(__file__).resolve().parents[3]
FASHN = REPO / "services" / "fashn-vton"
OUT_DIR = REPO / "services" / "woobi-ai" / "reports" / "tryon"


def peak_rss_mb() -> float:
    """Peak working set of this process (Windows), else ru_maxrss."""
    if os.name == "nt":
        class PMC(ctypes.Structure):
            _fields_ = [("cb", wt.DWORD), ("PageFaultCount", wt.DWORD), ("PeakWorkingSetSize", ctypes.c_size_t),
                        ("WorkingSetSize", ctypes.c_size_t), ("QuotaPeakPagedPoolUsage", ctypes.c_size_t),
                        ("QuotaPagedPoolUsage", ctypes.c_size_t), ("QuotaPeakNonPagedPoolUsage", ctypes.c_size_t),
                        ("QuotaNonPagedPoolUsage", ctypes.c_size_t), ("PagefileUsage", ctypes.c_size_t),
                        ("PeakPagefileUsage", ctypes.c_size_t)]
        k32 = ctypes.WinDLL("kernel32", use_last_error=True)
        k32.GetCurrentProcess.restype = wt.HANDLE
        k32.K32GetProcessMemoryInfo.argtypes = [wt.HANDLE, ctypes.POINTER(PMC), wt.DWORD]
        k32.K32GetProcessMemoryInfo.restype = wt.BOOL
        c = PMC()
        c.cb = ctypes.sizeof(PMC)
        if not k32.K32GetProcessMemoryInfo(k32.GetCurrentProcess(), ctypes.byref(c), c.cb):
            raise ctypes.WinError(ctypes.get_last_error())
        return round(c.PeakWorkingSetSize / 2**20, 1)
    import resource
    return round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024, 1)


class SmiPoller(threading.Thread):
    """Polls nvidia-smi memory.used (whole GPU, includes CUDA context) every 0.5 s."""

    def __init__(self):
        super().__init__(daemon=True)
        self.peak, self.baseline, self._halt = 0, None, threading.Event()

    def run(self):
        while not self._halt.is_set():
            try:
                used = int(subprocess.run(["nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"],
                                          capture_output=True, text=True, timeout=5).stdout.split()[0])
                self.baseline = used if self.baseline is None else self.baseline
                self.peak = max(self.peak, used)
            except Exception:
                pass
            self._halt.wait(0.5)

    def stop(self):
        self._halt.set()
        self.join(timeout=5)


class PrecomputedParser:
    """Stands in for FashnHumanParser with label maps made elsewhere (make_fashn_parse_maps.py).

    Each predict() call is matched to a manifest entry by comparing a 32x32 thumbnail of the input with
    thumbnails of the manifest's source images, then the stored map is resized (nearest) to the input.
    """

    def __init__(self, parse_dir: Path):
        import cv2

        self.cv2 = cv2
        manifest = json.loads((parse_dir / "manifest.json").read_text(encoding="utf-8"))
        self.entries = []
        for stem, e in manifest.items():
            src_path = Path(e["source"])
            src = np.asarray(Image.open(src_path if src_path.is_absolute() else REPO / src_path).convert("RGB"))
            labels = np.asarray(Image.open(parse_dir / e["labels"]))
            self.entries.append((stem, self._thumb(src), labels))

    def _thumb(self, rgb):
        return self.cv2.resize(rgb, (32, 32), interpolation=self.cv2.INTER_AREA).astype(np.float32)

    def predict(self, image):
        img = np.asarray(image)
        t = self._thumb(img)
        stem, _, labels = min(self.entries, key=lambda e: float(np.mean((e[1] - t) ** 2)))
        return self.cv2.resize(labels, (img.shape[1], img.shape[0]), interpolation=self.cv2.INTER_NEAREST)


class RecordingParser:
    """Wraps a parser and keeps every map it returns (in call order: person, then garment)."""

    def __init__(self, inner):
        self.inner, self.outputs = inner, []

    def predict(self, image):
        out = self.inner.predict(image)
        self.outputs.append(np.asarray(out).astype(np.uint8))
        return out


class LowVramPipeline(TryOnPipeline):
    def __init__(self, weights_dir: str, input_shape: tuple[int, int], parser: str = "fashn",
                 parse_dir: Path | None = None):
        self._shape = input_shape
        self._parser_kind, self._parse_dir = parser, parse_dir
        super().__init__(weights_dir=weights_dir, device="cuda")

    def _setup_tryon_model(self):
        with torch.device("meta"):
            model = TryOnModel(input_shape=self._shape)
        state = load_file(os.path.join(self.weights_dir, "model.safetensors"), device="cuda")
        state = {k: v.to(self.inference_dtype) for k, v in state.items()}
        model.load_state_dict(state, assign=True, strict=True)
        del state
        self.tryon_model = model.to("cuda").eval()

    def _sample(self, **kwargs):
        torch.cuda.synchronize()
        t = time.perf_counter()
        out = super()._sample(**kwargs)
        torch.cuda.synchronize()
        self.sampling_s = round(time.perf_counter() - t, 1)
        return out

    def _setup_pose_model(self):
        self.pose_model = DWposeDetector(checkpoints_dir=os.path.join(self.weights_dir, "dwpose"), device="cpu")

    def _setup_hp_model(self):
        if self._parser_kind == "precomputed":
            self.hp_model = RecordingParser(PrecomputedParser(self._parse_dir))
        elif self._parser_kind == "woobi-ai":  # commercial path: Woobi AI /api/ai/tryon/parse (Apache-2.0)
            from fashn_vton.remote_parser import WoobiAiHumanParser
            self.hp_model = RecordingParser(WoobiAiHumanParser())
        else:  # research only: NVIDIA SegFormer licence; needs `pip install fashn-vton[research]`
            from fashn_human_parser import FashnHumanParser
            self.hp_model = RecordingParser(FashnHumanParser(device="cpu"))


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--height", type=int, default=504)
    ap.add_argument("--width", type=int, default=336)
    ap.add_argument("--steps", type=int, default=30)
    ap.add_argument("--person", default=str(FASHN / "examples" / "data" / "model.webp"))
    ap.add_argument("--garment", default=str(FASHN / "examples" / "data" / "garment.webp"))
    ap.add_argument("--category", default="tops")
    ap.add_argument("--parser", choices=["woobi-ai", "fashn", "precomputed"], default="woobi-ai",
                    help="woobi-ai = MediaPipe stand-in via the Woobi AI API (Apache-2.0, needs run_api.ps1); "
                         "fashn = FASHN human parser (non-commercial, research extra); precomputed = maps from --parse-dir")
    ap.add_argument("--parse-dir", type=Path, help="folder from make_fashn_parse_maps.py (with --parser precomputed)")
    ap.add_argument("--masked", action="store_true",
                    help="segmentation_free=False: mask the person's clothing using the parse map")
    ap.add_argument("--name", default="", help="suffix for output file names")
    args = ap.parse_args()
    if args.height % 12 or args.width % 12:
        raise SystemExit("height and width must be multiples of 12 (patch size)")
    if not torch.cuda.is_available():
        raise SystemExit("CUDA not available")
    if args.parser == "precomputed" and not args.parse_dir:
        raise SystemExit("--parser precomputed needs --parse-dir")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    tag = f"{args.height}x{args.width}{('_' + args.name) if args.name else ''}"
    report = {"model": "fashn-ai/fashn-vton-1.5", "input_shape": [args.height, args.width], "steps": args.steps,
              "gpu": torch.cuda.get_device_name(0), "torch": torch.__version__,
              "vram_total_mb": round(torch.cuda.get_device_properties(0).total_memory / 2**20),
              "offload": "TryOnModel bf16 on GPU; DWPose + human parser on CPU",
              "parser": args.parser, "parse_dir": str(args.parse_dir) if args.parse_dir else None,
              "segmentation_free": not args.masked}
    smi = SmiPoller()
    smi.start()
    time.sleep(1.0)
    torch.cuda.reset_peak_memory_stats()
    try:
        t0 = time.perf_counter()
        pipe = LowVramPipeline(str(FASHN / "weights"), (args.height, args.width), args.parser, args.parse_dir)
        torch.cuda.synchronize()
        report["load_s"] = round(time.perf_counter() - t0, 1)
        report["vram_after_load_mb"] = round(torch.cuda.memory_allocated() / 2**20)
        person = Image.open(args.person).convert("RGB")
        garment = Image.open(args.garment).convert("RGB")
        t1 = time.perf_counter()
        result = pipe(person_image=person, garment_image=garment, category=args.category, num_timesteps=args.steps,
                      segmentation_free=not args.masked)
        torch.cuda.synchronize()
        report["tryon_s"] = round(time.perf_counter() - t1, 1)
        report["sampling_s_gpu"] = pipe.sampling_s
        report["preprocess_s_cpu"] = round(report["tryon_s"] - pipe.sampling_s, 1)
        report["status"] = "ok"
    except torch.cuda.OutOfMemoryError as exc:
        report["status"] = "cuda_oom"
        report["error"] = str(exc).splitlines()[0]
        result = None
    finally:
        smi.stop()
        report["torch_peak_vram_allocated_mb"] = round(torch.cuda.max_memory_allocated() / 2**20)
        report["torch_peak_vram_reserved_mb"] = round(torch.cuda.max_memory_reserved() / 2**20)
        report["nvidia_smi_peak_used_mb"] = smi.peak
        report["nvidia_smi_baseline_mb"] = smi.baseline
        report["peak_ram_working_set_mb"] = peak_rss_mb()

    if result is not None:
        out = result.images[0]
        out_path = OUT_DIR / f"fashn_vton_{tag}.png"
        out.save(out_path)
        h = out.height
        strip = Image.new("RGB", (0, h), "white")
        tiles = [im.copy() for im in (person, garment, out)]
        for t in tiles:
            t.thumbnail((10_000, h))
        strip = Image.new("RGB", (sum(t.width for t in tiles) + 20, h), "white")
        x = 0
        for t in tiles:
            strip.paste(t, (x, (h - t.height) // 2))
            x += t.width + 10
        strip.save(OUT_DIR / f"fashn_vton_{tag}_comparison.png")
        report["output"] = str(out_path.relative_to(REPO)).replace("\\", "/")
        report["output_size"] = list(out.size)
        maps_dir = OUT_DIR / "parse_used"
        maps_dir.mkdir(exist_ok=True)
        for role, m in zip(("person", "garment"), pipe.hp_model.outputs):
            Image.fromarray(m).save(maps_dir / f"{args.parser}_{role}.labels.png")
    (OUT_DIR / f"fashn_vton_{tag}.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return 0 if report["status"] == "ok" else 2


if __name__ == "__main__":
    sys.exit(main())
