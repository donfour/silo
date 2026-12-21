# Silo performance

## Silo cold loads

Measured the production build at `a4960b7` and the optimized build with `npm run test:startup`. Two fresh page contexts per profile, HTTP cache disabled, 20 Mbps shared downstream and 90 ms simulated latency. The clock runs from navigation start through the first successful draw and WebGL error check. The PNG capture and title fade happen after that timestamp. Request counts and compressed response bodies exclude the HTML document. The loopback server mimics the file types GitHub Pages served with gzip when tested. An actual CDN, device, connection and shader cache can change these results.

| Best profile | Before, seconds | After, seconds | Mean reduction | Download before → after |
| --- | --- | --- | ---: | --- |
| iPhone profile with ASTC | 37.07, 33.85 | 23.14, 23.07 | 34.9% | 44.83 → 36.35 MB |
| Desktop | 27.91, 27.84 | 20.73, 20.60 | 25.9% | 35.09 → 33.44 MB |
| iPhone profile with WebP | 23.37, 22.03 | 17.03, 14.98 | 29.5% | 23.97 → 22.32 MB |

Playwright drove Chromium 156.0.8078.79 on Linux with ANGLE and Mesa software graphics. The AMD EPYC 9V74 host had a four-core quota and 16 GiB RAM. The iPhone user agent selected the 1280 × 640 mobile path. The desktop timing used the existing software cap of 960 × 480. No physical iPhone or Apple GPU was available.

All three profiles went from 41 to 23 resource requests. Vite now packages the 18 smaller WebPs for each device into a single file. The client separates these into the same WebP images before decode. It also reverses a lossless byte rearrangement and gzip compression on the ASTC layers, lighting volume and color lookup table. The render settings, shader sources and visual inputs are unchanged.

One mesh request starts before WebGL initialization. A separate HTML preload led to a duplicate transfer in WebKit, so the application uses that single request for both progress and data. The renderer starts shader compilation alongside transfers and uses parallel shader completion checks when supported. Large material downloads follow upload order with two queued on phones and five on desktop. The lighting files start as the mesh becomes available. Starting them all earlier slowed the mesh request in an intermediate test. Phone texture uploads still proceed one at a time.

