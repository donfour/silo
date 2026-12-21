"""Build secondary exterior galleries in Blender. Run from the project root.
The export uses the existing compressed module's 20-byte vertex layout.
"""

from math import pi, cos, sin
import bpy
import struct
from pathlib import Path
import os
import gzip

bpy.ops.wm.read_factory_settings(use_empty=True)
H = 4.94
destination = Path("src/ultra/photo/returns.bin")
chunks = []


def profile(y, z, w, h, r):
    # Ordered perimeter in the plane of the wall, with formed corners.
    out = []
    for j, (dy, dz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        for k in range(5 if r else 1):
            a = (j + k * 0.25) * pi / 2
            out.append(
                (
                    y + dy * (w * 0.5 - r) + r * cos(a),
                    z + dz * (h * 0.5 - r) + r * sin(a),
                )
            )
    return out


def extrude(name, m, loops, caps=False):
    # Each loop is x, lateral center, elevation, width, height, corner radius.
    rings = [[(x, y, z) for y, z in profile(*p)] for x, *p in loops]
    n = len(rings[0])
    faces = []
    for j in range(len(rings) - 1):
        for k in range(n):
            a = j * n + k
            b = j * n + (k + 1) % n
            faces.append((a, b, b + n, a + n))
    if caps:
        faces.extend(
            [
                tuple(reversed(range(n))),
                tuple(range((len(rings) - 1) * n, len(rings) * n)),
            ]
        )
    me = bpy.data.meshes.new(name)
    me.from_pydata(sum(rings, []), [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob["material_id"] = m
    return ob


def box(name, m, x, y, z, d, w, h, b=0):
    ob = extrude(
        name, m, [(x - d / 2, y, z, w, h, 0), (x + d / 2, y, z, w, h, 0)], True
    )
    if b:
        bevel = ob.modifiers.new("Cast eased edges", "BEVEL")
        bevel.width = b
        bevel.segments = 2
        bevel.limit_method = "ANGLE"
    return ob


def ports(style):
    # A return lies outside the usable path, overlapping the edge of the slab.
    box("Cast service pier", 2, 17.4, 0, H / 2, 0.52, 2.32, H, 0.074)
    box("Slab shoe", 1, 17.42, 0, -0.217, 0.71, 2.38, 0.45, 0.037)
    box("Drip ledge", 1, 17.24, 0, 0.12, 0.55, 2.44, 0.21, 0.024)
    for side in [-1, 1]:
        box("Rolled rebate", 1, 17.11, side * 1.025, H / 2, 0.19, 0.137, H, 0.035)
        box("Chase", 7, 17.04, side * 1.12, H / 2, 0.13, 0.075, H)
        for z in (0.54, 2.16, 4.31):
            box("Clip", 10, 17.016, side * 1.12, z, 0.127, 0.139, 0.036)
    for j, z in enumerate([1.12, 2.415, 3.71]):
        w, h = (1.22, 0.763) if style != 1 else (0.736, 0.845)
        x = 17.025

        def ring(dx, d):
            return (x + dx, 0, z, w + 2 * d, h + 2 * d, 0.107 + d)

        extrude(
            "Cast surround",
            1,
            [
                ring(0.15, 0.137),
                ring(0.03, 0.137),
                ring(0.01, 0.112),
                ring(0.01, 0.045),
                ring(0.125, 0.022),
            ],
        )
        extrude(
            "Gasket",
            7,
            [
                ring(0.12, 0.061),
                ring(0, 0.061),
                ring(-0.012, 0.04),
                ring(-0.012, 0.012),
                ring(0.112, 0),
            ],
        )
        extrude(
            "Wired glass",
            [21, 24, 20, 23, 19][(j + style) % 5],
            [ring(0.078, 0.006), ring(0.116, 0.006)],
            True,
        )
        box("Sill", 3, 17.04, 0, z - h / 2 - 0.117, 0.28, w + 0.312, 0.091, 0.018)
        if (j + style) % 3 == 1:
            for k in range(6):
                box("Slat", 7, 17.058, 0, z + 0.29 - k * 0.085, 0.04, w, 0.029)
        if style == 2 or j == 0:
            box("Mullion", 7, 17.05, -0.16, z, 0.09, 0.036, h)
    if style == 1:
        for side in (-1, 1):
            box("Quiet cover", 0, 17.114, side * 0.77, 2.35, 0.08, 0.24, 4.3, 0.014)
    if style == 2:
        box("Inspection hood", 7, 16.92, 0, 4.34, 0.46, 1.7, 0.16, 0.024)
        box("Opal", 15, 16.88, 0, 4.233, 0.167, 1.27, 0.068, 0.025)


def export(objects=None):
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    verts = bytearray()
    ids = []
    table = {}
    for ob in (bpy.context.scene.objects if objects is None else objects):
        m = ob["material_id"]
        mesh = ob.evaluated_get(deps).to_mesh()
        mesh.calc_loop_triangles()
        for tri in mesh.loop_triangles:
            for i in tri.vertices:
                pt = ob.matrix_world @ mesh.vertices[i].co
                x, y, z = pt
                n = (ob.matrix_world.to_3x3() @ tri.normal).normalized()
                u, v = (
                    (y, z) if abs(n.x) > 0.5 else (x, z) if abs(n.y) > 0.5 else (y, x)
                )
                ao = int(230 - 62 * max(0, 1 - min(z, H - z) * 2))
                ao = max(54, min(255, ao))
                key = struct.pack(
                    "<4h3bx2h4B",
                    *[round(c * 1300) for c in pt],
                    m,
                    *[round(c * 127) for c in n],
                    round(u * 226),
                    round(v * 226),
                    44,
                    49,
                    51,
                    ao
                )
                if key not in table:
                    table[key] = len(table)
                    verts.extend(key)
                ids.append(table[key])
        ob.evaluated_get(deps).to_mesh_clear()
    chunks.append(
        struct.pack("<II", len(verts), len(ids))
        + verts
        + struct.pack("<%dI" % len(ids), *ids)
    )
    print("Baked bay", len(table), len(ids) // 3)


for variant in range(3):
    for ob in list(bpy.context.scene.objects):
        bpy.data.objects.remove(ob, do_unlink=True)
    ports(variant)
    export()

# The donor model has signs for 38–46. Extrude the remaining levels using
# the same spacing, font and enamel pigment on both faces of the core.
font = bpy.data.fonts.load(
    os.environ.get(
        "SIGN_FONT", "/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf"
    )
)


def letters(a, z, label, size, width):
    data = bpy.data.curves.new("Enamel", "FONT")
    data.body = label
    data.align_x = data.align_y = "CENTER"
    data.font = font
    data.size = size
    data.resolution_u = 3
    data.extrude = 0.0016
    o = bpy.data.objects.new("Cast letters", data)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = (pi / 2, 0, pi / 2 + a)
    o.scale.x = width
    o.location = (4.202 * cos(a) - 1.01 * sin(a), 4.202 * sin(a) + 1.01 * cos(a), z)
    o["material_id"] = 13
    return o


# Paired digits on opposite sides are reused across the tower.
export(
    [
        o
        for a in (0, pi)
        for o in [
            letters(a, 1.642, "L E V E L", 0.176, 0.95),
            letters(a, 2.98, "W E S T" if a else "E A S T", 0.188, 0.96),
        ]
    ]
)
for digit in range(10):
    export([letters(a, 2.17, str(digit), 1.51, 0.58) for a in (0, pi)])
# Coved precast soffit sections fitted under the cable racks. Expansion
# reveals coincide with every fourth tread and continue into the landing.
from math import asin

A = asin(3.16 / 9.41)
sweep = 2 * pi / 3 - 2 * A


def casing(start, stop, slope, n):
    section = [
        (4.07, -0.405),
        (7.995, -0.405),
        (8.012, -0.491),
        (7.987, -0.55),
        (7.928, -0.593),
        (7.81, -0.619),
        (7.694, -0.679),
        (7.62, -0.7),
        (7.58, -0.701),
        (7.562, -0.688),
        (7.51, -0.688),
        (7.494, -0.702),
        (4.57, -0.702),
        (4.53, -0.684),
        (4.29, -0.653),
        (4.07, -0.593),
    ]
    verts = []
    faces = []
    stride = len(section)
    for j in range(n + 1):
        a = start + (stop - start) * j / n
        z = (a - A) / sweep * H if slope else 0
        for i, (r, h) in enumerate(section):
            verts.append((r * cos(a), r * sin(a), z + h))
            if j:
                q = j * stride + i
                w = j * stride + (i + 1) % stride
                faces.append((q - stride, w - stride, w, q))
    faces.extend(
        [tuple(reversed(range(stride))), tuple(range(stride * n, stride * (n + 1)))]
    )
    me = bpy.data.meshes.new("Ring segment")
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new("Precast access cover", me)
    bpy.context.collection.objects.link(o)
    o["material_id"] = 3
    return o


pieces = [
    casing(A + sweep * j / 7 + 0.0008, A + sweep * (j + 1) / 7 - 0.0008, True, 12)
    for j in range(7)
]
pieces.extend(
    casing(-A + 2 * A * j / 3 + 0.0008, -A + 2 * A * (j + 1) / 3 - 0.0008, False, 14)
    for j in range(3)
)
export(pieces)


# Rounded milk-glass covers over the existing radial lamp housings.
def cover(a):
    o = extrude(
        "Press-glass cover",
        15,
        [
            (0.76, 0, 0, 0.264, 1.63, 0.123),
            (0.82, 0, 0, 0.278, 1.65, 0.125),
            (0.866, 0, 0, 0.222, 1.596, 0.105),
        ],
        True,
    )
    o.rotation_euler = (0, pi / 2, a)
    o.location = (18.53 * cos(a), 18.53 * sin(a), 0)
    return o


export([cover((j + 0.5) * pi / 18) for j in range(36)])


# A back-to-back pair of slimmer service stacks, with glazed inspection
# bands and transfer beams to the ring slab. Keep both bridge routes clear.
def turned(name, m, angle, offset, profile, count):
    verts = []
    faces = []
    for j in range(count):
        a = angle + 2 * pi * j / count
        for r, z in profile:
            verts.append(
                (offset * cos(angle) + r * cos(a), offset * sin(angle) + r * sin(a), z)
            )
    n = len(profile)
    for j in range(count):
        a = j * n
        b = (j + 1) % count * n
        for i in range(n - 1):
            faces.append((a + i, b + i, b + i + 1, a + i + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o["material_id"] = m
    return o


def risers(near):
    count = 40 if near else 12
    parts = []
    for a in [pi * 22.6 / 180, pi * 37.4 / 180]:
        offset = 14.39

        def turn(name, m, section):
            parts.append(turned(name, m, a, offset, section, count))

        turn(
            "Service stack",
            0,
            [(0.485, 0.27), (0.464, 0.48), (0.455, H - 0.42), (0.48, H - 0.27)],
        )
        turn(
            "Opal inspection band",
            16,
            [
                (0.47, -0.305),
                (0.557, -0.269),
                (0.571, -0.233),
                (0.571, 0.227),
                (0.55, 0.260),
                (0.47, 0.295),
            ],
        )
        for side in [-1, 1]:
            turn(
                "Seal ring",
                7,
                [
                    (r, side * h)
                    for r, h in [
                        (0.472, 0.265),
                        (0.579, 0.266),
                        (0.574, 0.32),
                        (0.536, 0.344),
                        (0.536, 0.385),
                        (0.46, 0.396),
                    ]
                ],
            )
            if near:
                turn(
                    "Draw band",
                    6,
                    [
                        (r, side * h)
                        for r, h in [
                            (0.537, 0.337),
                            (0.546, 0.346),
                            (0.546, 0.367),
                            (0.53, 0.372),
                        ]
                    ],
                )
        if near:
            for i in range(10):
                p = 2 * pi * i / 10
                o = box("Glazing spline", 7, 0, 0, 0, 0.047, 0.037, 0.544, 0.006)
                o.rotation_euler.z = p
                o.location = (
                    offset * cos(a) + 0.56 * cos(p),
                    offset * sin(a) + 0.56 * sin(p),
                    0,
                )
                parts.append(o)
            for sign in [-1, 1]:
                o = box(
                    "Utility riser",
                    7,
                    offset + 0.418,
                    0.21 * sign,
                    H / 2,
                    0.081,
                    0.073,
                    H - 0.74,
                    0.018,
                )
                o.rotation_euler.z = a
                parts.append(o)
        o = box(
            "Shoulder beam", 1, 16.17, 0, -0.245, 3.1, 0.66, 0.473, 0.068 if near else 0
        )
        o.rotation_euler.z = a
        parts.append(o)
    return parts


export(risers(True))
export(risers(False))

# The crown is an enclosed annular plenum with a rooflight, seen through
# approximately 220 m of air from the lower vertical camera.
cap = [
    turned(
        "Cone",
        0,
        0,
        0,
        [
            (0, 1.85),
            (9.6, 1.85),
            (9.88, 2.01),
            (10.11, 2.5),
            (10.24, 2.53),
            (10.24, 2.82),
            (14.61, 2.82),
            (14.61, 2.37),
            (15.43, 1.914),
            (20.73, 1.914),
            (22.2, 1.357),
            (22.2, -3.0),
        ],
        144,
    )
]
cap.append(turned("Roof light", 14, 0, 0, [(10.245, 2.636), (14.603, 2.636)], 144))
for j in range(36):
    o = box("Light fin", 7, 12.43, 0, 2.516, 4.49, 0.122, 0.42, 0.018)
    o.rotation_euler.z = 2 * pi * j / 36
    cap.append(o)
export(cap)
export(
    [
        turned(
            "Catch basin",
            1,
            0,
            0,
            [(0, -1.5), (16, -1.5), (22.19, -0.68), (22.19, 0.2)],
            144,
        )
    ]
)

destination.write_bytes(gzip.compress(b"".join(chunks), compresslevel=9, mtime=0))
