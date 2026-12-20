# Photographic review

> This review documents [the earlier build](https://github.com/donfour/silo/tree/c3b7238). The current [exterior views](../screenshots/README.md) omit people and interiors. View 14 is now called Bridge Elevation.

## Scope and evidence

The two Apple publicity photographs linked in [camera studies](studies.md) establish appearance. In the first, the axes of the columns converge near 53% of image width and 18% of height. The second has a foreground column lamp near 7% of width, bridge rails at about 70–85% of height, and windows and columns that give three distinct depth planes. These are approximate image observations. There is no calibrated lens, matching depth, shared camera track, physical survey, exposure metadata, HDR bracket, illumination probe or lighting plan. Only the two composition views have photographic targets. The other views test continuity and artistic extrapolation.

Two views of different structures provide inadequate coverage for multiview triangulation or training a generalizable Gaussian radiance field. A projection breaks at disocclusions and bakes lamp light and grime into the same color map. Even the largest useful areas of the reference photographs are dark, lit obliquely and lack any independent roughness or normal data. We kept licensed scans and the original parametric mesh, and used the photographs to set proportions, color, depth and the distribution of repeated features. No show stills are used in the application.

## Initial critique

| Aspect | Current render compared with the photographs |
| --- | --- |
| Perspective | The first axis is too centered. The right edge of the bridge meets the stair too early and the highest flight reads as a flat landing. |
| Layout and proportions | In the second view the colonnade lacks the double-height rhythm of the walls behind the people. Regular vertical openings leave little negative space. |
| Geometry | Polygonal light drums and square strip ends break the illusion at silhouette scale. The flat bridge deck lacks the deep, rounded pockets visible underneath the real span. |
| Placement | Big signs, identical open bays and bright doorways compete with the staircase. Heads have similar heights and background clothing is too alike. |
| Direct and indirect lighting | Warm footlights in the initial stair revision improved step visibility but pulled the whole staircase out of the cold well. Illumination stops in a diagonal line on the drum. There is little spill at the outer rim. |
| Shadows | Deck contacts appear drawn onto the materials. Corners and the gap below the parapet have insufficient ambient occlusion. Lamp spacing is evident in the geometry but often absent in the reflected light. |
| Materials | Treads and nosings have the same directional staining as walls. Painted pipes and rail caps have overly constant roughness. |
| Scale and sampling | Projecting each curved wall fragment onto its local tangent resets texture patterns. Thin metal edges and the distant rings alias. |
| Reflection and transmission | Glazing reads as a flat grid. Surface highlights do not consistently reflect the annular light field. |
| Exposure and color | The ground-level camera is too bright in the stair region despite reasonable whole-frame brightness. The brown overhead view has low separation between decks. |
| Detail | Unsupported light strips, large flat cabinets, blocky door frames and shelving stand out in the extra views. Service plumbing repeats uniformly. |
| Depth | The darkest overhead recesses fade into uniform haze. Several distant rows are visible as square-edged geometry with abrupt changes in density. |
| Imperfections | Uniform vertical drip masks dominate. The photographs show deposits mainly at frame joints, irregular mortar and wear where people touch the fixtures. |

## Iterations

Each row records five priorities identified on inspection of the preceding render. The numerical measurements compare unaltered browser output against the references at 768 × 384 on 8 × 8 tiles. Heatmaps display absolute luma difference from dark blue through orange to pale yellow. SSIM is sensitive to displacement and exposure and cannot establish photographic realism.

| Pass | Five issues that drove the pass | Assessment |
| --- | --- | --- |
| 1 | Centering in the shaft, bridge height, orange treads, abrupt lamp falloff, repeated rust | Cooler illumination and the new camera marks improved agreement on both views. The upper well still exposed the column polygons. |
| 2 | Column diameter, luminous collar thickness, square ceiling strips, solid bridge undersides, inner stair snag | Built recessed undersides and a continuous Rapier ramp. The first casting used an incompatible UV range for a rim highlight. The HDR buffer overflowed and bloom spread black tiles over the shot. Isolated the new mesh, changed its material and bounded the rim term. Re-rendered and discarded the failed build. The alternate camera sacrificed some of the earlier alignment. |
| 3 | Flat glass, box frames, redundant numbering, empty bays, uneven collar supports | Added deep frames and view-dependent glazing, vertically stacked windows, fewer signs and more varied occupancy. The bridge image gained depth. The landing and room illumination were still too uniform. |
| 4 | Underlit lamp collars, cool shaft haze, room light discontinuities, dark service floor, missing indirect color | Evaluated 24 framing variants. Added nearest-collar irradiance in the well, room light probes and overlapping local lights. The apartment ceiling and industrial floor changed substantially. The rolled upward view scored worse and showed more of the central wall, so we reverted that pose. |
| 5 | Polygonal wheels, blank plumbing, simple fan, plain rug, specular uniformity | Added valve hubs, analog test points, a guard, worklight hardware, textile detail, domestic fittings and variable metal roughness. Kept the unrolled overhead lens. |
| 6 | Uneven stair shadows, jagged rails, plain riser panels, polygonal instruments, excessive hidden geometry in rooms | Added higher sampling on Max, revised contact occlusion and lamp end caps, improved vent slats, and culled hidden galleries only while the camera sits completely behind a closed room door. The apartment and workshop retain the current floor. |
| 7 | Missing joints between castings, uniform drip marks, painted rail specularity, small wayfinding details, alignment at the bridge edge | Added concrete aggregate and saw cuts, localized mineral deposits, reflected highlights and framed landing plates. The wider bridge lens reduced the foreground occlusion too far. |
| 8 | Flat dust and glows, weak glass light, excessive halo, foreground occlusion, blocked residential shadows | Replaced particles that faced the camera with fixed spatial volumes. Reduced bloom, revised the shadow fill and restored the closer bridge view. Both shots came close in average luma. The upper well still needed more separation between decks. |
| 9 | Thick rings, oversized ribs, dim slab lips, even reflected illumination, overlapping foreground stair edges | Shortened the lower diffusers and their housings, adjusted the grazing light and lowered the overhead camera. The initial lighting test suffered a singularity when a local value shadowed a uniform. Repaired it and added a test against black tiles. The corrected version still pushed shaft luma to 28.04. |
| 10 | Bright gallery edges, excessive haze at the outer wall, dim joints, bridge framing, bright strip lights | Reduced the rim response and tried a wider field of view from nearer the core. That brought the mean back to 24.61 but left prominent repeated lights at the top of the frame. |
| 11 | Lens choice, visible underside of first flight, light penetration, overly even gallery bands, dark central coping at distance | Reused the best scoring early pose to separate lens effects from the new lighting. The upper wall took up too much space and SSIM fell. The rim details read more clearly. |
| 12 | Overly broad lens, excessive size of the central wall, dense distant strips, brightness of the outer rim, stepping between distant parapets | Returned the shaft camera to 60° with a small roll, attenuated the distant strip lights, and balanced concrete rim highlights in the two shader paths. This kept the bridge study, clearer service fittings and shadow detail while reducing the error in the shaft image compared with the prior three passes. |

## How to read the results

The baseline is the first fresh pair of captures after the whole-environment brief. It includes preliminary changes to the stair hardware. The separately supplied comparison viewer also offers the previous release. The two stills are credited in [the camera table](studies.md). The live engine has no access to those photographs. The camera coordinates were chosen by visual inspection of converging columns, salient lamps, bridge intersections, a simple fit of projected points and trial views. Neither lens is a recovered production camera. The off-axis framing uses physical camera motion and roll. No rendered frame was warped to improve image agreement.

The [measurement series](metrics.json) and difference maps use display-referred luma, computed as 0.2126 R + 0.7152 G + 0.0722 B after a common resize. Lower absolute error and higher SSIM indicate closer pixel correspondence. SSIM here uses non-overlapping tiles, with constants 6.5025 and 58.5225 on the 8-bit scale. The two photographs and the new geometry have differences in perspective and topology, so pixel metrics penalize plausible changes as well. There is no LPIPS measurement or calibrated physical illuminance estimate.

| View | Reference mean | Initial mean | Final mean | Initial → final MAE | Initial → final SSIM |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Shaft Lights](https://github.com/donfour/silo/blob/c3b7238/screenshots/13.jpg) · [heatmap](error-13.png) | 24.27 | 23.98 | 23.30 | 17.40 → 16.01 | 0.5029 → 0.5040 |
| [Shift Change](https://github.com/donfour/silo/blob/c3b7238/screenshots/14.jpg) · [heatmap](error-14.png) | 40.79 | 45.21 | 40.92 | 17.73 → 14.33 | 0.5345 → 0.5835 |

The overhead photograph shows a series of broad curved junctions. The two routes in Deepwell meet the galleries at different intervals, producing different junction positions, a more prominent core and a regular lattice of lamps. The final shaft remains a little dark. Pass 1 scored higher on that image alone at 0.5272 SSIM. Its flatter bridge undersides, uniform window frames, stair collision issue and lack of interior bounce made it weaker in motion and up close. The final choice prioritizes navigability and multi-angle consistency. Shift Change comes closer in color and placement. Its nearest lamp is still too broad, the bridge and parapet shapes differ, and the people and repeated bays are visibly synthetic.

## Rendering choices

Scanned surfaces remain in the two local KTX2 arrays. Repeating material details are broken up by orientation, casting seams, height, floor-dependent offsets, occupancy, wear and variable roughness. Handrails, tread edges, frame returns, pipe couplers, gauge housings, guards and lantern ribs have geometric profiles. The glass shader approximates reflections. It cannot show the interior of every apartment. The landing numbers, door controls and panels are original to Deepwell.

The room solver in [bounce.mjs](https://github.com/donfour/silo/blob/c3b7238/scripts/assets/bounce.mjs) subdivides each envelope into diffuse patches, computes three reflections and integrates the result on two 14 × 10 × 28 grids. A square-root encoding preserves shadow detail in the small packed volume. Shaders reconstruct indirect color using trilinear filtering and add direct fixture light and contact shadows. Movable furniture does not participate in this bake. The arcade uses the original Cycles bake, while the shaft uses analytic illumination, scattering and occlusion. Airborne dust and glow use instanced volumes with intensity evaluated from each ray's distance from the volume center. These approximations allow the player to leave either study position. The HDR post chain uses half-float color where available, contact shading, restrained bloom, ACES filmic tone mapping, lens filtering at High and above, FXAA and display output.

Max keeps the drawing buffer at 1.5 times the CSS width and height, including in motion. It requests 8× anisotropic filtering where supported. High reduces resolution on slower devices. Neither preset recovers the off-camera set, production lights or lens response. The twelve other views show original interpretations of habitable rooms, utility spaces and the routes between them.

## Reproduce the review

Serve the included build on port 4173 from the project root as described in [the README](../README.md). In a second terminal with a WebGL2-enabled display and Playwright Firefox installed, run

```sh
npx playwright install firefox
BASE=http://127.0.0.1:4173/ MAX=1 WIDTH=1920 VIEWS=13,14,4,9,1,2,3,5,6,7,8,10,11,12 OUT=.local/next npm run fidelity
node tests/compare.mjs .local/next screenshots /path/to/shaft.jpg /path/to/bridge.jpg
```

The second command accepts your reference files separately. It writes a four-column comparison, two heatmaps and a JSON report in the first path. The columns show the still, previous render, current render and absolute luma error. The capture script also checks dimensions, browser errors, contrast and the fraction of near-black tiles at the default exposure. The two failed lighting experiments are excluded from the numbered comparisons.
