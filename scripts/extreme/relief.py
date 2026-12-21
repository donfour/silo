"""Build a stack of four CC0 displacement scans registered to Ultra's colour maps."""
import hashlib
from io import BytesIO
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

scans = {
    "concrete_wall_009": "b40f5d5fa5b7d0b979b13af8d09d32d0d84732ff20259ef4cbcbaefbac28982a",
    "concrete_wall_007": "1164303214dbfa6f1be811cae0228b11c0f37ef4842dbc690eca14f943231574",
    "dirty_concrete": "cb3cd749444323410601a19639a6b616f628f1576cfdd4aa48ac3abc6a019313",
    "metal_plate_02": "69eb0bad38437a7419daf235b3f7e480d6aa81015b1c3b88c3b0094a34a8ad59",
}
layers = []
for name, expected in scans.items():
    url = f"https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_disp_1k.jpg"
    print(url)
    data = subprocess.check_output(["curl", "-fsSL", "--retry", "2", url])
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError(f"Source scan changed at {url}")
    img = Image.open(BytesIO(data)).convert("F").transpose(Image.Transpose.FLIP_TOP_BOTTOM)
    a = np.asarray(img)
    # Remove low frequency drift and retain the fine pits, using tileable boundaries.
    a = a - gaussian_filter(a, 18, mode="wrap") * .9
    lo, mid, hi = np.percentile(a, [.5, 50, 99.5])
    layers.append(np.clip(128 + (a - mid) * 192 / max(.0001, hi - lo), 0, 255).astype("uint8"))

path = Path(__file__).resolve().parents[2] / "src/ultra/extreme/relief.webp"
Image.fromarray(np.vstack(layers)).save(path, quality=88)
