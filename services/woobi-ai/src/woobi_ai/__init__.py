"""Woobi AI — local, zero-cloud-cost AI toolkit for the Woobi virtual wardrobe."""
import os as _os

# Quieten MediaPipe / LiteRT C++ logging (set before mediapipe is imported).
_os.environ.setdefault("GLOG_minloglevel", "2")
_os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")

__version__ = "0.1.0"
