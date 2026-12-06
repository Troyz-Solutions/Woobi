"""python -m woobi_ai.api [--port 8765]  — serve on 127.0.0.1 only."""
import argparse

import uvicorn


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--port", type=int, default=8765)
    ap.add_argument("--host", default="127.0.0.1", help="keep 127.0.0.1 so photos stay on this machine")
    args = ap.parse_args()
    uvicorn.run("woobi_ai.api.app:app", host=args.host, port=args.port, workers=1, log_level="info")


if __name__ == "__main__":
    main()
