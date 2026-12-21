# Deepwell validation

## Test environment

The production Vite preview ran on Linux x64. The host identified itself as an AMD EPYC 9V74 with a four-core container quota and 16 GiB of RAM. No graphics device was exposed. Playwright drove Chromium 156.0.8078.79 through ANGLE and Vulkan SwiftShader. Firefox 162.0.1 also rendered the opening scene through a software-backed virtual X display. Firefox without a display could not create a WebGL2 context. The installed environment lacked the system libraries for a WebKit run. Touch controls were exercised in a 390 × 844 Chromium emulation. No physical phone, Safari or hardware GPU benchmark was available.

## Exterior build

The [fourteen-camera sweep](references/capture-stats.txt) used Firefox at 1920 × 960 with Max quality. The renderer submitted 70–161 draw calls and 676,392–893,955 triangles per view including screen passes. From the same Central Atrium camera, the count dropped from 139 calls and 898,599 triangles to 121 calls and 797,892 triangles. These counts exclude compilation and preloading. They do not measure frame rate.

[Movement checks](references/traversal.txt) cover the end walls on 42, 62 and 92, rail collision, bridge crossing, jumping, flight, the rear transfer from 42 to 39 and both stair routes. All twelve stair runs maintained ground contact.

## Earlier build with interiors

The [previous benchmark](references/fidelity-performance.json) measures three frames per preset in the central atrium at a 960 × 540 CSS viewport. Each sample turns the camera, advances the player, renders all passes and reads a pixel to include GPU completion or software rasterization. The browser reported 8.17 MB transferred and 11.85 MB decoded, including the asynchronously loaded GLBs. Spark loads separately on demand. The [previous release](references/revised-performance.json) and [initial benchmark](references/performance.json) used earlier geometry.

| Preset | Drawing buffer | FPS | Draw calls | Triangles | Frame time | CPU movement | CPU draw submission |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| High | 960 × 540 | 0.20 | 139 | 898,599 | 5,117.90 ms | 5.87 ms | 6.97 ms |
| Balanced | 960 × 540 | 0.19 | 138 | 898,598 | 5,253.37 ms | 2.47 ms | 2.70 ms |
| Low | 748 × 421 | 1.55 | 91 | 344,326 | 646.80 ms | 1.03 ms | 2.53 ms |
| Max | 1440 × 810 | 0.09 | 139 | 898,599 | 11,083.23 ms | 0.93 ms | 1.67 ms |
| High during software-rendered motion | 560 × 315 | 1.40 | 137 | 898,591 | 712.23 ms | 1.17 ms | 7.27 ms |

**The software renderer missed the frame-rate targets. Performance on a physical GPU remains unverified.** The short runs on a shared CPU provide rough estimates. The full shader is expensive in software, particularly with the higher resolution and filtering of Max. For Low, Balanced and High the app detects software rendering and uses a simpler surface shader and smaller drawing buffer during movement. It skips idle redraws. The 24 fps camera study was captured one frame at a time, independently of live performance.

For measurements on a computer with a GPU, run the production preview and use the following in a second shell. Confirm the actual renderer name in the report since some headless installations still choose software. The in-app performance monitor uses normal frame scheduling and adaptive resolution.

```sh
BASE=http://localhost:4173/ GPU=1 FRAMES=120 WIDTH=1920 HEIGHT=1080 REPORT=references/device.json npm run bench
```

## Known limits

- The 120 levels share an exterior circulation system. Numbered façades, windows and the outer structural voids are scenic. Only the galleries, decks, bridges and stairs are walkable.
- The five near levels contain detailed structural meshes. The current level receives the closest fittings and scanned props. Some trim, props and lighting can visibly change at streaming transitions. Beyond the distant tier, atmospheric color replaces geometry. A change in floor or preset rebuilds batches and colliders synchronously, which can cause a brief stall.
- Most lighting uses analytical approximations. The bay bake, screen-space shading and contact decals only approximate global illumination. Fog, translucent windows and steam have no true volumetric transport. The glass does not reveal a modeled room behind each window. Metallic reflections use approximations. Occasional intersections, material seams and aliasing remain visible at grazing angles and on fine rails.
- The capsule and simplified collision volumes cover major obstacles. Fine cables and decorative objects are visual only. Flight intentionally ignores collisions. The tests do not exhaust every possible route or configuration.
- The optional integrations are separate from the playable build. Live Atlas, Ollama model inference, multiview reconstruction and external SPZ alignment have not been verified. The project contains no paid requests, credentials or trained reconstruction. Cinematic quality is the design goal, with further work needed for production photorealism and hardware performance validation.

## Cinematic+ quality study

This optional route prioritizes the image over frame time. The main cameras use the high-detail gallery for the nearest four levels on either side, additional castings, 24 air samples and the existing traced visibility and reflection passes. A dedicated desktop GPU is recommended. In particular, software WebGL cannot support smooth real-time walking at this quality.

The test computer reported Chromium 156.0.8078.79 on Debian 13, WebGL 2.0 via ANGLE and Mesa llvmpipe (LLVM 19.1.7), AMD EPYC 9V74 with a four-core quota and no hardware graphics acceleration. A short diagnostic on the seventh iteration, during concurrent captures, measured 0.15 fps at 640 × 320 with 4× MSAA across four measured frames after six warm-ups. It submitted about 1.45M triangles and 77 calls per frame, transferring 42.0 MB. This is an indication of CPU fallback cost. Desktop GPU and mobile frame rates remain unmeasured. Image capture times include synchronization and PNG encoding.

See [the capture commands](scripts/cinematic/README.md) to reproduce the camera tests or run the in-browser benchmark on a graphics device. Photo, Ultra, Extreme and the original city remain available.


## User measurement before the helix revision

Apple GPU, Cinematic+, 1600 × 800, 4× MSAA, 150 frames per camera. The device model and browser version were not supplied. These are the user's measurements of the earlier build. The current pass changes mesh placement and fragment shading and needs a fresh hardware run for a valid comparison.

| Camera | FPS | Mean ms | p95 ms |
| --- | ---: | ---: | ---: |
| East 42 | 34.3 | 29.0 | 31.0 |
| Gallery | 27.3 | 37.0 | 40.0 |
| Shaft | 24.4 | 41.0 | 43.0 |
| Crossing | 36.1 | 28.0 | 30.0 |
| Deep shaft | 22.7 | 44.0 | 46.0 |

## Helix revision capture workload

Chromium under Playwright reported `ANGLE (Mesa, llvmpipe (LLVM 19.1.7 256 bits), OpenGL ES 3.2)`. The five 1920 × 960 frames used 4× MSAA and two temporal samples. These are scene counters per submitted view. The software renderer shared CPU time with other captures, so elapsed screenshot times are omitted.

| Camera | Draws | Triangles |
| --- | ---: | ---: |
| East 42 | 97 | 1,684,704 |
| Gallery | 108 | 2,130,681 |
| Shaft | 355 | 3,429,271 |
| Crossing | 86 | 1,427,382 |
| Deep shaft | 399 | 3,667,850 |
