"""Shared fixtures + a JSON results recorder (reports/test_results_<platform>.json)."""
from __future__ import annotations

import json
import platform
import sys
import time
from pathlib import Path

import pytest

from woobi_ai.shared.config import settings

ROOT = Path(__file__).resolve().parents[1]
REPO = ROOT.parents[1]
_results: list[dict] = []


@pytest.fixture(scope="session")
def examples() -> Path:
    d = settings.examples_dir
    if not (d / "synthetic_tshirt_red_solid.png").exists():
        import subprocess
        subprocess.run([sys.executable, str(ROOT / "scripts" / "make_examples.py")], check=True)
    return d


@pytest.fixture(scope="session")
def person_photo(examples) -> Path:
    p = examples / "person_pose.jpg"
    if not p.exists():
        pytest.skip("person_pose.jpg missing: run scripts/download_models.py")
    return p


@pytest.fixture(scope="session")
def models_present():
    from woobi_ai.shared.models import MEDIAPIPE_MODELS
    missing = [k for k, m in MEDIAPIPE_MODELS.items() if not m.path.is_file()]
    if missing:
        pytest.skip(f"models missing {missing}: run scripts/download_models.py")


def pytest_runtest_logreport(report):
    if report.when == "call" or (report.when == "setup" and report.outcome != "passed"):
        entry = {"test": report.nodeid, "outcome": report.outcome, "duration_s": round(report.duration, 3)}
        if report.outcome == "skipped" and isinstance(report.longrepr, tuple):
            entry["reason"] = report.longrepr[2]
        elif report.outcome == "failed":
            entry["reason"] = str(report.longrepr)[-600:]
        _results.append(entry)


def pytest_sessionfinish(session, exitstatus):
    from woobi_ai.shared.hardware import system_report
    out = ROOT / "reports" / f"test_results_{platform.system().lower()}.json"
    out.parent.mkdir(exist_ok=True)
    summary = {s: sum(r["outcome"] == s for r in _results) for s in ("passed", "failed", "skipped")}
    out.write_text(json.dumps({"generated": time.strftime("%Y-%m-%d %H:%M:%S"), "summary": summary,
                               "system": system_report(), "results": _results}, indent=2, default=str), encoding="utf-8")
