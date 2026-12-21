"""Build the full-size tread castings and modular bridge access covers.
Run blender -b -t 2 --python-exit-code 1 -P scripts/cinematic/joinery.py
"""

from pathlib import Path
from math import asin
import random

# Share the original Blender moulding and binary export library, without
# running the Photo driver or overwriting its independent asset.
src = Path("scripts/photo/bays.py").read_text()
exec(src.split("for variant in range(3):")[0])
exec("def turned(" + src.split("def turned(")[1].split("def risers(")[0])
rng = random.Random(48291)
a0 = asin(3.16 / 9.41)
da = (2 * pi / 3 - 2 * a0) / 28


def mesh(name, m, rows):
    n = len(rows[0])
    faces = []
    for j in range(len(rows) - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            faces.append((a, b, b + n, a + n))
    faces.extend(
        [tuple(reversed(range(n))), tuple(range((len(rows) - 1) * n, len(rows) * n))]
    )
    me = bpy.data.meshes.new(name)
    me.from_pydata(sum(rows, []), [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob["material_id"] = m
    return ob


def tread(i):
    # Profile in the local tangent plane, extruded in radius. A narrow
    # shadow undercut separates the eased, trafficked edge from the riser.
    angle = a0 + i * da
    z0 = (i + 1) * H / 28
    rows = []
    wear = rng.uniform(0.001, 0.0048)
    for k in range(23):
        r = 4.21 + k * 3.552 / 22
        w = sum(max(0, 1 - ((r - lane) / 0.66) ** 2) ** 2 for lane in (5.38, 6.89))
        h = 0.017 - wear * w + rng.uniform(-0.00032, 0.00032)
        s = 0.004 * w
        profile = [
            (-0.009, -0.167),
            (-0.009, -0.064),
            (-0.005, -0.058),
            (-0.005, -0.049),
            (-0.026 + s, -0.046),
            (-0.034 + s, -0.042),
            (-0.037 + s, -0.034),
            (-0.037 + s, h - 0.015),
            (-0.034 + s, h - 0.006),
            (-0.028 + s, h - 0.002),
            (-0.021 + s, h),
            (0.039, h),
            (0.096, 0.016),
            (da * r + 0.001, 0.016),
            (da * r + 0.001, -0.024),
            (0.012, -0.024),
            (0.012, -0.167),
        ]
        rows.append(
            [
                (r * cos(angle + u / r), r * sin(angle + u / r), z0 + z)
                for u, z in reversed(profile)
            ]
        )
    return mesh("Bullnose terrazzo", 4, rows)


export([tread(i) for i in range(28)])
# Isolate the deep cable recesses with a returned skin and set-in covers.
for variant in range(2):
    parts = []

    def add(*args):
        parts.append(box(*args))

    add("Backer", 3, 12.73, 0, -0.59, 9.46, 3.08, 0.253, 0.055)
    for i in range(5):
        x = 8.962 + 1.884 * i
        add("Access panel", 3, x, 0, -0.712, 1.875, 2.69, 0.063, 0.021)
        if i == 1 + variant * 2:
            add("Edge flange", 10, x, 0, -0.749, 0.84, 1.19, 0.028, 0.013)
            add("Inspection hatch", 7, x, 0, -0.764, 0.79, 1.13, 0.025, 0.01)
            for j in range(11):
                add(
                    "Louvre",
                    10,
                    x + 0.294 - j * 0.058,
                    0,
                    -0.783,
                    0.043,
                    0.944,
                    0.026,
                    0.008,
                )
        for side in [-1, 1]:
            for t in (-0.77, 0.77):
                add(
                    "Captive bolt",
                    10,
                    x + t,
                    side * 1.24,
                    -0.748,
                    0.049,
                    0.049,
                    0.021,
                    0.009,
                )
    for side in [-1, 1]:
        add("Cast return", 3, 12.73, side * 1.511, -0.546, 9.48, 0.359, 0.35, 0.079)
        add("Drip lip", 0, 12.73, side * 1.655, -0.603, 9.48, 0.128, 0.112, 0.044)
    # Rolled steel strip around elongated maintenance coffers. This is a
    # hollow return, open below the inspection covers and service grilles.
    for slot in [-1, 1]:
        x = 12.73 + slot * 2.29
        pad = 0.07 * variant
        ring = extrude(
            "Pressed return",
            3,
            [
                (height, 0, 0, width + pad, depth, rad)
                for height, width, depth, rad in [
                    (-0.704, 4.48, 2.62, 0.55),
                    (-0.845, 4.48, 2.62, 0.55),
                    (-0.879, 4.44, 2.58, 0.53),
                    (-0.879, 4.29, 2.43, 0.49),
                    (-0.85, 4.21, 2.35, 0.46),
                    (-0.736, 3.96, 2.10, 0.41),
                ]
            ],
        )
        ring.rotation_euler = (0, -pi / 2, pi / 2)
        ring.location.x = x
        parts.append(ring)
    export(parts)

# Three styles of pier light, with rolled caps, insulation, tie rods and
# horizontal guards. The backing plate returns into the cast window pier.
for style in range(3):
    parts = []

    def add(*args):
        parts.append(box(*args))

    h = [1.28, 0.93, 1.1][style]
    z = [2.46, 2.14, 2.87][style]
    # mounted on the flanking chase of the gallery return
    y = 0.873
    add("Bracket", 10, 16.983, y, z, 0.292, 0.283, h + 0.11, 0.035)

    def hood(name, m, x, d, w, r, b):
        parts.append(
            extrude(
                name,
                m,
                [
                    (x + d, y, z, w, h + b, r),
                    (x + 0.023, y, z, w, h + b, r),
                    (x, y, z, w - 0.027, h + b - 0.041, r - 0.017),
                ],
                True,
            )
        )

    hood("Cast enclosure", 7, 16.786, 0.108, 0.347, 0.145, 0.176)
    hood("Raised milled bead", 6, 16.759, 0.035, 0.304, 0.121, 0.125)
    hood("Compression gasket", 7, 16.735, 0.035, 0.277, 0.112, 0.094)
    hood("Opaline", 14, 16.668, 0.101, 0.229, 0.105, 0)
    for side in [-1, 1]:
        add("Upright", 10, 16.695, y + side * 0.119, z, 0.043, 0.024, h - 0.096, 0.011)
        add("Retainer", 7, 16.664, y, z + side * h * 0.331, 0.026, 0.283, 0.022, 0.007)
        for end in [-1, 1]:
            add(
                "Screw",
                6,
                16.647,
                y + side * 0.117,
                z + end * h * 0.331,
                0.018,
                0.018,
                0.017,
                0.006,
            )
    if style != 1:
        add(
            "Conduit",
            7,
            16.865,
            y,
            (z + h / 2 + H) / 2,
            0.054,
            0.046,
            H - z - h / 2,
            0.012,
        )
        add("Junction", 10, 16.847, y, z + h / 2 + 0.137, 0.11, 0.11, 0.13, 0.016)
    export(parts)

# Western load-bearing return. Separate compression rings, rolled splines
# and glazed units allow the near side to be inspected from the gallery.
for fine in [True, False]:
    R = 14.89
    L = 0.12
    parts = []

    def turn(name, m, section_points):
        parts.append(
            turned(name, m, 0, R, [(r, z + L) for r, z in section_points], 96 if fine else 28)
        )

    turn(
        "Spun cast iron",
        0,
        [
            (0.474, 0.281),
            (0.463, 0.34),
            (0.451, 0.53),
            (0.45, H - 0.51),
            (0.485, H - 0.29),
        ],
    )
    turn("Backing sleeve", 7, [(0.492, -0.294), (0.492, 0.294)])
    for sign in [-1, 1]:
        turn(
            "Bronze shoe",
            10,
            [
                (r, sign * h)
                for r, h in [
                    (0.507, 0.234),
                    (0.558, 0.249),
                    (0.558, 0.273),
                    (0.551, 0.279),
                    (0.513, 0.289),
                    (0.498, 0.31),
                    (0.481, 0.346),
                    (0.457, 0.373),
                ]
            ],
        )
        turn(
            "Black seal",
            7,
            [
                (0.552, sign * 0.229),
                (0.562, sign * 0.231),
                (0.565, sign * 0.25),
                (0.548, sign * 0.26),
            ],
        )
        if fine:
            turn(
                "Pull band",
                6,
                [
                    (0.468, sign * 0.356),
                    (0.485, sign * 0.36),
                    (0.485, sign * 0.372),
                    (0.466, sign * 0.38),
                ],
            )
    n = 10
    for j in range(n):
        a = 2 * pi * j / n
        # Each pane has a solid rolled border, a slightly proud centre and
        # a small setback at the shoulder. Vary glass depth by up to 2 mm.
        rows = []
        steps = 9 if fine else 3
        offset = rng.uniform(-0.002, 0.002)
        for i in range(steps + 1):
            phi = a + 0.019 + (2 * pi / n - 0.038) * i / steps
            r = 0.557 + offset - 0.008 * (2 * i / steps - 1) ** 6
            section_points = [
                (0.503, -0.244),
                (r - 0.021, -0.243),
                (r - 0.004, -0.229),
                (r, -0.211),
                (r, 0.211),
                (r - 0.004, 0.229),
                (r - 0.021, 0.243),
                (0.503, 0.244),
            ]
            rows.append([(R + x * cos(phi), x * sin(phi), z + L) for x, z in section_points])
        meshpart = mesh("Cushioned glass", 16, rows)
        parts.append(meshpart)

        def radial(name, m, r, w, height, z, b):
            ob = box(name, m, r, 0, z + L, 0.051, w, height, b)
            ob.rotation_euler.z = a
            ob.location.x = R
            parts.append(ob)

        radial("Glazing spline", 7, 0.546, 0.031, 0.502, 0, 0.007 if fine else 0)
        if fine:
            for sign in [-1, 1]:
                radial("Keeper", 10, 0.556, 0.057, 0.068, sign * 0.223, 0.008)
                radial("Captive nut", 6, 0.566, 0.019, 0.019, sign * 0.221, 0.005)
    parts.append(
        box(
            "Transfer arm", 1, 16.42, 0, -0.313, 2.59, 0.53, 0.368, 0.058 if fine else 0
        )
    )
    export(parts)

Path("src/ultra/cinematic/joinery.bin").write_bytes(
    gzip.compress(b"".join(chunks), 9, mtime=0)
)
