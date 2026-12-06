"""1. Python environment, 5/6. OpenCV, core packages."""
import sys

import numpy as np


def test_python_version():
    assert sys.version_info[:2] in {(3, 10), (3, 11), (3, 12)}, "MediaPipe/torch wheels target 3.10-3.12; 3.11 recommended"


def test_core_packages_import():
    import cv2, fastapi, mediapipe, PIL, psutil  # noqa: F401,E401


def test_opencv_image_processing():
    import cv2
    img = np.zeros((128, 128, 3), np.uint8)
    cv2.rectangle(img, (32, 32), (96, 96), (255, 0, 0), -1)
    blurred = cv2.GaussianBlur(img, (5, 5), 0)
    gray = cv2.cvtColor(blurred, cv2.COLOR_RGB2GRAY)
    edges = cv2.Canny(gray, 10, 50)
    assert edges.sum() > 0 and gray.shape == (128, 128)
    ok, buf = cv2.imencode(".png", img)
    assert ok and cv2.imdecode(buf, cv2.IMREAD_COLOR).shape == img.shape


def test_image_loader_rejects_garbage():
    import pytest
    from woobi_ai.shared.errors import InvalidImageError
    from woobi_ai.shared.image_io import load_rgb
    with pytest.raises(InvalidImageError):
        load_rgb(b"not an image")


def test_image_loader_downscales():
    from woobi_ai.shared.image_io import load_rgb
    big = np.zeros((3000, 2000, 3), np.uint8)
    out = load_rgb(big, max_side=1024)
    assert max(out.shape[:2]) == 1024
