"""Shuffle a private reference and a WebGL capture into unlabeled A/B pairs."""

import secrets
import sys
import tempfile
from pathlib import Path
from audit import open_fit

if len(sys.argv) != 3:
    raise SystemExit(
        "Usage: python3 scripts/photo/blind.py <reference directory> <capture directory>"
    )
root = Path(sys.argv[1])
output = Path(sys.argv[2])
for i, name in enumerate(
    ("silo_stairs_apple_tv_above.jpg", "silo_apple_tv_sci_fi_show_up_stairs.jpg")
):
    dest = Path(tempfile.mkdtemp())
    files = [root / name, output / f"{i+3}.png"]
    real = secrets.randbelow(2)
    for j, letter in enumerate("AB"):
        open_fit(files[j ^ real], 1248).save(
            dest / f"{letter}.jpg", quality=93, subsampling=0, optimize=True
        )
    print(str(dest), "AB"[real])
