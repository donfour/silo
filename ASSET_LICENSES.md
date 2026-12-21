# Asset provenance

The distributed models and material maps are derivative files from [Poly Haven](https://polyhaven.com/license), released under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The table credits the upstream contributors. The exact download locations and MD5 digests are in [the source manifest](references/assets.json). Local build caches and unprocessed source downloads are excluded from the release.

| Asset | Contributor | Use |
| --- | --- | --- |
| [Concrete Panels](https://polyhaven.com/a/concrete_panels) | Amal Kumar | KTX2 material layer |
| [Concrete Wall 004](https://polyhaven.com/a/concrete_wall_004) | Dario Barresi, Charlotte Baglioni | Acquisition study, unused in scene |
| [Hangar Concrete Floor](https://polyhaven.com/a/hangar_concrete_floor) | Dimitrios Savva | KTX2 material layer |
| [Rusty Metal 02](https://polyhaven.com/a/rusty_metal_02) | Rob Tuytel | Acquisition study, unused in scene |
| [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) | Rob Tuytel | KTX2 material layer |
| [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) | Rob Tuytel | KTX2 material layer |
| [Dirty Tiles](https://polyhaven.com/a/dirty_tiles) | Matterfield, Jenelle van Heerden | KTX2 material layer |
| [Old Wood Floor](https://polyhaven.com/a/old_wood_floor) | Guillaume Monsergent | KTX2 material layer |
| [Wood Textured Concrete](https://polyhaven.com/a/wood_textured_concrete) | Dimitrios Savva | KTX2 material layer |
| [Rusty Metal 04](https://polyhaven.com/a/rusty_metal_04) | Amal Kumar | KTX2 material layer |
| [Concrete Slab Wall 02](https://polyhaven.com/a/concrete_slab_wall_02) | Amal Kumar | KTX2 material layer |
| [Metal Grate Rusty](https://polyhaven.com/a/metal_grate_rusty) | Rob Tuytel, Dimitrios Savva | KTX2 material layer |
| [Potted Plant 01](https://polyhaven.com/a/potted_plant_01) | Rico Cilliers | GLB prop |
| [Potted Plant 02](https://polyhaven.com/a/potted_plant_02) | Rico Cilliers | Acquisition study, unused in scene |
| [Metal Toolbox](https://polyhaven.com/a/metal_toolbox) | Mateusz Sadek | GLB prop |
| [Propane Tank](https://polyhaven.com/a/propane_tank) | Slinc | GLB prop |
| [Wooden Crate 01](https://polyhaven.com/a/wooden_crate_01) | James Ray Cock | GLB prop |
| [Power Box 01](https://polyhaven.com/a/power_box_01) | Rico Cilliers, Yann Kervran | GLB prop |
| [Painted Wooden Chair 02](https://polyhaven.com/a/painted_wooden_chair_02) | Kirill Sannikov | GLB prop |
| [Portable Welding Cart](https://polyhaven.com/a/portable_welding_cart) | Georgii Gorbunov | GLB prop |

The supplied engine generates the geometry, procedural wear, sign graphics, steam, dust and oscillator audio. The bay lightmap is an original Cycles render. Apple and architectural references are research sources only. There are no show stills, recordings, paid images or third-party splats in the build. Optional supplied assets require independent license review.

[Third-party notices](public/THIRD_PARTY.txt) accompany the runtime. Three.js, Spark and meshoptimizer are MIT licensed. Rapier and the Basis Universal transcoder use Apache 2.0. Postprocessing uses zlib. Lucide carries ISC and MIT notices. Manrope, Barlow Condensed and IBM Plex Mono come from Fontsource under the SIL Open Font License. Development tools retain their own licenses in the installed packages.

Both staircases and the gallery fittings are procedural geometry authored for Deepwell. The two Apple TV+ stills linked in the [comparison notes](references/studies.md) belong to their respective rights holders and are excluded from the source archive and runtime assets.

The level markers, bridge webs, stair hardware and residential trim are generated locally for this project. The separate visual review uses reduced photographs with attribution for direct comparison. It is outside the game and the source distribution.

## Ultra viewer and comparison

The geometry in `src/ultra/scene/compact.bin` and the matched comparison images in `public/compare.html` come from the original Deepwell Blender study and its WebGL viewers. The lightmaps and reflection probes are Cycles bakes. The grading table was generated from Blender’s AgX transform. Meshoptimizer decodes the geometry in the browser. Its MIT notice is in [THIRD_PARTY.txt](public/THIRD_PARTY.txt).

The maps in `src/ultra/scene` are derived from the following [Poly Haven CC0 scans](https://polyhaven.com/license). The c and n pairs supply base color, normal and roughness layers. The hd, ultra and normal maps provide additional resolution.

| Layers | Source |
| --- | --- |
| c0, n0, hd0, ultra0, normal0 | [Concrete Wall 009](https://polyhaven.com/a/concrete_wall_009) |
| c1, n1 | [Concrete Wall 006](https://polyhaven.com/a/concrete_wall_006) |
| c2, n2, hd1, ultra1, normal1 | [Concrete Wall 007](https://polyhaven.com/a/concrete_wall_007) |
| c3, n3, hd2, ultra2, normal2 | [Dirty Concrete](https://polyhaven.com/a/dirty_concrete) |
| c4, n4 | [Scuffed Cement](https://polyhaven.com/a/scuffed_cement) |
| c5, n5, hd3, ultra3, normal3 | [Metal Plate 02](https://polyhaven.com/a/metal_plate_02) |
| c6, n6 | [Green Metal Rust](https://polyhaven.com/a/green_metal_rust) |

## Extreme preset

The WebP height layers in `src/ultra/extreme/relief.webp` are derived from the CC0 displacement scans for Concrete Wall 009, Concrete Wall 007, Dirty Concrete and Metal Plate 02 linked above. [The download script](scripts/extreme/relief.py) records each source and SHA-256 checksum. The radiance and distance volume in `src/ultra/extreme/field.bin` is generated from the Deepwell meshes using [Intel Embree](https://github.com/RenderKit/embree) (Apache-2.0) offline. The viewer ships the baked data and does not redistribute the Embree library.

## Photo staircase

The Photo viewer reuses the Ultra scans and Extreme fields. The new gallery and lightwell modules, extruded wayfinding, three-dimensional lamp assemblies, arched service covers and derived light atlas were made for this project with Blender and Cycles. The lettering uses [DejaVu Sans Condensed Bold](https://dejavu-fonts.github.io/). See the [font license notice](public/DejaVu-NOTICE.txt). No font file is needed in the browser.

The two Apple TV production images linked in [the camera studies](references/studies.md) serve as visual references only. Their pixels are excluded from the shipped assets, runtime and public screenshot gallery. No paid generation service is required.

## Cinematic+ staircase

The new geometry in `src/ultra/cinematic/joinery.bin` is generated in Blender by `scripts/cinematic/joinery.py` using the project's moulding and export routines. The denoised `scripts/cinematic/bounce320.npy` is diffuse receiver data from the Deepwell East 42 source scene. The runtime `light.webp` combines this with the existing Deepwell lightmaps. The surface shaders use the CC0 Poly Haven scans listed above. No additional third-party model, photograph, video, font or splat is embedded in the new route.

The two reference stills linked in [the reference log](references/studies.md) and the [Apple TV press gallery](https://www.apple.com/tv-pr/originals/silo/episodes-images/) were used for private visual review. Apple and the production's rights holders retain their rights. Public screenshots are renders of the project's own geometry. The comparison utility only embeds production stills when supplied locally.

## Mobile material pack

The WebP and KTX files in `src/ultra/mobile/` are resized or compressed derivatives of the existing Ultra maps credited above. The compressed height data contains the red channel of the Extreme relief maps. The underlying Poly Haven scans retain their CC0 license. The [offline packing script](scripts/cinematic/mobile.mjs) uses [sharp](https://sharp.pixelplumbing.com/) and [Basis Universal](https://github.com/BinomialLLC/basis_universal) (Apache-2.0). The mobile viewer uploads the pre-encoded ASTC blocks directly.