The optimized first-frame PNGs matched the corresponding baseline bytes on both runs for all three profiles. `tests/delivery.mjs` also verifies the decoded transfer packs independently of the image comparison. A separate full desktop image check overrode the software resolution cap. The 1920 × 960 opening frame matched the previous build byte for byte. The first three successive temporal frames on the phone path were also identical when compared by frame number. Use the [reproduction instructions](README.md#loading-speed) for future changes.

## Deepwell validation archive

These measurements predate the walking-only release. The benchmark controls and experimental routes have been retired. See the [current test instructions](README.md#run-locally).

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

## Cinematic+ performance pass

The visual baseline is [cinematic-helix-v1](https://github.com/donfour/silo/tree/cinematic-helix-v1) at `d0e37b6`. The optimized build keeps the reviewed staircase, lighting, camera positions, detail distances, material maps and postprocessing. See the [capture hashes, counters and timing samples](references/cinematic-performance.json).

### Hardware baseline

The user reported these results from **Test all views** on Apple GPU at 1600 × 800 with 4× MSAA and 150 moving frames per camera. The device model and browser version are unknown. The middle time in the viewer is the median. FPS comes from mean frame time.

| Camera | FPS | Median ms | p95 ms |
| --- | ---: | ---: | ---: |
| East 42 | 34.0 | 29.0 | 31.0 |
| Gallery | 28.0 | 36.0 | 39.0 |
| Shaft | 23.7 | 42.0 | 45.0 |
| Crossing | 37.4 | 27.0 | 30.0 |
| Deep shaft | 20.2 | 49.0 | 53.0 |

### Rendering changes and costs

- WebGL2 transform feedback evaluates the existing GLSL deformation once for the ordinary staircase, two passing bay widths and two galleries. The cache reuses the same vertex buffers across levels and across index sets. Only the widened sections store adjusted normals. Access to the original coordinates for texture mapping and baked lighting is unchanged.
- Index ranges are subdivided in their original order into groups of up to 384 triangles. Each group uses the bounds of its transformed vertices. The view test allows for the temporal offsets. Accessory bounds also include the rail and concrete offsets. Contiguous ranges and short gaps merge into a single draw. No depth approximation, occluder proxy, face removal or timed visibility reuse is involved.
- Browsers with `WEBGL_multi_draw` submit multiple visible spans in one API call. On other devices, the renderer merges larger gaps and issues ordinary indexed draws. The latter can increase draw counts. Fully rejected submissions skip shader state and vertex array changes. An unavailable cache entry falls back to the original vertex math.
- Geometry buffer allocation grows from 49,724,816 to 63,830,376 bytes. The extra 14.1 MB is generated locally. Setup includes five buffer readbacks to construct the bounds and additional CPU memory for group metadata. There is no per-frame readback for visibility. The interactive benchmark uses synchronization at the boundaries, whereas the offline timing check synchronizes each frame.

### Visual parity and submitted work

Chromium 156.0.8078.79 on Debian 13 used ANGLE and Mesa llvmpipe (LLVM 19.1.7), AMD EPYC 9V74, four CPU cores available, software WebGL2. The table uses the fixed marks at 1920 × 960, 4× MSAA, two temporal samples. Calls count WebGL geometry submissions, counting a multi-draw as one API call. A single call may still execute many spans on the driver. Timings for screenshot encoding are excluded.

| Camera | Baseline triangles | Current triangles | Reduction | Geometry calls |
| --- | ---: | ---: | ---: | ---: |
| East 42 | 1,684,704 | 1,029,809 | 38.9% | 97 → 83 |
| Gallery | 2,130,681 | 1,445,516 | 32.2% | 108 → 96 |
| Shaft | 3,429,271 | 2,693,487 | 21.5% | 355 → 343 |
| Crossing | 1,427,382 | 860,417 | 39.7% | 86 → 71 |
| Deep shaft | 3,667,850 | 2,931,129 | 20.1% | 399 → 385 |

The five fixed views submitted 8,960,358 triangles in total, down 27.4% from 12,339,888. All five PNG files matched the tagged build byte for byte. These counts describe geometry work. Frame time also depends on rasterization, texture access, shader execution, MSAA resolve and postprocessing.

With multi-draw forced off, three walking views at 640 × 320 and one temporal sample also matched the uncached path exactly. At the stair, bridge rail and lower landing, calls increased from 70, 37 and 79 to 119, 77 and 147 respectively. This tradeoff needs hardware measurement on browsers lacking the extension.

Three independent blind reviews of the new Crossing and Deep shaft stills found no obvious holes or clipping. All six choices identified the production still correctly. The existing differences in fixture variation, bridge junctions and far lighting remain visible. This pass makes no change to those artistic choices.

### Timing diagnostic

The two shaft cameras ran with 4× MSAA at 480 × 240. Each run used the same moving poses, three warm-up frames and five measured frames. The test synchronizes with WebGL after each draw and excludes PNG encoding. Both shaft runs used the software renderer without another capture job rendering during the timed frames.

| Camera | Moving triangles, mean | Calls, mean | Submission, mean ms | Frame, mean ms | Frame, median ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Deep shaft | 3,687,568 → 2,954,858 | 398 → 385 | 8.46 → 14.84 | 7,957 → 7,990 | 7,674 → 7,281 |
| Shaft | 3,440,682 → 2,683,671 | 355 → 345 | 6.84 → 6.44 | 5,855 → 6,106 | 5,993 → 5,985 |

The Deep shaft median fell 5.1% and the Shaft median changed less than 0.2%. Mean frame times increased 0.4% and 4.3% respectively. This short software test establishes no consistent speedup. CPU scheduling and driver queuing affect both timings. See the subsequent M3 Pro measurements below. A controlled comparison still requires the same hardware and browser for both builds.

### MacBook Pro measurements after the performance pass

The user ran Cinematic+ at 1600 × 800, 4× MSAA and 150 frames per view on an Apple M3 Pro using ANGLE Metal. The earlier measurements identify only an Apple GPU, so the two sets cannot establish a speedup on one device. The browser frame interval and GPU query cover different work and can overlap.

| View | FPS | Median ms | p95 ms | GPU median ms |
| --- | ---: | ---: | ---: | ---: |
| East 42 | 73.0 | 13.5 | 15.0 | 22.6 |
| Gallery | 60.6 | 16.5 | 17.6 | 27.0 |
| Shaft | 57.3 | 17.3 | 18.8 | 28.7 |
| Crossing | 90.4 | 10.9 | 12.0 | 17.1 |
| Deep shaft | 52.1 | 19.1 | 20.4 | 32.2 |

The same M3 Pro ran a second test at **1920 × 960**, 4× MSAA, 150 frames per camera with the same ANGLE Metal renderer.

| View | FPS | Median ms | p95 ms | GPU median ms |
| --- | ---: | ---: | ---: | ---: |
| East 42 | 57.7 | 17.2 | 19.2 | 29.1 |
| Gallery | 48.5 | 20.5 | 22.6 | 34.6 |
| Shaft | 46.2 | 21.5 | 23.7 | 35.6 |
| Crossing | 71.6 | 13.8 | 15.4 | 22.0 |
| Deep shaft | 41.9 | 23.8 | 25.8 | 41.3 |

This resolution adds 44% more pixels. Across the same 750 measured frames, throughput fell from approximately 64.2 to 51.3 fps (harmonic means of the reported rates). The two runs used different resolutions. The comparison cannot isolate a version change.

The iPhone 17 completed a single 120-frame Ultra check at 60 fps, 17 ms median and 18 ms p95 at 1600 × 800 with 4× MSAA. The five-view Cinematic+ run reloaded before completion. Memory pressure is plausible. Identifying the cause would require a device termination log or a trace of Safari on the phone.

## Cinematic+ mobile memory

At 1600 × 800 with 4× MSAA the mobile ASTC path reduces estimated graphics allocations by about 68%. The viewer estimates texture storage including mipmaps, geometry buffers and offscreen attachments. These decimal MB figures exclude the browser canvas, compositor, CPU copies, temporary decodes, shader programs, driver overhead and alignment. A driver may also expand compressed data. Actual process memory and peak usage require device instrumentation.

| Profile | Textures MB | Geometry MB | Render targets MB | Total MB |
| --- | ---: | ---: | ---: | ---: |
| Original assets, also current desktop at the same settings | 705.2 | 63.8 | 89.0 | 858.0 |
| Mobile with ASTC | 120.8 | 63.8 | 89.0 | 273.6 |
| Mobile WebP fallback | 204.7 | 63.8 | 89.0 | 357.5 |
| iOS default, 1280 × 640 with TAA, ASTC | 120.8 | 63.8 | 17.6 | 202.3 |
| iOS default, 1280 × 640 with TAA, WebP | 204.7 | 63.8 | 17.6 | 286.1 |
| iOS recovery, 960 × 480 with TAA, ASTC | 120.8 | 63.8 | 9.9 | 194.5 |
| iOS recovery, 960 × 480 with TAA, WebP | 204.7 | 63.8 | 9.9 | 278.4 |

Phones share a 2048² color array between the two high quality material programs, use 1024² normals and 512² secondary maps, and upload the height field as a single channel. On supporting devices the two main arrays use native ASTC 4×4 with precomputed mipmaps. A rejected compressed array is released and replaced with compact WebPs. Uploads run one layer at a time. The desktop viewer keeps its original independent material stacks, including 4096² color maps and 2048² normals. All paths use the same source meshes, shader effects, lighting data, reflection probes and view distances. The iOS Cinematic+ profile selects simpler versions of distant geometry earlier. The mobile reduction is most visible on small markings and glass at close range.

### iOS benchmark changes

The iPhone 17 still reloaded during **Test all views** with the first mobile texture pack. No app code reloads the page during a test. Without an iOS termination log, graphics resets, process memory pressure and other browser failures remain possible. The texture estimate excludes temporary work for projected triangles on a tile-based GPU.

- Cinematic+ on iOS now starts at 1280 × 640 with temporal anti-aliasing. MSAA remains selectable. At the new default, offscreen attachments shrink from 89.0 MB to 17.6 MB. The staircase and galleries use less detailed meshes away from the current floor, keeping the full shaft depth. This also applies while navigating.
- The iOS benchmark waits for the previous GPU fence before submitting another frame. It avoids synchronous pixel reads at test boundaries. The other mobile profile retains its three-frame limit. All paths reuse the existing canvas and targets between views.
- On iOS, **Test all views** runs six warm-up frames followed by 60 measured frames per camera. It yields for 200 ms every 20 measured frames within a view and for 500 ms between views. The report includes GPU waits but excludes these scheduled pauses. The optional `&longTest` measures 150 frames per view with the same pacing. These are short-burst measurements. They do not predict sustained frame rates during continuous play. Desktop and Android keep the original 150-frame benchmark.
- During the test, the app writes the current view, settings and completed lines to session storage and local storage on the device. It ignores checkpoints older than ten minutes. Cancellation and success clear both stores. If a checkpoint survives a reload, controls show the previous results and a fresh test starts only on request. Browser storage may be unavailable or cleared. Explicit WebGL context loss also shows a recovery link.
- On iOS the automatic tuner caps Cinematic+ at 1280 pixels wide, or 960 after an interruption. Manual settings remain available. Higher resolutions and MSAA increase the workload.

The following are submitted triangles at each fixed camera using Playwright WebKit. The earlier mobile settings used 1600 × 800 and 4× MSAA. The revised settings use 1280 × 640 and TAA. They measure the two defaults together.

| View | First mobile profile | iOS profile | Decrease |
| --- | ---: | ---: | ---: |
| East 42 | 1,030,193 | 773,631 | 24.9% |
| Gallery | 1,445,804 | 713,790 | 50.6% |
| Shaft | 2,693,487 | 1,045,362 | 61.2% |
| Crossing | 860,417 | 332,847 | 61.3% |
| Deep shaft | 2,931,321 | 1,178,971 | 59.8% |

### Verification for the first mobile release (4ed5b17)

- All five Chromium desktop captures at 1920 × 960, 4× MSAA and two temporal samples matched the preceding release byte for byte, including the two shaft views. The comparison used ANGLE and Mesa llvmpipe on Linux.
- Playwright WebKit rendered all five mobile camera positions individually at 1600 × 800 with 4× MSAA and the two ASTC arrays. Three reviewers compared the Crossing and Deep shaft images against production stills. They distinguished the renders from the stills. The glass wear, bridge finishes and repeated shadow patterns remain visible limitations.
- After a rendered startup, the allocation test skipped raster commands for 150 steps in each of the five views. WebKit at 1600 × 800 and Chromium with forced WebP recovery at 1280 × 640 both kept one target set. Neither made extra canvas dimension writes or created additional tracked textures, buffers, framebuffers, renderbuffers or vertex arrays. Both reached three pending fences and finished with zero. Both showed the recovery link after forced WebGL context loss.
- These tests used software graphics and a mobile browser configuration. On the actual iPhone 17, the test still reloaded. A WebKit renderer string of “Apple GPU” under emulation does not identify the test computer's hardware.

### Verification for the iOS revision

The test computer uses Linux with software graphics. The iPhone viewport and browser profile exercise the iOS code path. They cannot reproduce an iPhone's process limits, Apple GPU driver or thermal behavior.

- Inspected all five WebKit views at 1280 × 640 with TAA. Three blind reviewers compared the first frames of Crossing and Deep shaft with the production stills. Each distinguished the render from the still in both pairs. None found a clear mesh hole or missing surface. Fine rail and lamp edges showed aliasing, and distant lights lost detail. The five-sample captures reduced jagged edges while stationary.
- The WebKit interruption test forced a reload during Gallery after a rendered startup and simulated loss of the tab's session storage. The viewer displayed the previous East 42 result and opened at 960 × 480. Tapping the progress button stopped the next test and cleared the marker. This test skipped raster commands during the sweep to isolate the recovery logic.
- The optional 150-frame mode passed all 750 allocation steps in WebKit. It skipped raster calls after startup, checked 35 intermediate checkpoints, held at most one GPU fence and retained a single set of render targets. A simulated context loss exposed the manual recovery link.
- The desktop Deep shaft capture at 1920 × 960, 4× MSAA and two temporal samples matched the previous release byte for byte under Chromium with Mesa llvmpipe.
- A complete Playwright WPE WebKit 2.55.1 run of build `5e761bb` rendered all 300 timed frames plus 30 warm-ups across the five cameras at 1280 × 640, using TAA and the two ASTC arrays. It completed all ten in-view checkpoints. The tracked resource creation count stayed at 431, canvas dimension writes at two and target builds at one. Pending fences peaked at one and ended at zero. The context remained active and both saved markers cleared. The recovery link also appeared when context loss was injected after the successful run. These counts do not measure process memory.
- On the public GitHub Pages build `8251d6a`, the desktop interaction test passed, including walking, camera motion, quality switching and returning to East 42. The mobile startup and allocation test verified the live assets and all five views with raster commands skipped after startup. Physical iPhone 17 stability remains unverified.
