# East 42 · Photographic study

[Walk from the landing](https://donfour.github.io/silo/?photo&ground) · [Start in free flight](https://donfour.github.io/silo/?photo) · [Open the controls](https://donfour.github.io/silo/?photo&controls) · [Compare the renders](../../screenshots/photo/comparison.jpg)

## Explore

All five camera views use the same geometry as the walking mode. Open **Controls** or press **H**. **F** starts a walk at East 42 or switches from walking to flying at your current position. **WASD** moves, **Shift** increases speed, and dragging turns the camera. Double-click the scene to lock the mouse and press **Esc** to release it. In free flight, **Q** descends and **E** ascends. Selecting a camera resets the walk. Controls include optional head motion and a PNG export. **B** compares Photo with Ultra in place.

The Photo URL selects the highest material and lighting preset. For detailed inspection choose **3840 × 1920** and enable **MSAA** if the device supports it. Allow the image to settle after moving. The desktop hardware default is 1920 × 960. The original Ultra, Extreme and walkable city URLs remain separate entry points. Opening a camera mark, comparing quality presets and changing resolution all work without an external service.

| URL | Camera |
| --- | --- |
| [East 42](https://donfour.github.io/silo/?photo) | Looking from the bridge up the flight |
| [Gallery](https://donfour.github.io/silo/?photo&shot=1) | Above the near rail |
| [Shaft](https://donfour.github.io/silo/?photo&shot=2) | Vertical view near the main landing |
| [Crossing](https://donfour.github.io/silo/?photo&shot=3) | High angle over the span |
| [Deep shaft](https://donfour.github.io/silo/?photo&shot=4) | Looking up toward the roof lantern |

## What is built

The WebGL2 renderer keeps the project's scanned surfaces, probe maps, traced reflection paths, occlusion, radiance field and display transform. It adds a Cycles diffuse atlas, new Blender sections, material aging in world space and a 240 m view distance in Photo. The surface shader ties work orders to landings and coordinates the lighting of individual panes. Recesses and hardware have physical depth. The sky opening, column lanterns and far floors are meshes. No reference still, panoramic backdrop or screen-aligned set image is drawn.

The original two-flight layout advances 120 degrees in 28 steps over a 4.94 m rise. Photo places 120 courses with two opposing bridge axes at each landing. Level numbers descend from 120 to 1 as elevation increases. The walking controller follows an analytic ramp through the midpoint of each flight and constrains lateral movement to the inside of the rails. It retains the current winding at crossings, using substeps at most 1/120 second long. Buffer courses at levels 1 and 120 leave 118 walkable levels from 2 through 119. Eye height is 1.67 m. The wider city at `?walk` still uses its original physics.

The structure remains modular. Aging, circuit brightness, service bays, paint and window treatments vary deterministically. The same underlying helix, rails and gallery layouts recur. The world has no residents or furnished rooms. The glazing approximates translucent depth. Distant geometry changes detail by level. The controller provides rail and wall constraints, with no jumping, rigid body dynamics or per-fastener collision. Flight intentionally passes through solids. In the older quality presets some new detail and numbering are absent. A hardware WebGL2 implementation is recommended. Hardware frame rate has not been established here.

## Reproduce

Use Node 24 and a recent WebGL2 browser. Run from the project root. No Blender installation is needed for viewing. With the built site running, the browser tests also work against a remote BASE URL ending in a slash.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4198
```

From a second shell run the following. Use CHROMIUM to select a system browser, or install the Playwright browser with `npx playwright install chromium`. For headless Mesa on Linux, export MESA=1, EGL_PLATFORM=surfaceless and LIBGL_ALWAYS_SOFTWARE=1. The interactive test without SMOKE also measures motion.

```sh
export BASE=http://127.0.0.1:4198/
node tests/photo-walk.mjs
SMOKE=1 node tests/photo-browser.mjs
OUT=.local/photo WIDTH=1920 SAMPLES=3 SHOTS=3,4,1,0,2 node tests/east.mjs
ORIGINAL=1 OUT=.local/previous WIDTH=1440 SAMPLES=2 SHOTS=3,4 node tests/east.mjs
FEET=1 OUT=.local/foot WIDTH=1280 SAMPLES=2 SHOTS=0,1,2,4,5,6,7 node tests/east.mjs
```

The QA flag exposes static camera controls for repeatable shots. ORIGINAL selects the older Extreme shader with the same comparison camera transforms. FEET uses [physical positions](../../tests/photo-poses.mjs) on the route. The comparison stills are described in [the original studies](../../references/studies.md). If you have the two images, put them in a private directory as `silo_stairs_apple_tv_above.jpg` and `silo_apple_tv_sci_fi_show_up_stairs.jpg`. Generate local sheets, heatmaps and anonymized review pairs as follows.

```sh
python3 -m pip install numpy pillow scipy
python3 scripts/photo/audit.py /path/to/stills .local/previous .local/photo
python3 scripts/photo/blind.py /path/to/stills .local/photo
```

Only give a new reviewer the A and B files. The second field printed per directory is the answer key. Each trial re-encodes both inputs at 1248 × 624 with the same JPEG settings. The references are graded TV production stills which may include VFX. Two stills without EXIF, calibration, other views or a depth pass cannot recover the original set, light rig or exact lens.

## Offline production

The GLSL shaders load the checked-in assets directly. To regenerate the extended mesh pack use Blender 4.3.2 with the DejaVu Sans Condensed Bold font, or set SIGN_FONT to the path to that font.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/photo/bays.py
```

The pack uses the original 20-byte vertex layout. Each little-endian record has a uint32 vertex byte count, a uint32 index count, vertices and uint32 triangle indices. A single gzip stream contains three gallery sections, one legend, ten numerals, the soffit, the lamp covers, two riser detail levels and both end caps.

The optional light bake depends on the separate East-42.blend production file, Blender 4.3.2 and Open Image Denoise 2.3. The source scene and the original 4K master assets are outside the Git repository. The shell example assumes Linux and a Blender distribution containing the OIDN shared library. It leaves the source scene unchanged.

```sh
ROOT="$PWD"
mkdir -p .local/bake
cd .local/bake
SIZE=1024 SPP=16 blender -b /path/to/East-42.blend -t 2 --python-exit-code 1 -P "$ROOT/scripts/photo/receivers.py"
LD_LIBRARY_PATH=/path/to/blender/lib python3 "$ROOT/scripts/photo/denoise.py" 1024
cd "$ROOT"
python3 scripts/photo/pack.py .local/bake/clean1024.npy
```

Cycles traces eight bounces with up to five diffuse and three glossy bounces. The 1024-pixel relight is denoised and combined with high-frequency contact detail from the original 2048-pixel atlas. The new inserts use sampled irradiance and local analytic lighting. The diffuse bake and probe field are reused across floors. Reflections, glass, haze and indirect light remain approximations during movement.

### Local interactive review

After capturing both versions, run `python3 scripts/photo/review.py /path/to/stills .local/previous .local/photo .local/review.html`. Open the self-contained HTML to move a divider between the render and the TV still, the previous renderer or the luma error map. The file embeds the references, so keep it outside the public build.
