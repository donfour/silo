"""Compare medians of representative patches in 2:1 private review plates.

The crops are regions of a view, not picked samples from corresponding
surfaces. Only compare like material/lighting after checking registration.
"""
import sys
from pathlib import Path

import numpy as np
from audit import open_fit

# Coordinates in a 580 x 290 measurement grid, independent of output size.
VIEWS = [
    ("silo_stairs_apple_tv_above.jpg", 3, {
        "treads": (470, 45, 524, 88),
        "span": (238, 210, 351, 252),
        "arcade": (221, 54, 368, 160),
        "return": (471, 127, 539, 155),
    }),
    ("silo_apple_tv_sci_fi_show_up_stairs.jpg", 4, {
        "drum": (275, 147, 342, 253),
        "perimeter": (384, 139, 428, 235),
        "distance": (262, 17, 345, 92),
        "soffit": (148, 133, 212, 164),
    }),
]


def sample(image, box):
    data = np.asarray(image.crop(tuple(2 * i for i in box)), dtype=float)
    rgb = np.median(data, axis=(0, 1))
    high = np.percentile(data @ [0.2126, 0.7152, 0.0722], 95)
    return "%d,%d,%d (%d)" % (*rgb, high)


def report(refs, runs):
    for name, index, patches in VIEWS:
        files = [refs / name] + [run / f"{index}.png" for run in runs]
        images = [open_fit(path, 1160) for path in files]
        for key, box in patches.items():
            print(key, *(sample(image, box) for image in images), sep=" | ")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        raise SystemExit("patches.py REFS RUN [RUN ...]   # median sRGB (p95 luma)")
    report(Path(sys.argv[1]), list(map(Path, sys.argv[2:])))
