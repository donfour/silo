"""Create private still comparisons and diagnostic maps. Never adds reference pixels to public/."""

from pathlib import Path
import sys
import json
from PIL import Image, ImageOps, ImageDraw, ImageFont
import numpy as np
from scipy.ndimage import gaussian_filter


def open_fit(path, width=768):
    return ImageOps.fit(
        Image.open(path).convert("RGB"),
        (width, width // 2),
        method=Image.Resampling.LANCZOS,
    )


def luma(img):
    return np.asarray(img, dtype=np.float32) @ np.array(
        [0.2126, 0.7152, 0.0722], np.float32
    )


def compare(left, right):
    a, b = map(luma, (left, right))
    mean = lambda z: gaussian_filter(z, sigma=1.5, truncate=3.33)
    m, n = mean(a), mean(b)
    variance = mean(a * a + b * b) - m * m - n * n
    covariance = mean(a * b) - m * n
    c, d = 2.55**2, 7.65**2
    similarity = ((2 * m * n + c) * (2 * covariance + d)) / (
        (m * m + n * n + c) * (variance + d)
    )
    delta = np.abs(a - b)
    scores = dict(
        ssim=round(float(similarity[5:-5, 5:-5].mean()), 3),
        mae=round(float(delta.mean()), 2),
        mean=round(float(b.mean()), 2),
        p05=round(float(np.percentile(b, 5)), 2),
        p95=round(float(np.percentile(b, 95)), 2),
    )
    ramp = np.array(
        [[8, 14, 22], [35, 58, 90], [161, 73, 58], [242, 151, 60], [255, 249, 211]]
    )
    rgb = np.stack(
        [np.interp(delta, [0, 12, 32, 66, 128], ch) for ch in ramp.T], axis=-1
    )
    return scores, Image.fromarray(rgb.astype("uint8"))


def sheet(rows, destination, width=768):
    pad = 18
    h = width // 2 + 54
    canvas = Image.new(
        "RGB", (pad + len(rows[0]) * (width + pad), h * len(rows) + pad), (14, 20, 22)
    )
    draw = ImageDraw.Draw(canvas)
    title = ImageFont.truetype("DejaVuSans.ttf", 21)
    for row, items in enumerate(rows):
        for column, (label, img) in enumerate(items):
            x = pad + column * (width + pad)
            y = row * h
            draw.text((x, y + 16), label, font=title, fill=(231, 220, 196))
            canvas.paste(
                img.resize((width, width // 2), Image.Resampling.LANCZOS), (x, y + 54)
            )
    canvas.save(destination, quality=95, subsampling=0)


def audit(path, refs, baseline=False):
    metrics = {}
    rows = []
    sources = [
        "silo_stairs_apple_tv_above.jpg",
        "silo_apple_tv_sci_fi_show_up_stairs.jpg",
    ]
    for i, name in enumerate(("Crossing", "Shaft")):
        a = open_fit(refs / sources[i])
        b = open_fit(path / f"{i+(1 if baseline else 3)}.png")
        scores, heat = compare(a, b)
        rows.append(
            [
                (name + "  /  Apple TV production still", a),
                ("Deepwell  /  WebGL2", b),
                ("Absolute luminance error  /  MAE " + str(scores["mae"]), heat),
            ]
        )
        metrics[name] = scores
    sheet(rows, path / "reference.jpg")
    (path / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print(path.name, metrics)


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit(
            "Usage: python3 scripts/photo/audit.py <reference directory> <capture directory> ..."
        )
    for path in map(Path, sys.argv[2:]):
        audit(path, Path(sys.argv[1]), path.name == "00")
