# East 42 · Photographic study

This study produced the base meshes and textures used in [Cinematic+](../cinematic/README.md).

## What is built

The WebGL2 renderer keeps the project's scanned surfaces, probe maps, traced reflection paths, occlusion, radiance field and display transform. It adds a Cycles diffuse atlas, new Blender sections, material aging in world space and a 240 m view distance in Photo. The surface shader ties work orders to landings and coordinates the lighting of individual panes. Recesses and hardware have physical depth. The sky opening, column lanterns and far floors are meshes. No reference still, panoramic backdrop or screen-aligned set image is drawn.

The original two-flight layout advances 120 degrees in 28 steps over a 4.94 m rise. Photo places 120 courses with two opposing bridge axes at each landing. Level numbers descend from 120 to 1 as elevation increases. The walking controller follows an analytic ramp through the midpoint of each flight and constrains lateral movement to the inside of the rails. It retains the current winding at crossings, using substeps at most 1/120 second long. Buffer courses at levels 1 and 120 leave 118 walkable levels from 2 through 119. Eye height is 1.67 m.

The structure remains modular. Aging, circuit brightness, service bays, paint and window treatments vary deterministically. The same underlying helix, rails and gallery layouts recur. The world has no residents or furnished rooms. The glazing approximates translucent depth. Distant geometry changes detail by level. The controller provides rail and wall constraints, with no jumping, rigid body dynamics or per-fastener collision.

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
