import bpy as b, math, numpy as np, os, time
from math import sin, cos, pi, asin
from mathutils import Vector

t0 = time.time()
scale = int(os.environ.get("SIZE", "512"))
spp = int(os.environ.get("SPP", "8"))
H = 4.94
I = 4.1
O = 8.03
G = 17.45
F = 1.38
step = 2 * pi / 3
A = asin(3.16 / (O + F))
B = step - A
sweep = B - A
s = b.context.scene
for o in list(s.objects):
    if o.type == "MESH" and (o.location.z > 10.1 or o.location.z < -5.1):
        o.hide_render = True
    if o.type == "LIGHT" and (o.location.z > 17 or o.location.z < -7):
        o.hide_render = True
    o.select_set(False)
# Replace the fill rig with smaller pools from the actual luminaires.
# The donor .blend remains unchanged on disk.
import random

rng = random.Random(48291)
for L in sorted(b.data.lights, key=lambda l: l.name):
    name = L.name.split(".")[0]
    correction = {
        "Grazing spill": 0.18,
        "High separator": 0.25,
        "Cold shaft light": 0.32,
        "Shaft ambient": 0.27,
        "Landing reflection": 0.28,
        "Stair practical kicker": 0.21,
        "Side bounce": 0.31,
        "East bounce": 0.42,
        "Step marker": 0.78,
        "Cage spill": 1.21,
        "Beacon": 1.32,
        "Column glow": 0.71,
    }
    L.energy *= correction.get(name, 0.73) * rng.uniform(0.90, 1.07)
    if name in ("Beacon", "Cage spill", "Step marker"):
        L.color = (1.0, rng.uniform(0.76, 0.84), rng.uniform(0.48, 0.63))
# Explicit UV parameterizations in metres for diffuse receivers. Mesh is ray invisible.
pts = []
faces = []
uv = []


def pol(a, r, z):
    return r * cos(a), r * sin(a), z


def surface(fn, x, y, w, h, cuts=1, invert=False):
    for i in range(cuts):
        f = []
        st = []
        for a, j in (
            [(0, 0), (1, 0), (1, 1), (0, 1)]
            if not invert
            else [(0, 0), (0, 1), (1, 1), (1, 0)]
        ):
            u = (i + a) / cuts
            f.append(len(pts))
            pts.append(fn(u, j))
            uv.append(((x + u * w) / 1024, (y + j * h) / 1024))
        faces.append(f)


surface(
    lambda u, v: pol(pi * u - 0.90, I + 0.028, 0.006 + 4.928 * v), 0, 0, 1024, 340, 224
)
surface(lambda u, v: (4.05 + 13.46 * u, (v - 0.5) * 5.04, 0.012), 0, 340, 1024, 330)
for j in range(28):
    x = 256 * (j // 14)
    y = 670 + j % 14 * 25
    a = A + sweep * j / 28
    h = H * j / 28
    surface(
        lambda u, v: pol(
            a + sweep * (0.01 + 0.98 * v) / 28, 4.12 + 3.7 * u, h + H / 28 + 0.012
        ),
        x,
        y,
        256,
        15,
        1,
    )
    surface(
        lambda u, v: pol(a - 0.0013, 4.12 + 3.7 * u, h + H * (v * 0.96 + 0.02) / 28),
        x,
        y + 15,
        256,
        10,
        1,
    )
surface(
    lambda u, v: pol(A + sweep * u, O - 0.266, u * H - 0.015 + 1.10 * v),
    512,
    670,
    512,
    80,
    100,
    True,
)
surface(
    lambda u, v: pol(A + sweep * u, O + 0.014, u * H - 0.39 + 1.48 * v),
    512,
    750,
    512,
    90,
    100,
)
surface(lambda u, v: (4.213, 0.398 + 1.255 * u, 0.055 + 3.895 * v), 512, 840, 72, 184)
for j, m in enumerate([-1, 1]):
    surface(
        lambda u, v: (8.87 + 6.89 * u, 1.79 * m, -0.467 + 1.459 * v),
        584,
        840 + j * 46,
        440,
        46,
        1,
        m == 1,
    )
    surface(
        lambda u, v: (8.87 + 6.89 * u, 1.52 * m, -0.006 + 0.97 * v),
        584,
        932 + j * 46,
        440,
        46,
        1,
        m == -1,
    )
me = b.data.meshes.new("Diffuse receivers")
me.from_pydata(pts, [], faces)
me.uv_layers.new().data.foreach_set("uv", np.array(uv, "f4").ravel())
me.update()
o = b.data.objects.new("Test atlas", me)
s.collection.objects.link(o)
o.select_set(True)
b.context.view_layer.objects.active = o
for a in (
    "visible_diffuse",
    "visible_glossy",
    "visible_transmission",
    "visible_volume_scatter",
    "visible_shadow",
):
    setattr(o, a, False)
mat = b.data.materials.new("Neutral receiver")
mat.use_nodes = True
me.materials.append(mat)
nt = mat.node_tree
nt.nodes.clear()
bs = nt.nodes.new("ShaderNodeBsdfDiffuse")
bs.inputs[0].default_value = (1, 1, 1, 1)
end = nt.nodes.new("ShaderNodeOutputMaterial")
nt.links.new(bs.outputs[0], end.inputs[0])
tex = nt.nodes.new("ShaderNodeTexImage")
img = b.data.images.new("Bounced light", width=scale, height=scale, float_buffer=True)
img.colorspace_settings.name = "Non-Color"
tex.image = img
nt.nodes.active = tex
s.render.engine = "CYCLES"
s.cycles.device = "CPU"
s.cycles.samples = spp
s.cycles.use_denoising = False
s.cycles.use_adaptive_sampling = False
s.cycles.max_bounces = 8
s.cycles.diffuse_bounces = 5
s.cycles.glossy_bounces = 3
s.cycles.sample_clamp_indirect = 2
s.cycles.sample_clamp_direct = 8
s.render.bake.margin = 0
s.render.bake.use_clear = True
s.render.bake.target = "IMAGE_TEXTURES"
print("BAKE START", spp, scale, flush=True)
b.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"}, margin=0)
pix = np.empty(scale * scale * 4, "f4")
img.pixels.foreach_get(pix)
a = pix.reshape((scale, scale, 4))[:, :, :3].copy()
print(
    "Finished",
    time.time() - t0,
    a.mean((0, 1)),
    np.percentile(a, [0, 25, 50, 90, 96, 99, 100]),
    flush=True,
)
np.save("irr" + str(scale), a)
