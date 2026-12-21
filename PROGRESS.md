# Deepwell • work log

## Research and preparation
- Inspected design references and verified WebGL, physics, compression and optional generation APIs. The selected machine has four CPU cores available and lacks a graphics device. Browser captures will use software WebGL.
- Verified local copies against Poly Haven MD5 records. Prepared texture arrays and optimized props. No paid requests made.
- Target composition includes three distinct depth planes, legible paths, industrial wayfinding and isolated warm sources against the deep cool shaft.

## Work queue
- Implement and inspect the core, gallery and service bays. Check the walkable connections against the render.
- Verify district differences, furnishings, doors and movement.
- Iterate from automated camera sweeps, measure rendering and document limits.

## First 12-view pass
The staircase and gallery were readable from the central crossing. The flat had weak contact shadows. Fog exposed the end of the streaming volume and a service brace hung below the bridge. The first Cycles pass clipped most of the floor. Lowering the lamp power to 34 W retained the falloff.

## Lighting and camera work
Compared eight candidate eye positions and eliminated three too close to structural piers. Added screen-space contact occlusion, warm/cool falloff, depth-dependent shaft lighting and film response. Matched the far background to the vertical haze and anchored bridge braces to the riser and outer abutments. Inspected the new gallery, top, bottom, suite, stairs and service rooms.

## Traversal
An early simulation reached the next floor number but stuck against the square landing collider. Split the collision surface into narrower strips and strengthened the test to check the actual exit position. The capsule traversed from level 42 to 41 and back, stopped against the railing, passed through an opened door, jumped and used fly mode.

## Detail and optimization
Added cable bundles, service brackets, vent boxes, trailing plants, red pilot lights, wayfinding and deck fasteners. Revised the valve lighting and apartment furnishings after the subsequent camera sweep. Added cached fixture shadows and inspected the new bedroom-scale living space and the pipe gallery. The local export test produced inverted log depth with a matching camera and color image. No paid Atlas call or splat training was run.

First production measurements on the software renderer at 960 × 540 gave 0.64 FPS on high and 1.13 on low. Added a cheaper distance shader, reduced anisotropic sampling, removed unnecessary static redraws on software renderers and added a reduced cost motion mode.

## Delivery checks
- Added a cantilevered equipment deck, a commons canteen and guards at the terminal stair landings. Inspected the deck, including clearance between the cart and the bench.
- Production WebGL2 output was inspected in Chromium and Firefox. The Chromium desktop and touch-emulation UI tests passed, including pointer lock on desktop, sound, viewpoint selection, settings, floor travel and exit. A test waiting for a visible body element initially timed out because every child was positioned outside normal flow. The explicit viewport height and attachment check resolve that issue.
- The final twelve clean views passed the browser capture sweep and were inspected together. The production preview responded using the configured hostname on port 3000. Verified a valid and an invalid configuration patch. Account-backed Atlas calls, actual SPZ content and Ollama inference remain untested.
- Remaining production work includes physical GPU and mobile benchmarks, more authored floor plans, better shadow coverage outside rooms, populated public scenes, and further copy variation for plaques, repairs and private rooms. See PERFORMANCE.md.
- Rebuilt from a fresh offline npm install and compared the distribution byte for byte. Rebuilt the optimized maps and models against the cached acquisition set in that clean workspace. The npm encoder binary needed its executable bit restored, so the optimization script now handles that on Unix. The regenerated files matched the distributed versions.

## Recorded tour
- Staged eight timed WebGL2 camera moves and reviewed 640 × 360 probes covering the initial atrium, stairs, gallery, apartment door, pump station, service deck and shaft. Raised the maintenance deck viewpoint above the rail and reduced the last tilt to keep the shaft in frame.
- The production capture uses Firefox and the clean QA view at 1280 × 720. Camera steps are fixed at 1/24 second regardless of render time. The location titles and synthetic stereo audio are separate from the live experience. The scripts and reproduction notes are in `scripts/demo`.
- The final MP4 contains 720 distinct source frames, 30.00 seconds of H.264 video and a matching 48 kHz stereo AAC track. Completed an error-free full decode, inspected a 20-frame contact sheet from the export, tested playback in Chromium and verified nine seek positions. Audio measured −17.9 LUFS integrated and −3.8 dB true peak.

