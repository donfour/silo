# Extreme lighting and material assets

The viewer ships with both baked files. Rebuilding is optional. Use a little-endian system with Node, the project's npm dependencies, a C++17 compiler with OpenMP, Embree 4 development headers and libraries, curl, and Python with NumPy, SciPy and Pillow. No paid services or device-specific GPU binaries are required.

Run from the repository root after `npm ci`. The compiler must be able to find `embree4/rtcore.h` and the linker must be able to find `libembree4`. If needed, set include and library paths for your local Embree installation.

```sh
mkdir -p .local/extreme
node scripts/extreme/export.mjs .local/extreme/modules.bin
g++ -O3 -ffast-math -fopenmp -std=c++17 scripts/extreme/field.cpp -lembree4 -o .local/extreme/bake
OMP_NUM_THREADS=4 .local/extreme/bake .local/extreme/modules.bin .local/extreme/voxels.bin
python3 scripts/extreme/pack.py .local/extreme/voxels.bin
python3 scripts/extreme/relief.py
npm run build
```

- `export.mjs` decodes the staircase and both gallery meshes from the Meshopt data shipped with the app. The baker instances nine levels around a three-level period. Each cell in the occupied annulus samples 32 directions using Embree. Emitter colours and albedo are estimates in linear light. The light field uses the meshes' vertex lighting and complements the existing Cycles lightmaps.
- `pack.py` builds a vertically periodic distance transform and packs local radiance and clearance into a gzip-compressed 216 × 216 × 72 RGBA8 volume. Samples are about 20.6 cm apart. Thin objects are more accurate in the screen-space pass. The gallery alternates variants, so the three-level field approximates some gallery features.
- `relief.py` downloads and verifies four Poly Haven CC0 displacement maps, removes broad height drift and stacks the scans in material order. See [credits](../../ASSET_LICENSES.md). The effect fades beyond ten metres and does not change silhouettes or collision.

The WebGL2 renderer writes world normals, gloss and reflectivity into a second colour attachment. A half-resolution pass estimates occlusion from horizon angles, marches reflections against depth and falls back to the volume off screen. It also checks shadows toward a nearby stair light and integrates scattering along the view ray. The full-resolution pass rejects samples across depth and material boundaries and reprojects the preceding frame with depth rejection. It resets history on cuts, format changes and resizes. The demo uses the existing free-flight camera. No geometry is reconstructed from screenshots.

## Verify

Run `npm run preview` after building, then `node tests/extreme.mjs http://localhost:4173/` in a second terminal with Playwright Chromium available. Set `CHROMIUM` to use a system Chromium executable. The test checks lazy loading, A/B controls, all three views, temporal history, MSAA on/off and a short moving benchmark. It writes captures and timings to `.local/extreme/`. Set `WIDTH=1920 FRAMES=150` for a longer run on a GPU. For comparisons on a device use **Test all views** at a fixed size and sample count.

Screen-space reflections can disappear at occluders and frame edges. The coarse field smooths this transition but cannot reproduce fine reflections outside the frame. The shadows account for one nearby stair lamp per sample. The result remains a real-time hybrid renderer with baked lighting. Browser GPU memory limits and thermal throttling can affect high resolutions, especially with MSAA enabled.
