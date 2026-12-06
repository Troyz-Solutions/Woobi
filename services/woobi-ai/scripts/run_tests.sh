#!/usr/bin/env bash
# Linux/macOS: run the suite with the service venv.
set -euo pipefail
cd "$(dirname "$0")/.."
exec .venv/bin/python -m pytest -q "$@"
