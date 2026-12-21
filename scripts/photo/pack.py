"""Recombine the low-frequency relight with the existing fine contact detail."""

import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

root = Path(__file__).resolve().parents[2] / "src/ultra"
old = 4 * (np.asarray(Image.open(root / "scene/full2048.webp"), np.float32) / 255) ** 2
relight = np.load(sys.argv[1])
assert relight.shape == (1024, 1024, 3)
light = np.stack(
    [
        np.asarray(Image.fromarray(c).resize((2048, 2048), Image.Resampling.BILINEAR))
        for c in relight.transpose(2, 0, 1)
    ],
    axis=-1,
)


# Keep the crisp contact detail from the original 2K map. Avoid unbounded ratios
# in low light and when sampling discontinuities between adjacent charts.
def low(x):
    return gaussian_filter(x, (2.2, 2.2, 0))


a, b = low(old), low(light)
ratio = np.clip((b + 0.035) / (a + 0.035), 0.18, 1.77)
mix = old * (0.27 + 0.73 * ratio)
print(
    "median irradiance before, after",
    np.median(old, axis=(0, 1)),
    np.median(mix, axis=(0, 1)),
)
Image.fromarray((255 * np.sqrt(np.clip(mix * 0.25, 0, 1))).astype("uint8")).save(
    root / "photo/practicals.webp", quality=98, method=5
)
