# Deepwell

[Try Extreme](https://donfour.github.io/silo/?extreme) · [Open Ultra](https://donfour.github.io/silo/) · [Compare Ultra, Cinematic and Blender](https://donfour.github.io/silo/compare.html) · [Walk the city](https://donfour.github.io/silo/?walk)

## Cinematic+ · exterior staircase

[Walk from East 42](https://donfour.github.io/silo/?cinematic&ground) · [Look across the bridge](https://donfour.github.io/silo/?cinematic&shot=3) · [Look up the shaft](https://donfour.github.io/silo/?cinematic&shot=4)

[![Cinematic+ crossing](screenshots/helix/crossing.jpg)](https://donfour.github.io/silo/?cinematic&shot=3)

Use **WASD** to move and drag to look. Double-click to lock the mouse and press **Esc** to release. Hold **Shift** to run. **F** switches between walking and flight. **H** opens the controls. **B** compares Ultra from the current position.

[Performance notes and comparison instructions](PERFORMANCE.md#cinematic-performance-pass) · [Uncached comparison](https://donfour.github.io/silo/?cinematic&uncached) · [Locked visual release](https://github.com/donfour/silo/tree/cinematic-helix-v1)

**iPhone and iPad** · [Open Cinematic+ with controls](https://donfour.github.io/silo/?cinematic&controls) and tap **Test all views**. The iOS default is 1280 × 640 with temporal anti-aliasing and MSAA off. The benchmark runs 60 moving frames per view in short bursts. The brief pauses are intentional. Tap the progress label to stop. Use the [long test](https://donfour.github.io/silo/?cinematic&controls&longTest) for 150 frames per view.

If a run is interrupted, reopening the viewer within ten minutes can show the last checkpoint and completed results. This requires browser storage. The [recovery link](https://donfour.github.io/silo/?cinematic&safe&controls) starts Cinematic+ at 960 × 480 on iOS. The mobile results include the texture format and estimated graphics memory.

**Desktop and Android** keep their previous defaults and 150 frames per view. Android starts at 1600 × 800 with up to 4× MSAA. See [mobile memory and tests](PERFORMANCE.md#cinematic-mobile-memory).

The revised staircase opens into a wider passing bay every third level. Two narrower bridges connect each landing to the outer gallery. Moving through the shaft reveals the backs of the fixtures, the crossbeams, the stair underside and the changing mix of warm and cool light.

[Before and after](screenshots/helix/comparison.jpg) · [Gallery and blind tests](screenshots/helix/README.md) · [Build, assets and testing](scripts/cinematic/README.md) · [Previous study](screenshots/cinematic/README.md)

## East 42 photographic study

[Walk the detailed staircase](https://donfour.github.io/silo/?photo&ground) · [See the crossing](https://donfour.github.io/silo/?photo&shot=3) · [Look up the shaft](https://donfour.github.io/silo/?photo&shot=4) · [Before and after](screenshots/photo/comparison.jpg)

[![East 42 on the staircase](screenshots/photo/east-42.jpg)](https://donfour.github.io/silo/?photo&ground)

The **Photo** version adds a new Cycles light bake, individually weathered glass panels and treads, cast gallery sections, a roof lantern and an eye-level walk through the spiral. Use **WASD** to move and drag to look. **Shift** runs. **F** switches to flight or restarts the walk from East 42. **H** shows the controls. Double-click to capture the mouse and press **Esc** to release it. Press **B** to compare with Ultra from the current position.

See the [render gallery and blind reviews](screenshots/photo/README.md) and [reproduction instructions](scripts/photo/README.md). Hardware acceleration is recommended. The study is optional, and the existing default remains Ultra.

## Ultra staircase

The default demo is a free-flight WebGL2 study of the staircase, bridge and galleries. It uses the Blender meshes, 4K material scans, Cycles lighting and three reflection probes. The first load transfers about 35 MB of scene data. Hardware acceleration is recommended. The desktop GPU default is Ultra at 2560 × 1280 with up to 4× MSAA. Software graphics start in Performance.

Drag to look. Fly with **WASD**, change height with **Q** and **E**, and hold **Shift** for speed. **1**, **2** and **3** show close-ups. **B** switches Ultra and Cinematic in place, **H** toggles controls, and **Save PNG** captures the scene at the selected resolution.

**Test all views** runs 150 moving frames each at East 42, Gallery and Shaft. Use the same resolution and MSAA for comparisons. The viewer reports GPU timing where the browser supports it. See [the renderer and runtime assets](src/ultra/) and [credits](ASSET_LICENSES.md). This viewer has no collision or interiors. For ground movement, select **Walk the city**.

### Extreme preset

[Launch Extreme](https://donfour.github.io/silo/?extreme) or choose **Extreme** in the quality menu. Press **B** or tap the comparison button to switch between Ultra and Extreme at the same camera position. Return to Cinematic to restore the original comparison.

Extreme adds screen-space reflection rays, a baked 3D light and distance field, lamp contact shadows, horizon-based ambient occlusion, volumetric scattering, close-up parallax and temporal anti-aliasing. It uses WebGL2 and loads about 5 MB of additional assets on demand. Off-screen reflections are approximate. The direct link starts at 1920 × 960 on desktop GPUs or 1600 × 800 on touch devices, with up to 4× MSAA. Software renderers start at 640 × 320. The ordinary demo keeps its existing defaults.

Run **Test all views** to measure your device. To reduce cost, lower the resolution or uncheck **MSAA**. Temporal anti-aliasing stays enabled in Extreme. See the [bake and test instructions](scripts/extreme/README.md) for the algorithms, dependencies and limitations.

## Walkable city

[Start on the staircase](https://donfour.github.io/silo/?view=4) · [See the gallery landing](https://donfour.github.io/silo/?view=7)

Deepwell is a walkable WebGL2 settlement. Two interleaved stairs wrap a bank of service risers and meet the outer galleries on a rotating sequence of bridges. One complete turn links three storeys. Level numbers increase as you descend. The 120 levels span 535.5 m between the first and last landings.

![Level 42](screenshots/explorer.jpg)

## Camera studies

[Review the photographic comparison and twelve refinement passes](references/fidelity.md), including the [camera settings and source links](references/studies.md). Choose **Shaft Lights** or **Bridge Elevation** from the viewpoint menu. The current camera marks are available at [view 13](http://127.0.0.1:4173/?view=13&quality=3) and [view 14](http://127.0.0.1:4173/?view=14&quality=3) when using the server below. Both are fly cameras. Move off the mark to inspect the structure.

## Running the included build

The release archive includes a `dist` folder. From a Git clone, run `npm ci` and `npm run build` first. Serve the `dist` folder with an HTTP server. The simplest option with Python 3 installed is

```sh
python3 -m http.server 4173 --directory dist --bind 127.0.0.1
```

Open [the local build](http://127.0.0.1:4173/). The application needs HTTP, WebGL2, WebAssembly and a modern browser. Enable hardware acceleration for exploration. Assets use relative URLs so the scene can also run under a project path. No account, Blender installation, API, or online asset fetch is needed to play.

## GitHub Pages

The `main` branch holds the generator, source, licensed runtime assets and tests. The `gh-pages` branch holds the static contents of `dist`, including `.nojekyll`. Configure GitHub Pages to deploy from the root of `gh-pages`. The deployment has no API keys or server dependencies.

To update the demo after changing the source, run these commands from a clone with write access to the intended repository.

```sh
npm ci
npm run build
npx gh-pages -d dist --nojekyll
```

To verify the walkable city on a deployed build, use `BASE=https://donfour.github.io/silo/ npm test` with Playwright Chromium installed. Keep the trailing slash.

## Developing

Node 24 and npm 11 were used for the locked Vite and TypeScript build. Start in the directory containing package.json.

```sh
npm ci
npm run dev
```

Open [the development server](http://localhost:5173/). For a fresh distribution, run `npm run build` and `npm run preview`. The preview uses port 4173 by default. Large chunk warnings are expected for the inlined Rapier WASM and the separately loaded optional Spark engine.

## Exploring the walkable city

Open [Walk the city](https://donfour.github.io/silo/?walk) and click the scene or **Click to explore**. The initial view faces the bridge from the gallery. Walk toward the central illuminated number for the stairs. Follow the bridge away from the shaft to reach a numbered wall marking the level and district. Turn either way for the perimeter walk. The current build focuses on the atrium, stairs, bridges, galleries and open maintenance decks. All other numbered fronts and windows are sealed façades. There are no human models or accessible rooms.

| Input | Action |
| --- | --- |
| WASD, mouse | Walk and look around. Drag to look if the browser denies pointer lock. |
| Shift, Space | Run or jump |
| F | Toggle inspection flight. Exiting restores the walking position. |
| Space, Q in flight | Rise or descend |
| Escape | Release the cursor or close the current panel |
| Left and right arrows while released | Switch viewpoints |
| Touch | Tap to start, steer with the left pad, drag to look, tap to jump |

The two vertical cameras and both study presets start in flight. Selecting another viewpoint returns you to ground level. Click the bottom-right counter to choose a view. Use the sliders icon to change quality, exposure, head movement or monitoring, or go directly to any level. Sound starts muted. The speaker enables synthesized spatial machinery, wind and steps. A URL like [level 92 mechanical walk](http://localhost:5173/?view=8&quality=1) selects the one-based camera index and preset 0 for Low, 1 for Balanced, 2 for High or 3 for Max. Use High for everyday walking. Max locks resolution to 1.5× in both axes and requests up to 8× anisotropic filtering. It is intended for inspection on a graphics card.

## Configuration and generation

Edit [city.json](src/config/city.json), then let Vite reload or rebuild. Coordinates are right-handed and Y-up. Each unit is a metre. Level 42 is the default origin. The 18 m atrium radius and 4.6 m gallery leave room for utilities, projecting piers and passing traffic. A 4.5 m rise fits 27 risers. Each 3.3 m stair winds around a 3.55 m core. At the walk line, a typical tread is about 30 cm deep. The 69° vertical field of view widens in portrait orientation.

- The seed determines bay variation and local detail. The stairDirection field accepts −1 or 1. The service helix meets the rear gallery every third storey and at both ends. The start level fixes the first crossing orientation. Floor count can range from 4 to 199 with the shipped number atlas. Every sixth storey except the origin uses mechanical fittings and an open maintenance platform. Lower floors are dedicated to mechanical services.
- Radial segments must be divisible by six. The authored bays and gallery props assume 48 segments and about 5.9 m of frontage. Keep the structural interval even. Substantial radius, segmentation or ceiling-height changes require checking pier and fixture clearances, rebaking the lightmap and reframing cameras. The dimension checks cover the layout only. They do not establish structural safety.
- [Builder](src/generation/Builder.ts) emits batches of instanced profiles, decals, particle volumes and collision descriptions. [Core](src/generation/Core.ts), [Gallery](src/generation/Gallery.ts), [Details](src/generation/Details.ts) and [GalleryProps](src/generation/GalleryProps.ts) use the same polar frame. Tapered slab edges and stair slopes are reconstructed in the vertex shader.
- [Walker](src/engine/Walker.ts) uses a Rapier capsule with fixed 60 Hz substeps, damping, gravity, sliding, snap-to-ground and triangulated helical ramps. Collider geometry is independent of visual scans. The physics clock limits accumulated time after stalls.
- [World](src/render/World.ts) retains the current floor and adjacent levels. High uses full, near, medium, simplified and distant bands at 0, 1–2, 3–5, 6–13 and 14–30 levels. Beyond the last band, height-dependent haze converges to a background sphere. Balanced and Low stop at 19 and 11 respectively. Props load asynchronously and are instanced near the camera. Batches that leave the streaming window are disposed. The default low preset on touch devices reduces geometry, pixel density and postprocessing.
- [Surface shader](src/render/city.frag) combines world-scale texture arrays, roughness, normal detail, metallic response, fixture approximations, staining, wear and a baked arcade light response. Screen-space contact occlusion, HDR bloom, ACES, FXAA, vignette and grain use [postprocessing](src/render/CameraFX.ts). Steam, lamp scatter and dust are depth-tested volumes. The effect shader measures the distance of each ray to the center of its volume.

### Using an LLM or configuration agent

The optional configuration bridge accepts a numeric JSON patch on stdin and prints a validated configuration. Pass `--apply` to replace city.json. Use the prompt option with your own locally installed Ollama model that supports structured output. The model receives the design brief and settings. Only whitelisted numeric fields pass validation.

```sh
echo '{"seed":71805,"floorCount":140}' | npm run --silent configure
echo 'A taller settlement with more frequent maintenance decks' | OLLAMA_MODEL=your-installed-model npm run --silent configure -- --prompt
```

The JSON path was tested locally. No model weights are bundled and Ollama was unavailable here. Regenerate, capture the same views and compare them after changing parameters. This integration adjusts supported settings, so new architectural systems still require generator code.

## Rebuilding assets

The optimized assets are included under [public/assets](public/assets/). See [asset credits](ASSET_LICENSES.md) and [the upstream checksum manifest](references/assets.json). The commands below are optional.

```sh
npm run assets
npm run bake
```

The first command requires curl and network access on a fresh cache. It downloads Poly Haven source files to .sources, validates MD5 digests, multiplies AO into albedo, packs normal XY and roughness, and encodes mipmapped KTX2 arrays with Basis Universal. The supplied encoder was tested on Linux x64 with SSE4.1. Set BASISU to a compatible executable on other platforms. glTF Transform welds, simplifies and compresses prop geometry with Meshopt. WebP color maps are resized to at most 512 px. The separate prop materials use simplified roughness and drop secondary textures.

The second command requires Blender on PATH. Tested with Blender 4.3.2, it creates a parametric arcade bay, uses Geometry Nodes for the overhead conduit bank and bakes direct and indirect diffuse light with Cycles. The gallery shader combines the reusable bake with lighting from the shaft and local fixtures.

## Optional Atlas and Spark workflow

Start the dev server, then run `npm run atlas`. It exports a local reference frame, an inverted logarithmic depth PNG and camera intrinsics and pose to .local/atlas. Default view 7 looks from the bridge toward the level marker. Set VIEW to a different one-based camera number. See the [example depth export](references/atlas-example/). The depth pass uses the live geometric scene and excludes transparent effects and labels. The range is 0.1–160 m with a right-up-back pose.

No upload occurs in the export step. The separate command `npm run atlas -- --submit-paid` **uploads depth and camera data and can spend Atlas credits**. It requires a private WLT_API_KEY in the calling shell. Use PROMPT to override the caption. The client stores a request-specific idempotency key and operation identifier. Resume an interrupted poll with `npm run atlas -- --resume`. No credentials are placed in browser assets. Only the local export was tested. Review [current Atlas pricing and API details](https://docs.atlas.worldlabs.ai/quickstart) before using it.

For an independently licensed, aligned SPZ, place it in public/assets/splats, then open `/?splat=filename.spz` in development or rebuild. The optional Spark import anchors Y-up metric scan coordinates on the primary bridge axis, 1 m in front of the starting gallery wall. A scan is visual only. Reconstruction, multiview consistency review and alignment remain external. No trained splats or paid imagery are included.

## Tests and captures

With the dev server running, execute the following in a second terminal. Playwright uses /usr/bin/chromium when available. Set CHROME for a different binary or install the managed Chromium browser with `npx playwright install chromium`. Set BASE to a production preview URL ending in a slash to test that build.

```sh
npm test
npm run transfer
npm run test:stair
npm run ui
WIDTH=1440 HEIGHT=844 npm run shots
WIDTH=960 HEIGHT=540 npm run bench
```

The navigation script verifies barrier collision, solid end walls in all three districts, a bridge crossing, full ascent and descent, jumping and flight. The stair test checks both helices at three radii in each direction. The transfer test climbs from the rear landing on 42 to 39. It assumes at least three levels above the start. The UI test exercises the normal runtime in desktop and emulated touch viewports. The camera runner freezes animation for repeatability, awaits the model pack and writes JPEGs of actual WebGL output. Pass zero-based view indices after `--` to capture a subset. The test URL flag `?qa=1` disables the real-time loop. Add `&hud=1` for interface captures. For Firefox, install the Playwright Firefox build and run `npm run firefox`. Use VIRTUAL_X=1 with a valid DISPLAY if headless Firefox cannot create a WebGL2 context.

See [rendered views](screenshots/), [measurements and limits](PERFORMANCE.md), [research](references/README.md), and [the progress log](PROGRESS.md).
