"""Package the two matched cameras as a local review, including private references."""

import sys
import os
import io
import base64
import json
from pathlib import Path
from audit import compare, open_fit


def jpeg(image):
    buf = io.BytesIO()
    image.save(buf, "JPEG", quality=95, subsampling=0)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


if len(sys.argv) != 5:
    raise SystemExit(
        "Usage: python3 scripts/photo/review.py STILLS BEFORE AFTER OUTPUT.html"
    )
stills, previous, current, dest = map(Path, sys.argv[1:])
data = []
for i, name in enumerate(
    ("silo_stairs_apple_tv_above.jpg", "silo_apple_tv_sci_fi_show_up_stairs.jpg")
):
    shot = f"{i+3}.png"
    ref = stills / name
    stats, heat = compare(open_fit(ref), open_fit(current / shot))
    data.append(
        dict(
            reference=jpeg(open_fit(ref, 1920)),
            before=jpeg(open_fit(previous / shot, 1920 if os.environ.get("HELIX") == "1" else 1440)),
            after=jpeg(open_fit(current / shot, 1920)),
            heat=jpeg(heat),
            stats=stats,
        )
    )
html = """<!doctype html>
<html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1">
<title>Deepwell · East 42 review</title>
<style>
*{box-sizing:border-box}
body{background:#101517;color:#dee0db;font:15px/1.5 system-ui;margin:0 auto;padding:2.8vw;max-width:1720px}
header,footer,nav{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap}
header{margin-bottom:22px}h1{font:420 clamp(26px,3vw,43px)/1.16 Georgia,serif;margin:6px 0}
small{letter-spacing:.17em;font:12px monospace;color:#e3bb92}
a{color:#e3bb92}nav{gap:6px}
button,select{font:inherit;padding:9px 13px;color:inherit;border:1px solid #465052;background:#192123;border-radius:4px;cursor:pointer}
figure{position:relative;margin:0;overflow:hidden;aspect-ratio:2}
img{width:100%;display:block;position:absolute;inset:0}#top{clip-path:inset(0 50% 0 0)}
input{width:100%;margin:15px 0;accent-color:#e9c79f;cursor:ew-resize}
#rule{position:absolute;top:0;bottom:0;left:50%;width:1px;background:#ffe7c6}
b{font-size:13px;position:absolute;bottom:12px;padding:6px 9px;background:#0d1113da;border-radius:3px;font-weight:500}
#left{left:12px}#right{right:12px}footer{font-size:13px;color:#a6b1b1}#score{color:#e5c29a}
figure{touch-action:pan-y;cursor:ew-resize}
</style>
<header><div><small>DEEPWELL &nbsp; / &nbsp; EAST 42</small><h1>Staircase study</h1></div>
<nav>
<select id=shot aria-label="Camera"><option>Crossing</option><option>Deep shaft</option></select>
<select id=source aria-label="Left image"><option value=reference>TV still</option><option value=before>Original Extreme</option><option value=heat>Luma error</option></select>
<button id=split>Split 50/50</button><button id=only>Full render</button>
</nav></header>
<figure id=stage><img id=base alt="Photo rendering" draggable=false><img id=top alt="Comparison" draggable=false>
<div id=rule></div><b id=left></b><b id=right>WebGL2 · Photo</b></figure>
<input type=range id=slider value=50 min=0 max=100 step=.1 aria-label="Compare images">
<footer><span>Drag to compare. The production stills are from Apple TV. Camera matches are approximate.</span>
<span id=score></span>
<a href="https://donfour.github.io/silo/?photo&amp;ground">Walk the stairs ↗</a></footer>
<script>
const frames=DATA
const el=id=>document.getElementById(id)
function slide(v){
 const p=Math.min(100,Math.max(0,Number(v)))
 el('slider').value=p
 el('top').style.clipPath='inset(0 '+(100-p)+'% 0 0)'
 el('rule').style.left=p+'%'
 el('left').hidden=p<15
 el('right').hidden=p>85
}
function update(){
 const shot=frames[el('shot').selectedIndex],kind=el('source').value
 el('base').src=shot.after
 el('top').src=shot[kind]
 el('left').textContent={reference:'Apple TV · Production still',before:'WebGL2 · Extreme',heat:'Luma error · brighter means larger'}[kind]
 el('score').textContent='Photo vs still  ·  SSIM '+shot.stats.ssim+'   /   MAE '+shot.stats.mae
 slide(50)
}
el('slider').oninput=e=>slide(e.target.value)
el('shot').onchange=el('source').onchange=update
el('split').onclick=()=>slide(50)
el('only').onclick=()=>slide(0)
function drag(e){const r=el('stage').getBoundingClientRect();slide(100*(e.clientX-r.x)/r.width)}
el('stage').onpointerdown=e=>{el('stage').setPointerCapture(e.pointerId);drag(e)}
el('stage').onpointermove=e=>{if(el('stage').hasPointerCapture(e.pointerId))drag(e)}
update()
</script></html>"""
if os.environ.get("CINEMATIC") == "1":
    html = (
        html.replace("WebGL2 · Photo", "WebGL2 · Cinematic+")
        .replace("Original Extreme", "Previous Photo")
        .replace("WebGL2 · Extreme", "WebGL2 · Photo")
        .replace("Photo rendering", "Cinematic rendering")
        .replace("Photo vs still", "Cinematic+ vs still")
        .replace("?photo&amp;ground", "?cinematic&amp;ground")
        .replace("Staircase study", "Cinematic staircase")
        .replace(
            "Camera matches are approximate.",
            "Camera angles and winding differ across versions.",
        )
    )
if os.environ.get("HELIX") == "1":
    html = (
        html.replace("WebGL2 · Cinematic+", "Cinematic+ · revised")
        .replace("Previous Photo", "Previous Cinematic+")
        .replace("WebGL2 · Photo", "Cinematic+ · before")
        .replace("Camera angles and winding differ across versions.",
                 "Camera angles differ across versions. Both use the same winding.")
    )
dest.write_text(html.replace("=DATA", "= " + json.dumps(data)))
