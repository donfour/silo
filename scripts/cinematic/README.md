# Cinematic+ · exterior staircase

[Walk East 42](https://donfour.github.io/silo/?cinematic&ground) · [Bridge crossing](https://donfour.github.io/silo/?cinematic&shot=3) · [Deep shaft](https://donfour.github.io/silo/?cinematic&shot=4) · [Render gallery and blind reviews](../../screenshots/cinematic/README.md)

## Play

Use a recent desktop WebGL2 browser. Allow the material maps to load. Drag to look, or double-click the image for pointer lock and press **Esc** to release. Walk with **WASD** and hold **Shift** to run. **F** switches to flight from the current position. In flight, **Q** and **E** change height. **F** starts a fresh walk at East 42. **H** opens the controls. **B** compares with Ultra in place. The head motion checkbox controls vertical displacement, lateral sway and roll.

The Cinematic+ preset is selected by this URL. The older Cinematic option in the menu uses a different renderer. The initial resolution depends on graphics support. For stills choose up to 3840 × 1920, enable MSAA if available and wait for the camera to settle. The five marks use the same 3D scene. The gallery and deep shaft links start in free flight.

## Local build

Use Node 24. All runtime meshes, texture maps and lighting are in the repository.

```sh
npm ci
npm run build
npm run preview -- --host 127.0.0.1 --port 4198
```

Open [the local walk](http://127.0.0.1:4198/?cinematic&ground). The original [Photo route](http://127.0.0.1:4198/?photo&ground) still uses the previous dimensions and lighting.

## Implementation

The WebGL2 study uses the existing Deepwell packed mesh renderer. The two interleaved flights turn clockwise in the Cinematic+ survey. Camera axes, controls and the cast letters use that same handedness. Both ends of the bridge keep their curved returns. The original mould is 3.56 m across. Removing 367 mm on each side before the transverse scale of 0.849 leaves a 2.399 m span, measured outside the concrete parapets. The ends ease back to the gallery. The walking capsule has about 0.60 m of lateral movement each way on the straight run. The collision controller still uses a smooth ramp under the 28 individual steps.

- `src/ultra/cinematic/studies.js` defines the oblique and vertical cameras in metres, with a 36 mm film gate and roll in radians.
- `scripts/cinematic/joinery.py` uses the Photo moulding and packing routines in Blender. It outputs eight sections. These include 28 profiled terrazzo treads with deterministic wear along two footpaths, two coffers, three caged fittings and two detail levels of a ten-pane glazed collar.
- `src/ultra/cinematic/modules.js` translates secondary shafts and shortens the bearing arms while preserving the attachment at the gallery. It also restores handed lettering on each face.
- `src/ultra/cinematic/section.js` holds the radial scale factors and the passing bay dimensions used in the vertex program and in the walker. The base outer radius is 6.817 m. Every third level has a wider section, starting and ending tangent to the main sweep. The core is 4.354 m in radius. The flight keeps its 120° advance, two level pads and 28 risers. The shader transforms the surface normals on the curved returns. The original Cycles receivers remain in the coordinates of the mould, so indirect light there is an approximation.
- `piers.glsl` resizes the original cast piers, trims the cable tray and reshapes the rail and bridge sections. `fixtures.glsl` varies transmission, gasket wear and mineral trails across panes. `transport.glsl` applies local spill, contact darkening and material variation. The renderer combines these with the original 4K scans, field tracing, probe and screen-space reflections, 24 integration samples in the air, temporal accumulation and depth-sensitive lens filtering.

The current route models the public circulation system only. There are no occupants, playable rooms or door transitions. The meshes share the original fixed 4.94 m module, dual helix and stair pitch. The city generator's JSON controls the separate city route.

## Rebuild assets

The distributed Blender export and packed lightmap can be regenerated without downloading photographs or using paid services. Use Blender 4.3.2 and a Python environment with Pillow, NumPy and SciPy. Run from the repository root.

```sh
blender -b -t 2 --python-exit-code 1 -P scripts/cinematic/joinery.py
python3 scripts/cinematic/pack.py scripts/cinematic/bounce320.npy
node tests/cinematic.mjs
npm run build
```

The included linear RGB receiver array contains the denoised output of a 256-sample Cycles bake using up to 12 bounces, eight diffuse and five glossy. The low-frequency pass is 320 × 320. It is combined with the existing 2048 × 2048 contact detail. It approximates the revised scene using the donor receivers, so the new hardware uses local shading for its small-scale shadows.

A fresh transport solve additionally requires the original external `East-42.blend` donor file with its textures and Open Image Denoise 2 from Blender. To replace the supplied array, use a separate working directory.

```sh
ROOT="$PWD"
mkdir -p .local/cinematic-bake
cd .local/cinematic-bake
SIZE=320 SPP=256 blender -b /path/to/East-42.blend -t 2 --python-exit-code 1 -P "$ROOT/scripts/cinematic/relight.py"
LD_LIBRARY_PATH=/path/to/blender/lib python3 "$ROOT/scripts/photo/denoise.py" 320
cd "$ROOT"
python3 scripts/cinematic/pack.py .local/cinematic-bake/clean320.npy
```

## Browser checks and private review

Run with the preview server active. Set CHROMIUM to your local executable or install Playwright Chromium. On a machine with the Mesa EGL setup used for these captures, export MESA=1, EGL_PLATFORM=surfaceless and LIBGL_ALWAYS_SOFTWARE=1.

```sh
export BASE=http://127.0.0.1:4198/
node tests/cinematic.mjs
node tests/photo-walk.mjs
CINEMATIC=1 node tests/photo-walk.mjs
CINEMATIC=1 OUT=.local/input node tests/photo-browser.mjs
CINEMATIC=1 OUT=.local/cine-final WIDTH=1920 SAMPLES=2 SHOTS=3,4,0,1,2 node tests/east.mjs
CINEMATIC=1 OUT=.local/feet WIDTH=1400 SAMPLES=1 FEET=1 SHOTS=0,1,2,3,4,5,6,7 node tests/east.mjs
OUT=.local/before WIDTH=1920 SAMPLES=2 SHOTS=3,4,0 node tests/east.mjs
```

For the optional A/B viewer, put the two [source stills](../../references/studies.md) in a private folder under their original filenames. This viewer includes those pixels and should stay outside the public build.

```sh
python3 scripts/photo/audit.py .local/stills .local/before .local/cine-final
CINEMATIC=1 python3 scripts/photo/review.py .local/stills .local/before .local/cine-final .local/review.html
for i in 1 2 3; do python3 scripts/photo/blind.py .local/stills .local/cine-final; done
```

The last command prints two temporary directories and answer keys per reviewer. Provide only one pair of directories to each fresh reviewer with no chat history. Each input is re-encoded at 1248 × 624 with identical settings, with independent random A/B order. Withhold the key and all previous feedback. Record the TV selection, confidence and visual cues for both views before inspecting the key. SSIM and luminance error are computed separately on 768 × 384 crops. The camera and architecture differ between versions, so these are diagnostic values.


## Rechecking the helix

The [blender-anything workflow](https://github.com/TiElixir/blender-anything#how-it-works) suggested marking individual features and checking selected lighting patches. The private reference stills have no camera metadata or overlapping track. The marks are estimates and the sketches use our own polar geometry. No external code, pixels or downloaded models from that project are used in the application.

Run `node scripts/cinematic/measure.mjs` for the six closest-point errors on the upper rail, outside bridge width and shaft vanishing point. The coordinate grid is 580 × 290. A small error at one point can coexist with the wrong pitch elsewhere. Inspect the whole contour, especially the rail at the right edge. To check the colors, compare the same areas of the image using `python3 scripts/photo/patches.py .local/stills .local/before .local/cine-final`. Each column gives median sRGB and the 95th percentile of luma. A lamp entering a crop can invalidate a surface comparison. To label both sides of the review as successive Cinematic+ builds use `CINEMATIC=1 HELIX=1` with the review command above.
