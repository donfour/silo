"""Combine the high-sample Cycles irradiance with contact and cavity detail.
Input is denoised 320-square diffuse irradiance in linear RGB.
"""

from pathlib import Path
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

root = Path(__file__).resolve().parents[2] / "src/ultra"


def read(name):
    return 4 * (np.array(Image.open(root / name), dtype=np.float32) / 255) ** 2


def low(src, k):
    return gaussian_filter(src, (k, k, 0))


old = read("scene/full2048.webp")
mid = read("photo/practicals.webp")
src = np.load(sys.argv[1])
light = np.stack(
    [
        np.array(Image.fromarray(p).resize((2048, 2048), Image.Resampling.BICUBIC))
        for p in src.transpose(2, 0, 1)
    ],
    axis=-1,
)
# Normalized convolution avoids black halo leakage from zero-padded charts.
mask = (old.mean(2, keepdims=True) > 0.003).astype("f")
avg = low(mask, 5.0)
ratio = (low(light * mask, 5.0) + 0.012 * avg) / (
    low(mid * mask, 5.0) + 0.012 * avg + 0.0001
)
edge = np.clip((avg - 0.37) * 1.7, 0, 1)
detail = np.clip((old + 0.02) / (low(old, 1.6) + 0.02), 0.46, 1.78)
new = mid * (1 + edge * (np.clip(ratio, 0.23, 1.92) - 1)) * (1 + 0.18 * (detail - 1))
Image.fromarray(np.rint(255 * np.sqrt(np.clip(new * 0.25, 0, 1))).astype("uint8")).save(
    root / "cinematic/light.webp", quality=100, method=6
)
print("linear median", np.median(mid), np.median(new))