## Shaft and bridge studies
- Reviewed two Apple stills from the production design interview. Scouted both compositions and matched the radial direction, stair and bridge intersection, foreground occlusion and vanishing point by eye. Stored the two new live cameras in the selector and documented them in [the comparison notes](references/studies.md).
- Compared the original model with seven visual passes. Rebuilt the stairs as a double helix with curved concrete returns, added banded support drums and alternated open and enclosed galleries. Reduced the ambient glow, reworked the high and low detail shaders, added lens filtering, weathered the opal diffusers and lit the risers from the wall lights. Adjusted the starting angle after a column obscured the original view.
- Added original adult residents in work clothes with slight idle movement. They use separate collision boxes, with a clear through lane. They remain background figures and have no routing or dialogue.
- Re-ran main and service stair traversal. The initial railing assertion was tied to the starting viewpoint and looked into the new bridge opening. Anchored the test at its former physical location and rechecked the barrier. The service route passed a full turn between 42 and 39.
- Inspected all 14 renders from the production build. Verified the short motion study by decoding 192 frames and playing and seeking through the MP4 in Chromium. The two-angle comparison is a separate review document. No images from the show are served by the app.
- The rotating stair runs, light spacing and simplified people still differ from live-action photography. Further work includes mocap or articulated crowd movement, more varied furnishings and wear, off-screen shadow coverage and physical GPU measurements.
- Verified the desktop and touch controls and measured the revised build in Chromium. See [performance notes](PERFORMANCE.md) for the software-rendered results. Synced the optional capture depth pass to the resident animation clock for future recordings.

## Whole-environment review
- Initial close-ups of the staircase showed uneven contact and extremely dark risers. Added ferrules, a wall grip, rounded rail caps, housed guide lights and metal nosings. The reference review began with a fresh 1920 × 960 capture of this version and 1440 × 720 views of all twelve original cameras.
- Inspected both halves of each photograph against the new browser frames and produced per-round SSIM scores, error maps and contact sheets. The first five passes and a discarded shader regression are described in [the photographic review](references/fidelity.md).
- Replaced the overlapped box proxies with connected triangulated Rapier surfaces after the inner climbing test stalled. Three radial routes on each of the two stairs passed the climb and return tests.
- Modeled cast bridge pockets, ceiling strips, round window returns, recessed glazing, riser vents and mechanical instrumentation. Added room irradiance volumes and an analytic light model for the stairs and column collars. The photographs do not determine the layout of any private room.
- Completed passes 6 through 12. Inspected the two study cameras across all rounds and the final fourteen-camera sweep at 1920 × 960. Preserved the current and earlier browser frames separately. [Metrics](references/metrics.json) use the same image size and calculation for every round. Two broken shader trials were discarded and repeated. The new near-black tile test rejected both damaged views in the second incident and accepted the final fourteen images.
- Revised glass housings on mechanical levels, highlighted the gallery returns, reduced repeated distant light intensity and refined the camera marks. Screen-facing particle quads gave way to instanced dust and glow volumes. Updated both shader paths, Max quality settings, filtering, contact shading and hidden-room culling.
- Verified the navigation and interface suites during the review. All twelve stair traversals reached the correct level without losing ground contact. The transfer route reached level 39. A three-shot, 192-frame motion review checked lateral parallax, the stair climb and the lower well. Decoded the MP4, inspected the contact sheet, and checked playback and eight seeks in Chromium. The separate comparison viewer passed all camera, heatmap and pass selection tests.
- Remaining work requires matched multiview material for a more accurate reconstruction, better silhouettes and motion for residents, richer lighting away from the hero fixtures, architectural variety beyond the reusable interiors, and measurements on physical desktop and mobile graphics hardware.
- Ran the benchmark again with the final production build after rendering the video. [Results](PERFORMANCE.md) include the Max preset as well as the fallback used in software-rendered motion. All 192 unencoded movie frames were distinct and passed the image contrast and near-black tile checks.

