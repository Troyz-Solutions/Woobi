"""Hardware + software audit. Writes reports/HARDWARE_AUDIT_<host>.md and .json.

Cross-platform; on Windows it also queries CIM for exact CPU / GPU / RAM / OS details.
Read-only: it installs and changes nothing.

    python scripts/audit_hardware.py
"""
from __future__ import annotations

import json
import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))


def run(cmd: list[str], timeout: int = 30) -> str | None:
    exe = shutil.which(cmd[0])
    if not exe:
        return None
    try:
        r = subprocess.run([exe, *cmd[1:]], capture_output=True, text=True, timeout=timeout)
        return (r.stdout or r.stderr).strip()
    except Exception as exc:  # pragma: no cover
        return f"error: {exc}"


def windows_cim() -> dict:
    if platform.system() != "Windows":
        return {}
    ps = ("$o=@{};"
          "$o.os=Get-CimInstance Win32_OperatingSystem|Select Caption,Version,BuildNumber,OSArchitecture;"
          "$o.cpu=Get-CimInstance Win32_Processor|Select Name,NumberOfCores,NumberOfLogicalProcessors,MaxClockSpeed;"
          "$o.gpus=Get-CimInstance Win32_VideoController|Select Name,DriverVersion,AdapterRAM;"
          "$o.ram=Get-CimInstance Win32_PhysicalMemory|Select Capacity,Speed,SMBIOSMemoryType;"
          "$o.disks=Get-PSDrive -PSProvider FileSystem|Select Name,@{n='UsedGB';e={[math]::Round($_.Used/1GB,1)}},@{n='FreeGB';e={[math]::Round($_.Free/1GB,1)}};"
          "$o|ConvertTo-Json -Depth 4")
    out = run(["powershell", "-NoProfile", "-Command", ps], timeout=60)
    try:
        return json.loads(out) if out else {}
    except json.JSONDecodeError:
        return {"raw": out}


def main() -> int:
    from woobi_ai.shared.hardware import system_report

    rep = system_report()
    rep["tools"] = {
        "python_executable": sys.executable,
        "pip": run([sys.executable, "-m", "pip", "--version"]),
        "git": run(["git", "--version"]),
        "node": run(["node", "--version"]),
        "npm": run(["npm", "--version"]),
        "nvcc (CUDA toolkit)": run(["nvcc", "--version"]),
        "nvidia-smi": run(["nvidia-smi"]),
        "py launcher (Windows)": run(["py", "-0p"]),
    }
    rep["windows"] = windows_cim()
    pkgs = {}
    for name in ("torch", "torchvision", "transformers", "mediapipe", "cv2", "numpy", "onnxruntime", "fastapi"):
        try:
            mod = __import__(name)
            pkgs[name] = getattr(mod, "__version__", "installed")
        except Exception:
            pkgs[name] = None
    rep["python_packages"] = pkgs
    # Hardware rules from the project brief, evaluated against reality
    vram = (rep.get("torch") or {}).get("dedicated_vram_mb")
    rep["assessment"] = {
        "dedicated_vram_mb": vram,
        "note": "Only dedicated VRAM is counted. Windows 'shared GPU memory' is system RAM and is excluded.",
        "tier": ("no CUDA GPU: CPU-only (all baseline prototypes still work)" if not vram else
                 "<=4 GB: small models, fp16, batch 1, <=768 px" if vram <= 4200 else
                 "<=8 GB: mid-size models" if vram <= 8400 else ">8 GB"),
        "ram_ok": rep["memory"]["ram_total_mb"] >= 15000,
        "disk_ok": rep["memory"]["disk_free_gb"] >= 30,
    }
    out_dir = ROOT / "reports"
    out_dir.mkdir(exist_ok=True)
    tag = platform.system().lower()
    (out_dir / f"hardware_audit_{tag}.json").write_text(json.dumps(rep, indent=2, default=str), encoding="utf-8")
    md = [f"# Hardware & software audit ({platform.system()}) — {time.strftime('%Y-%m-%d %H:%M')}", "",
          "| Item | Value |", "|---|---|",
          f"| OS | {rep['os']} |", f"| CPU | {rep.get('processor')} ({rep['physical_cpus']}C/{rep['logical_cpus']}T) |",
          f"| RAM total / available | {rep['memory']['ram_total_mb']} MB / {rep['memory']['ram_available_mb']} MB |",
          f"| Disk free (WOOBI_AI_HOME drive) | {rep['memory']['disk_free_gb']} GB |",
          f"| NVIDIA driver / max CUDA | {json.dumps(rep['nvidia_smi'])} |",
          f"| PyTorch | {json.dumps(rep['torch'])} |",
          f"| Tier | {rep['assessment']['tier']} |", "",
          "## Tools", "", *[f"- **{k}**: `{(v or 'not found').splitlines()[0] if v else 'not found'}`" for k, v in rep["tools"].items()],
          "", "## Python packages", "", *[f"- {k}: {v or 'not installed'}" for k, v in pkgs.items()]]
    if rep["windows"]:
        md += ["", "## Windows CIM", "", "```json", json.dumps(rep["windows"], indent=2), "```"]
    (out_dir / f"hardware_audit_{tag}.md").write_text("\n".join(md), encoding="utf-8")
    print("\n".join(md[:12]))
    print(f"\nwrote {out_dir / f'hardware_audit_{tag}.md'}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
