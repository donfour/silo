"""Run in Blender against the original East-42.blend in a separate bake directory."""

import os, pathlib, bpy, math, numpy as np

root = pathlib.Path(__file__).resolve().parents[1]
source = (root / "photo/receivers.py").read_text()
# Build the same UV receivers for exact correspondence with the existing bake.
setup, bake = source.split('print("BAKE START', 1)
os.environ.setdefault("SIZE", "320")
os.environ.setdefault("SPP", "256")
exec(compile(setup, "receivers.py", "exec"))
s.cycles.max_bounces = 12
s.cycles.diffuse_bounces = 8
s.cycles.glossy_bounces = 5
s.cycles.sample_clamp_indirect = 6
s.cycles.sample_clamp_direct = 18
for lamp in sorted(s.objects, key=lambda x: x.name):
    if lamp.type != "LIGHT":
        continue
    a = lamp.data
    name = a.name.split(".")[0]
    if name in ("Cage spill", "Beacon", "Step marker"):
        a.energy *= rng.uniform(0.77, 1.52)
        a.color = (1, rng.uniform(0.76, 0.91), rng.uniform(0.61, 0.8))
        if a.type == "AREA":
            a.shape = "RECTANGLE"
            a.size = 0.32
            a.size_y = 1.1
    elif name in (
        "High separator",
        "Grazing spill",
        "Cold shaft light",
        "Landing reflection",
        "Shaft ambient",
    ):
        a.energy *= 0.47
    elif name in ("Gallery", "Column glow"):
        a.energy *= rng.uniform(0.85, 2.6)
s.world.color = (0.008, 0.012, 0.014)
print("Cinematic receivers", s.cycles.max_bounces, flush=True)
exec(compile('print("BAKE START' + bake, "receivers.py", "exec"))