## Exterior circulation only

- Removed the procedural people, their materials and animation, all three interior generators, the moving panels and their interaction UI, room lighting, and four room-specific model downloads. Closed the primary bridge bays on every floor with solid walls, district colors, level plates, vents and risers. Kept the open maintenance platforms, exterior furnishings and sealed façades.
- Reused views 7, 8, 11 and 12 for Gallery Landing, Mechanical Walk, Freight Stair and Lower Crossing. Updated the film paths, default depth export, asset manifest and controls. The previous [interior build](https://github.com/donfour/silo/tree/c3b7238) remains available in Git history.
- Inspected all fourteen 1920 × 960 WebGL views, the mobile and desktop layouts, the revised depth export and six frames from the two replacement tour paths. Navigation checks verified solid walls on levels 42, 62 and 92, both helices at three radii in each direction and the rear transfer from 42 to 39. Desktop pointer lock and emulated touch passed.
- Next work can focus on the exterior. The repeating wall bays, rail joints, transitions between detail levels and lighting at the outer galleries remain visible areas for refinement. Hardware GPU performance is unverified.

## East 42 · Photographic study

Continued from the side-chat Extreme revision f1de629. Preserved the original Ultra, Extreme and city links. No inhabitants, room scenes or sliding-door interiors have been added. The new high-fidelity route is `?photo`. The walking start is `?photo&ground`.

- Captured a baseline and inspected two reference pairs after each pass. Changed the comparison cameras, rebuilt the gallery inserts, relit the staircase in Cycles, added service risers and replaced the end of the visible shaft with an enclosed roof light.
- Connected the 120-course model to a walking controller. Checked the wall and rail limits, all 117 playable level transitions, radial crossings, the outer walkway, end stops, and mouse and keyboard control in Chromium.
- A test of the eighth pass caught the Gallery camera inside a new riser. Moved that mark inward. The ninth pass also changed the diffuser transmission and step lighting. See the [visual record](screenshots/photo/README.md) and [reproduction guide](scripts/photo/README.md).
- Outstanding visual work includes the shape of the bridge-to-helix transition, further breakup of the repeated service grilles and more accurate window depth. Accurate reconstruction would require corresponding views around the rear of the structure, calibrated optics and high-resolution surface reference. Hardware performance tuning is deferred by request.

The tenth pass added depth-dependent lens sampling, softened the longest corrosion streaks and retained highlights on the rail. Three final blind reviewers still selected the correct render in both pairs. The principal remaining differences are the spiral silhouette, repeated glazing assemblies, stair profiles and falloff around fixtures. The comparison files with TV stills are confined to the workspace.

## Cinematic+ · clockwise exterior survey

- Preserved Ultra as the entry point, Photo as a separate walk and the original city. Added a clockwise version with tapered bridge returns, a narrower collision corridor, cast nosings, returned service coffers, opaline housings and caged fixtures.
- Traced a 256-sample diffuse relight with up to 12 bounces in Cycles. Combined the denoised result with the existing contact map. Rebuilt the Blender export and lightmap in a separate directory and verified byte-identical files.
- Kept the two comparison frames private. Inspected the baseline and nine subsequent rounds, each with three fresh blind reviewers and independently randomized A/B pairs. Both views remained identifiable. The [review log](screenshots/cinematic/README.md) records all selections, confidence and image metrics. The gallery and the lower-level number plates were inspected separately.
- Checked both directions of the 117 playable floor transitions, the bridge limits, sign orientation, circuit variation and all eight geometry sections. Exercised WASD, comparison mode, flight, reset and mouse controls in Chromium. The software graphics benchmark is recorded in [performance notes](PERFORMANCE.md).
- Outstanding work includes the proportions of the primary spiral, the angular distribution and depth of the transfer bridges, reduced repetition across the gallery returns and a hardware GPU motion study. The original donor geometry and its radiance field constrain the current layout. Matching the full structure would require more views, dimensions and a corresponding new light transport solve.

## Helix study

Compared the deployed Cinematic+ build at `6d84c19` with two production stills. A trial 140° turn put a bridge across the view. The selected structure keeps the two interleaved 120° paths and their floor heights. The new mould narrows the central spans, reshapes the turns into two sizes of passing bay and moves the western lamp with its support arm. The public side now has a clear view past the service pipes. The walk controller uses the same dimensions and switches limits with the quality preset.

Tuned wall spill, step contact, pane deposits, the shadow under each return and the cool rim of the galleries. Checked the crossing against six landmarks, separate color patches and level lighting. The added measurement scripts work offline. The TV images stay outside the repository.

See the [review log](screenshots/helix/README.md) for render comparisons, blind votes and limitations. Future work includes recasting the slab undersides with longer, shallower recesses, baking light transfer against the new section and collecting overlapping calibrated views before attempting a tighter reconstruction. The [Apple GPU measurements](PERFORMANCE.md) describe the earlier version.

## Cinematic+ performance pass

Locked the reviewed helix, bridge and lighting at `cinematic-helix-v1` (`d0e37b6`). Captured a reference set before changing the render path. Deep shaft was the slowest Apple GPU view, with 49 ms median and 53 ms p95 across 150 moving frames.

The renderer now evaluates the existing GLSL mould once per section shape with WebGL2 transform feedback. The gallery and ordinary stair keep their original normals. Only the two widened stair sections store additional normals. All mesh LODs reuse these buffers. Small indexed groups have tighter bounds, with guard space for temporal sampling. The shader, detail distances, texture maps and sample counts retain the original visual settings.

The automated checks cover both submission paths, conservative clipping and navigation. Custom QA views now restore the named camera they borrow. See [performance notes](PERFORMANCE.md) for image parity, device measurements and remaining work.

## Cinematic+ mobile memory

Reduced mobile graphics storage with precomputed ASTC arrays, smaller WebP fallbacks, shared material layers, sequential uploads and single-channel relief. Added benchmark cancellation on touch, bounded GPU submissions and a lower-memory retry after an interruption. The phone default keeps the 1600 × 800 output and up to 4× MSAA. All five full-quality desktop regression images matched the previous release exactly.

See [memory accounting and QA](PERFORMANCE.md#cinematic-mobile-memory) for estimates and tests. The remaining hardware check is a full Cinematic+ **Test all views** on an iPhone 17. If the OS still terminates the tab, collect the last view, graphics line or recovery notice and the Safari termination log to distinguish memory pressure from a graphics reset.

## iPhone 17 follow-up

The first mobile texture revision still reloaded on the user's phone. Added iOS defaults for Cinematic+ at 1280 × 640 with TAA, reduced distant geometry, limited the benchmark to one outstanding GPU frame and split each camera into three 20-frame intervals. The optional long test keeps 150 frames per view. Completed results and the active camera are recoverable from browser storage after a reload. Desktop and Android keep their existing defaults.

The [verification notes](PERFORMANCE.md#verification-for-the-ios-revision) cover image checks, forced reload testing and remaining device limitations. The [M3 Pro data](PERFORMANCE.md#macbook-pro-measurements-after-the-performance-pass) now include the 1920 × 960 run. A full run on a physical iPhone 17 is still needed. If a reload persists, capture the interrupted camera, checkpoint and settings from the recovery screen.

## Shareable Cinematic+ walk

The root opens the East 42 bridge on Best. Low and Medium adjust the rendering cost while keeping the same scene and walker. Removed the alternate viewers, comparison page, camera presets, benchmark and flight controls. Old query bookmarks go to the root. Desktop users click once for pointer lock and press Esc to return to the controls. Phone users steer and look with independent touches.

The clean install, build, navigation, texture and quality checks passed. The unpacked architectural mesh export matched byte for byte after removing unused objects. Playwright verified pointer lock, rotation without dragging, walking, Escape, quality changes and simultaneous touch input in Chromium. Inspected the 1920 × 960 4× MSAA path on Mesa with the software resolution cap overridden for the test, plus portrait and landscape WebKit renders with a phone profile. The WebKit test used the fallback maps. A physical phone and Apple GPU were unavailable for this release check.

## Opening titles

Adopted the first interface study for the Silo walk. The SVG lettering, procedural paper and dust spiral fade away on the first successful frame. Graphics quality is behind the sliders. Touch hints retire on use. The desktop overlay disappears during mouse capture. Cinematic+ and the phone resource budgets are unchanged.

Inspected Chromium desktop and WebKit phone-profile captures of the title, East 42 and the quality menu. Tested reduced motion and keyboard, pointer-lock and simultaneous touch input. A fresh install regenerated all three title textures and reproduced the production build byte for byte. Physical iPhone testing remains outside this environment.

## Loading feedback

Added a percentage and thin progress bar beneath SILO. The build records the sizes of the available scene files. The browser counts only the files selected for the current device, with one shared weight per ASTC or WebP texture. A glint keeps moving between updates unless reduced motion is enabled. The last two points wait for the first successful draw. No timer holds back the walk.

Inspected a throttled WebKit phone profile during a 53-second load and verified the progress advanced through the first frame. Chromium desktop and mobile profiles passed progress, reduced motion and input checks. A simulated HTTP 503 replaced the bar with the retry prompt. These checks used software graphics and emulated phone profiles.

## Cold-load optimization

Compared three startup schedules against the published loading-meter build. Kept the staggered schedule with an early mesh request, parallel shader preparation, a small WebP pack per device, bounded texture requests and lighting transfers during mesh preparation. The new build restores the original texture and lighting bytes before upload. No art, material sampling, geometry, quality presets or navigation settings changed.

Two cold runs per profile on a shared 20 Mbps simulated link reduced mean start time by 34.9% on the ASTC phone profile, 25.9% on desktop and 29.5% on the phone WebP path. First-frame PNGs matched the previous release in all three profiles. See [measurements and limitations](PERFORMANCE.md#silo-cold-loads). A physical iPhone and a hardware GPU still need independent timing.

## Home screen app

Added a standalone manifest, iOS metadata and regular and maskable icons. A build-generated service worker caches the opening screen, reuses unchanged hashed assets across releases and stores only the graphics files selected by the device. Early downloads enter the same cache without another request.

On a local production build served under `/silo/`, Chromium accepted the manifest and launched the installed app with its windowed setting enabled. Desktop and mobile Chromium profiles reopened offline with the same first frame as the previous build. A phone-sized WebKit profile also opened online and offline. These software-rendered tests do not exercise the native iOS Share menu or device storage limits.

## Desktop mouse and key hints

When a browser denied pointer lock the hidden cursor stopped steering at the edge of the viewport. Reproduced this by moving the pointer above the window with capture denied. The fallback now continues turning at the edge, resets the pointer reference on re-entry and accepts a fresh click to retry capture. Esc closes Explore in either mode. The guide distinguishes individual keys from actions, and a small Esc reminder remains in the corner while exploring with a mouse.

Chromium passed native capture, denied capture at the top edge, recapture, movement, escape and simultaneous touch controls. The installed window also captured and released the mouse. Inspected the two desktop overlays and checked the guide for overflow from 320 to 1920 pixels wide. A page cannot confine the operating system cursor when the browser denies pointer lock.

## FPS mouse capture

Desktop Explore waits for the canvas to acquire native pointer lock. Camera rotation uses only relative movement during capture. Removed free-pointer turning at screen edges. The guide remains available while waiting or if the browser denies capture. Esc and browser-initiated unlock restore the controls. The OS chooses where the pointer reappears.

Verified in Chromium that the rendered camera keeps rotating with repeated input beyond the viewport, and that denied capture leaves the view direction unchanged. Exercised cancellation, a simulated permission prompt focus change, retry, Esc and browser-initiated unlock. Tested the service worker update from the prior release after closing the old window.
