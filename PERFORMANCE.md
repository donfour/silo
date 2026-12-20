# Deepwell validation

## Test environment

The production Vite preview ran on Linux x64. The host identified itself as an AMD EPYC 9V74 with a four-core container quota and 16 GiB of RAM. No graphics device was exposed. Playwright drove Chromium 156.0.8078.79 through ANGLE and Vulkan SwiftShader. Firefox 162.0.1 also rendered the opening scene through a software-backed virtual X display. Firefox without a display could not create a WebGL2 context. The installed environment lacked the system libraries for a WebKit run. Touch controls were exercised in a 390 × 844 Chromium emulation. No physical phone, Safari or hardware GPU benchmark was available.

## Results

The [final benchmark](references/fidelity-performance.json) measures three frames per preset in the central atrium at a 960 × 540 CSS viewport. Each sample turns the camera, advances the player, renders all passes and reads a pixel to include GPU completion or software rasterization. The browser reported 8.17 MB transferred and 11.85 MB decoded, including the asynchronously loaded GLBs. Spark loads separately on demand. The [previous release](references/revised-performance.json) and [initial benchmark](references/performance.json) used earlier geometry.

| Preset | Drawing buffer | FPS | Draw calls | Triangles | Frame time | CPU movement | CPU draw submission |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| High | 960 × 540 | 0.20 | 139 | 898,599 | 5,117.90 ms | 5.87 ms | 6.97 ms |
| Balanced | 960 × 540 | 0.19 | 138 | 898,598 | 5,253.37 ms | 2.47 ms | 2.70 ms |
| Low | 748 × 421 | 1.55 | 91 | 344,326 | 646.80 ms | 1.03 ms | 2.53 ms |
| Max | 1440 × 810 | 0.09 | 139 | 898,599 | 11,083.23 ms | 0.93 ms | 1.67 ms |
| High during software-rendered motion | 560 × 315 | 1.40 | 137 | 898,591 | 712.23 ms | 1.17 ms | 7.27 ms |

**The software renderer missed the frame-rate targets. Performance on a physical GPU remains unverified.** The short runs on a shared CPU provide rough estimates. The full shader is expensive in software, particularly with the higher resolution and filtering of Max. For Low, Balanced and High the app detects software rendering and uses a simpler surface shader and smaller drawing buffer during movement. It skips idle redraws. The 24 fps camera study was captured one frame at a time, independently of live performance.

The [fourteen-camera sweep](references/capture-stats.txt) used Firefox at 1920 × 960 for all Max views. Each view submitted 26–161 draw calls and 178,596–905,221 triangles including screen passes. Shaft Lights used 160 calls and 888,158 triangles. Shift Change used 103 calls and 732,876 triangles. The apartment and pump room used 247,768 and 235,840 triangles, respectively. Fully closed interiors cull the other floors at render time. These counts exclude shadow cache construction, shader compilation and preloading.

[Movement and UI checks](references/traversal.txt) cover the apartment door, barrier collision, jumping, flight, the full rear transfer and the two stair routes. Ascending and descending at three radii on each helix produced no loss of ground contact in twelve runs. These tests ran before the last diffuser and shader refinements, which left the walker and its collision geometry unchanged. Desktop and emulated touch interaction passed.

For measurements on a computer with a GPU, run the production preview and use the following in a second shell. Confirm the actual renderer name in the report since some headless installations still choose software. The in-app performance monitor uses normal frame scheduling and adaptive resolution.

```sh
BASE=http://localhost:4173/ GPU=1 FRAMES=120 WIDTH=1920 HEIGHT=1080 REPORT=references/device.json npm run bench
```

## Known limits

- The world is an authored procedural environment with an explorable route through all 120 levels. Each gallery has a single accessible interior at the bridge. Private apartment fronts, background windows and outer structural voids are scenic. Residential, canteen and service layouts repeat. Background residents have a few idle movements. There is no crowd routing or simulated utility operation.
- The five near levels contain detailed structural meshes. The current level receives the closest fittings and scanned props. Some trim, props and lighting can visibly change at streaming transitions. Beyond the distant tier, atmospheric color replaces geometry. A change in floor or preset rebuilds batches and colliders synchronously, which can cause a brief stall.
- Most lighting uses analytical approximations. The bay bake, room irradiance grids, interior depth map, screen-space shading and contact decals only approximate global illumination. Fog, translucent windows and steam have no true volumetric transport. The glass does not reveal a modeled room behind each window. Metallic reflections use approximations. Occasional intersections, material seams and aliasing remain visible at grazing angles and on fine rails.
- The capsule and simplified collision volumes cover major obstacles. Fine cables and decorative objects are visual only. Flight intentionally ignores collisions. The tests do not exhaust every possible route or configuration.
- The optional integrations are separate from the playable build. Live Atlas, Ollama model inference, multiview reconstruction and external SPZ alignment have not been verified. The project contains no paid requests, credentials or trained reconstruction. Cinematic quality is the design goal, with further work needed for production photorealism and hardware performance validation.
