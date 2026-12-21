# Autonomous Photorealistic 3D Environment Generation

## Objective

Act as an autonomous team consisting of a senior AAA environment
artist, graphics engineer, cinematographer, Blender technical
director, architectural visualization specialist and technical
artist.

Build a fully explorable, photorealistic 3D environment inspired
by the monumental underground architecture of Apple TV+'s Silo.

The environment should run in a browser using WebGL2 and support
unrestricted first-person exploration.

The goal is to make someone looking at a screenshot question
whether they are looking at a photograph or a real-time render.

Prioritize photographic realism above everything else during
the visual development phase.

We will optimize performance after establishing visual quality.

You are responsible for implementation, asset acquisition,
rendering, visual inspection, iteration, testing and delivery.

Do not stop at a working prototype.

---

# 01. Reference material

Use the following production photographs as primary visual
references.

Reference A — Staircase and crossing

https://static0.polygonimages.com/wordpress/wp-content/uploads/chorus/uploads/chorus_asset/file/24631536/silo_stairs_apple_tv_above.jpg

Reference B — Looking upward through the shaft

https://static0.polygonimages.com/wordpress/wp-content/uploads/chorus/uploads/chorus_asset/file/24631533/silo_apple_tv_sci_fi_show_up_stairs.jpg

Production design interview

https://www.polygon.com/23710614/silo-apple-tv-staircase-design-show

Research additional architectural photography and production
design material before implementation.

Create an original architectural interpretation of the
underground settlement.

Use the photographs to establish visual targets for scale,
composition, lighting, materials and atmosphere.

Keep reference photographs outside the distributed application.

Do not use photographs as backgrounds, billboards or shortcuts
that break when the camera moves.

---

# 02. Working methodology

Work autonomously.

- Research current tools and techniques.
- Install appropriate open-source dependencies.
- Acquire properly licensed assets.
- Generate geometry using Blender Python.
- Write custom shaders where necessary.
- Run generation scripts.
- Launch the actual application.
- Capture real browser screenshots.
- Visually inspect every major iteration.
- Use independent AI reviewers.
- Implement corrections.
- Repeat.

Maintain a persistent development log containing decisions,
experiments, measurements, rejected approaches and outstanding
visual discrepancies.

Keep the application functional throughout development.

Never treat successful compilation as proof of visual quality.

Do not incur charges without authorization.

---

# 03. Technical architecture

Use the following stack as a starting point.

Geometry generation
- Blender 4.3 or later
- Blender Python API
- Procedural mesh generation
- Geometry Nodes where beneficial

Offline lighting
- Blender Cycles
- Open Image Denoise
- Python, NumPy, SciPy and Pillow
- Intel Embree for offline ray tracing

Browser rendering
- WebGL2
- JavaScript or TypeScript
- Vite
- Custom GLSL ES 3.0 shaders
- Meshoptimizer
- Texture arrays
- Multiple render targets

Testing
- Playwright
- Automated screenshot capture
- Image comparison scripts
- Independent blind AI reviews

Use Blender to generate detailed modular architecture and bake
lighting information.

Export optimized geometry, material data, lightmaps and lighting
volumes for a custom real-time WebGL2 renderer.

Retain control over the rendering pipeline, material response,
lighting calculations and postprocessing.

Evaluate photogrammetry and Gaussian splatting where appropriate.

Two photographs with limited overlap provide insufficient
information for reliable full-scene reconstruction. Use
physically modeled geometry for the architectural structure.

---

# 04. Reference analysis and camera matching

Before building detailed geometry, analyze both reference images.

Identify and document:

- Vanishing points
- Camera elevation
- Camera orientation and roll
- Estimated focal length
- Architectural proportions
- Staircase curvature
- Projected stair pitch
- Bridge width and thickness
- Relative column spacing
- Foreground occlusion
- Negative space
- Lighting distribution
- Shadow density
- Color temperature
- Atmospheric perspective
- Highlight and shadow exposure

Create annotated reference images identifying important
architectural landmarks.

Establish two fixed comparison cameras.

Use a 36 mm horizontal film gate and a 2:1 aspect ratio.

The following camera parameters are useful starting estimates
for the proposed architecture.

Coordinate system in meters, Z up.

Crossing camera

Position: [10.31, -10.42, 11.47]
Target: [10.64, -0.12, 4.33]
Focal length: 24.86 mm
Roll: -0.012 radians

Upward shaft camera

Position: [10.78, 6.37, -13.97]
Target: [0.67, 0.04, 11.89]
Focal length: 13.28 mm
Roll: -0.035 radians

These are estimated virtual camera parameters. Refine them
against the selected architecture.

For quantitative alignment, normalize the reference to a
580 × 290 measurement grid.

For the crossing view, mark the upper handrail at approximately:

[457, 25]
[424, 42]
[420, 62]
[439, 92]
[506, 124]
[573, 149]

Project the modeled handrail into the same image space.

Calculate the shortest distance between each reference landmark
and the projected 3D curve.

Use these measurements to refine the geometry, lens and camera.

Inspect the complete silhouette as well as individual landmarks.

Avoid overfitting a single camera at the expense of the
walkable environment.

---

# 05. Procedural architecture

Build a monumental cylindrical underground settlement.

Focus exclusively on the central staircase, transfer bridges,
structural shafts, exterior galleries and visible infrastructure.

Exclude people, apartment interiors and other playable rooms.

Use the following architectural starting parameters.

- 120 structural levels
- 4.94 m floor-to-floor height
- Approximately 4.35 m central core radius
- Approximately 6.82 m outer staircase radius
- Approximately 18–20 m gallery radius
- Two interleaved clockwise spiral staircases
- 120-degree angular advance per floor
- 28 individual risers per floor
- Approximately 2.4 m exterior bridge width
- Two opposing bridge connections
- Wider passing bays every third level
- Alternating passing bay dimensions
- Deterministic generation seed 48291

These dimensions are artistic reconstruction estimates.

Generate geometry with real thickness and realistic construction.

Include:

- Cast concrete structural cores
- Curved concrete staircase stringers
- Individually modeled terrazzo steps
- Rounded stair nosings
- Curved concrete bridge returns
- Recessed structural soffits
- Hollow service coffers
- Metal handrails
- Rail mounting shoes
- Structural bearings
- Recessed gallery windows
- Glazed door returns
- Concrete piers
- Service risers
- Exposed utility pipes
- Cable trays
- Structural expansion joints
- Industrial lighting assemblies
- Floor identification plates

Keep bridge junctions tangent to the staircase and gallery.

Avoid abrupt changes in curvature.

Preserve continuous normals through deformed architectural
sections.

Every visible structural component should have a plausible
construction and attachment method.

Pay particular attention to the underside of staircases and
bridges. These dominate the upward-looking compositions.

---

# 06. Geometry refinement

Work at three distinct scales.

MACRO

- Overall architecture
- Staircase radius
- Flight curvature
- Apparent pitch
- Relative bridge positions
- Column silhouettes
- Architectural density
- Vertical scale

MESO

- Window frames
- Lamp housings
- Recessed panels
- Concrete joints
- Stair profiles
- Bridge cavities
- Equipment brackets
- Handrail supports

MICRO

- Bolts
- Screws
- Washers
- Ferrules
- Gaskets
- Metal seams
- Raised lettering
- Protective rubber inserts
- Folded metal edges
- Small chips and repairs

Use bevels, chamfers and rounded profiles wherever highlights
would reveal the underlying construction.

Model details that affect silhouettes or visible parallax
as actual geometry.

Examples:

- Give each stair casting a projecting nose of approximately
  34 mm.
- Add recessed anti-slip strips and separately shaped risers.
- Create real fasteners along the stair edges.
- Model the lamp collars with ten independent glazed panes.
- Separate their glass, metal carriers, seals and securing rings.
- Add cages, brackets and backing screws to exposed fixtures.

Avoid perfectly sharp mathematical edges.

---

# 07. Eliminate obvious procedural repetition

Treat this as a settlement maintained over generations.

Every repeated component should have a stable identity and
a plausible maintenance history.

Use deterministic seeded variation based on:

- Floor index
- Angular position
- Structural bay
- Concrete pour
- Lighting circuit
- Individual fixture
- Individual glass pane
- Construction period

Vary:

- Concrete coloration
- Surface roughness
- Material age
- Window transmission
- Fixture brightness
- Lamp temperature
- Replacement panels
- Repair patterns
- Moisture accumulation
- Corrosion
- Handrail polish
- Maintenance equipment

Group variations logically.

Adjacent windows may share a replacement period.

Several lights may belong to the same electrical circuit.

A damaged gasket may produce a single long mineral streak.

A heavily used staircase develops two worn walking paths.

Most surfaces should show subtle ordinary wear. Reserve strong
damage for specific physically plausible locations.

Never use camera-relative randomization.

The same object must retain its appearance as the viewer moves.

---

# 08. Photorealistic materials

Acquire properly licensed scanned PBR materials.

Preferred sources:

https://polyhaven.com/
https://ambientcg.com/

Useful Poly Haven materials include:

- Concrete Wall 009
- Concrete Wall 006
- Concrete Wall 007
- Dirty Concrete
- Scuffed Cement
- Metal Plate 02
- Green Metal Rust

Use 4K source textures for important close-up surfaces.

Implement:

- Base color
- Normal maps
- Roughness
- Metalness
- Ambient occlusion
- Height information
- Reflectivity
- Material-specific surface response

Preserve physically plausible texture scale.

Use continuous cylindrical or world-space mapping on curved
architecture.

Avoid resetting texture coordinates at every modular section.

Combine several frequencies of surface detail.

Large-scale variation:
Concrete pours, moisture patterns, aging and repairs.

Medium-scale variation:
Joints, chipped paint, discoloration and mineral deposits.

Micro-scale variation:
Pores, fine scratches, dust, grain and roughness differences.

Add physically motivated wear:

- Polished handrail crowns
- Darkened stair corners
- Compressed dirt behind tread nosings
- Worn walking lanes
- Oxidation near metal joints
- Water deposits beneath leaking seals
- Efflorescence on damp concrete
- Dust on upward-facing surfaces

Implement height-field relief mapping on nearby surfaces.

Use ray-marched height sampling with intersection refinement.
Fade the displacement effect gradually into normal mapping
between approximately 4 and 10 meters.

Filter fine surface details according to their projected pixel
footprint to prevent shimmering.

---

# 09. Physically grounded lighting

Lighting is one of the highest priorities.

Reproduce a believable underground lighting environment with
deep cool shadows, localized warm practical fixtures, muted
industrial colors and occasional cooler fluorescent sources.

Avoid uniform ambient illumination.

Every visible light source must influence nearby geometry.

Use Blender Cycles to bake static indirect illumination.

Suggested final bake settings:

- 256 samples or higher
- 12 total light bounces
- 8 diffuse bounces
- 5 glossy bounces
- Open Image Denoise
- Linear floating-point intermediate data

Separate low-frequency bounced illumination from high-frequency
contact detail.

For example, combine a denoised 320 × 320 indirect illumination
pass with a 2048 × 2048 contact and cavity atlas.

Preserve fine geometry shading when adding indirect light.

Use additional analytic lighting for:

- Opal glass collars
- Staircase wall sconces
- Recessed gallery lights
- Fluorescent strips
- Low-level stair markers

Calculate illumination using light position, receiving surface
normal, visibility, distance and fixture dimensions.

Model elongated fixtures as finite light sources.

Create separate pools of illumination along the stairs.

Allow the underside of bridges and landings to absorb light.

Keep the central shaft darker than the perimeter.

Avoid hundreds of expensive dynamic point lights.

---

# 10. Volumetric lighting and atmospheric depth

Create an offline three-dimensional radiance and distance field.

Use the exported architectural geometry and an offline ray
tracer such as Embree.

Suggested starting configuration:

- Nine vertically instanced levels
- Three-level repeating lighting period
- 216 × 216 × 72 voxel volume
- Approximately 20 cm spatial resolution
- 32 sampled directions per occupied region

Store local radiance and geometry clearance in a 3D texture.

Use this field at runtime to support:

- Indirect illumination
- Off-screen reflections
- Approximate off-screen shadows
- Atmospheric scattering
- Localized haze around fixtures

Integrate approximately 24 samples along the visible camera ray
for high-quality atmospheric lighting.

Combine the result with distance-dependent extinction.

The shaft should retain multiple visible layers of architecture
before gradually disappearing into atmospheric depth.

Keep the distant light sources visible through the haze.

Avoid abrupt geometry cutoffs, uniform fog and bright
polygonal endpoints.

---

# 11. Reflections, glass and contact shadows

Implement a hybrid real-time reflection system.

Use:

- Screen-space ray marching
- Baked reflection probes
- Off-screen radiance field tracing
- Fresnel response
- Roughness-dependent reflection strength

Use small initial ray steps around thin geometry such as rails,
stair edges and brackets.

Refine intersections and reject invalid depth discontinuities.

Fade screen-space reflections near viewport edges.

Fall back to probes and the radiance field when information is
missing from the screen.

Implement horizon-based ambient occlusion inspired by GTAO.

Add localized contact shadows toward nearby practical lights.

Calculate expensive reflection and occlusion effects at half
resolution where appropriate.

Use depth-aware and material-aware reconstruction to preserve
thin handrails and prevent dark halos.

For opal glass:

- Model physical pane geometry.
- Vary transmission by pane.
- Add subtle internal scattering.
- Simulate a brighter tube behind the diffuser.
- Darken the seals.
- Add localized deposits and small imperfections.
- Introduce slight differences in aging and color temperature.

Synchronize fixture emission, nearby light spill and atmospheric
glow using the same electrical circuit parameters.

---

# 12. Cinematography and image formation

Implement a photographic image pipeline.

Use linear lighting calculations and correct sRGB conversion.

Use AgX or an equivalent filmic transform with:

- Smooth highlight roll-off
- Preserved highlight color
- Readable shadows
- Natural midtone contrast
- Restrained saturation
- Gentle shadow separation

Start with a 24 mm full-frame-equivalent exploration lens.

Use a camera height of approximately 1.67 meters.

For subtle depth-dependent lens softness, experiment with an
f/2.8 aperture and a focus distance of approximately 6 meters.

Keep nearby architecture readable.

Implement:

- Temporal anti-aliasing
- Subpixel camera jitter
- Previous-frame reprojection
- Depth rejection for disocclusions
- Neighborhood color clamping
- Selective filtering of isolated specular peaks
- Subtle atmospheric diffusion
- Restrained fine film grain

Reset temporal history when the camera jumps, resolution
changes or graphics buffers are recreated.

Avoid excessive bloom, vignette, artificial sharpening,
chromatic aberration and cinematic filters.

The underlying materials and lighting should carry the image.

---

# 13. Mandatory iterative visual feedback loop

This is the most important part of the workflow.

Never attempt to finish the environment in one generation.

For every meaningful visual iteration:

1. Build the application.
2. Launch the actual WebGL2 application in a browser.
3. Capture high-resolution screenshots using Playwright.
4. Capture both matched reference angles.
5. Capture additional unrestricted exploration viewpoints.
6. Create side-by-side comparisons.
7. Inspect the images yourself.
8. Request independent blind reviews.
9. Measure geometric and photographic discrepancies.
10. Identify the five highest-impact remaining problems.
11. Implement concrete corrections.
12. Render and inspect again.

Use at least the following camera positions:

- Main East 42 landing
- Outer gallery
- Upper shaft
- Bridge crossing
- Deep shaft
- Approaching the first step
- Halfway up the staircase
- Looking down the flight
- Handrail close-up
- Lamp and enamel close-up
- Gallery at eye level
- Middle structural levels
- Lower mechanical levels

Capture the main comparison frames at 1920 × 960 or higher.

Capture detailed walking views at 1400 × 700 or higher.

Inspect both stationary frames and continuous motion.

Reject floating objects, geometry intersections, visible gaps,
incorrect normals, clipping, shimmering, ghosting, lighting
discontinuities and obvious repetition.

Save every iteration separately.

Keep the best previous implementation available for rollback.

Perform at least ten meaningful visual refinement rounds, and
continue while substantial improvements remain achievable.

---

# 14. Independent blind AI reviewers

After establishing the baseline and after EVERY subsequent
visual iteration, spawn three fresh independent AI subagents
with no inherited conversation history.

For each reviewer:

- Prepare a pair of images for each reference angle.
- One image is the production photograph.
- One image is the actual browser render.
- Resize both to identical dimensions.
- Use identical JPEG encoding and quality.
- Remove metadata and identifying filenames.
- Randomize A/B order independently for each pair and reviewer.
- Keep the answer key private.
- Do not provide previous feedback or implementation details.

Give each reviewer the following exact prompt.

"You are a professional architectural photographer, environment
artist and VFX supervisor evaluating two images.

One is a production photograph from a television series.
The other is a real-time computer-generated 3D environment.

Determine which is which.

Ignore the presence or absence of people, text overlays,
compression artifacts and irrelevant differences in content.

Base your judgment on the physical realism of the environment.

Evaluate:

- Architectural proportions
- Geometry and silhouettes
- Material response
- Texture scale
- Repetition
- Lighting direction
- Indirect illumination
- Contact shadows
- Reflections
- Atmospheric depth
- Lens characteristics
- Exposure
- Surface imperfections

For each image pair deliver:

1. Which image is the photograph?
2. Which image is the render?
3. How confident are you, from 0 to 100%?
4. What specific visual evidence informed your decision?
5. Identify the five strongest giveaways.
6. Describe their precise locations in the image.
7. Recommend actionable improvements to the 3D environment.

Be extremely critical. Avoid generic advice. Do not assume
that either image is more realistic solely because it is
darker, noisier or more cinematic."

Wait for all three independent evaluations.

Record their answers before revealing the ground truth.

Group recurring observations by severity, confidence,
frequency and implementation cost.

Prioritize deficiencies independently identified by multiple
reviewers.

Convert the feedback into specific engineering and artistic
tasks.

For example:

"The stairs look fake"
becomes
"Reduce the apparent pitch of the upper flight, correct the
outer rail silhouette and reduce excessive brightness on the
tread edges."

Never tell future reviewers what earlier reviewers noticed.

If independent agent execution is unavailable, prepare the
review pairs and explicitly document that blind review remains
outstanding. Never fabricate reviewer results.

---

# 15. Quantitative image analysis

Alongside visual inspection, generate:

- Absolute luminance difference heatmaps
- Structural Similarity Index measurements
- Mean absolute luminance error
- Optional perceptual similarity metrics
- Architectural contour overlays
- Reference landmark projection errors
- Localized color and exposure comparisons

Use consistent 768 × 384 crops for comparison metrics.

Measure median sRGB and 95th-percentile luminance in selected
regions, including:

- Stair treads
- Bridge surfaces
- Rear gallery
- Concrete returns
- Central shaft
- Perimeter lights
- Distant architecture
- Slab undersides

Check that corresponding regions contain comparable surfaces
before drawing conclusions.

Treat these metrics as diagnostic instruments.

Do not optimize a metric by simply darkening the render,
blurring the scene or hiding architectural details.

A version with a slightly worse similarity score may be more
convincing in motion.

Keep it if independent visual inspection supports that decision.

---

# 16. First-person navigation

Create a polished, controllable walking experience.

Desktop controls:

- WASD to walk
- Shift to run
- Mouse movement to look around
- Click to enter Explore
- Escape to exit Explore

Use native browser Pointer Lock so the mouse can rotate
indefinitely without reaching a screen edge.

Only enter Explore after the browser confirms capture.

Mobile controls:

- Left virtual joystick for movement
- Right-side swipe for camera rotation
- Simultaneous multitouch input

Use realistic acceleration and deceleration.

Suggested speeds:

- Walking at 1.38 m/s
- Running at 3.32 m/s

Use subtle walking sway and vertical displacement.

Implement smooth collision ramps beneath the individually
modeled staircase treads.

Share architectural dimensions between the rendered geometry
and collision controller.

Explicitly track the current floor and stair winding to avoid
teleporting between overlapping flights.

Verify every playable staircase transition in both directions.

Keep the public application focused on walking.

Exclude fly mode and developer camera controls from the release.

---

# 17. Performance optimization

Begin this phase only after approving a visual baseline.

Save the approved implementation in Git and capture reference
frames before optimizing.

Target the same visual output throughout optimization.

Implement:

- Packed geometry buffers
- Meshoptimizer compression
- Shared mesh sections
- Indexed geometry
- Conservative frustum culling
- Vertical levels of detail
- View-direction-aware streaming
- Texture arrays
- Shared material layers
- Progressive asset loading
- Shader precompilation
- GPU resource disposal

For repeated architectural deformation, evaluate the geometry
once per unique section using WebGL2 transform feedback.

Reuse transformed buffers across floors and levels of detail.

Partition index ranges into small spatial groups of approximately
384 triangles.

Cull each group conservatively using its transformed bounds.

Merge visible spans and use WEBGL_multi_draw when available.

Retain an ordinary indexed rendering fallback.

Avoid per-frame GPU readbacks.

Compare the optimized build against the approved visual
baseline using identical cameras, browser and GPU settings.

Aim for byte-identical rendered frames wherever possible.

Benchmark at least 150 moving frames per desktop camera.

Report mean FPS, median frame time, p95 frame time, GPU timing
where supported, triangle count and draw calls.

Distinguish software-renderer measurements from physical GPU
measurements.

---

# 18. Mobile optimization

Preserve maximum desktop visual fidelity.

Use a separate mobile GPU memory strategy.

- Precompute ASTC texture arrays.
- Provide appropriately sized WebP fallbacks.
- Avoid runtime 4K texture decoding on phones.
- Use 2048-pixel material layers where appropriate.
- Use 1024-pixel normal and height layers.
- Upload textures sequentially.
- Release CPU image data immediately after upload.
- Store height information in single-channel textures.
- Limit outstanding GPU frames.
- Reduce distant geometry on memory-constrained devices.
- Recover gracefully from graphics context loss.

Suggested maximum rendering budgets:

Desktop:
1920 × 960 equivalent resolution, up to 4× MSAA.

iPhone:
1280 × 640 equivalent resolution, temporal antialiasing.

Redistribute the pixel budget for different screen aspect ratios.

Test landscape and portrait orientations.

Validate on physical hardware when available.

---

# 19. Loading optimization

Reduce startup time while preserving the approved rendering.

- Start the primary mesh download immediately.
- Overlap downloads with shader compilation.
- Use parallel shader compilation where supported.
- Package smaller textures into a single transfer.
- Use lossless compression for suitable binary assets.
- Bound simultaneous texture requests.
- Schedule lighting transfers during mesh preparation.
- Avoid duplicate network requests.
- Avoid large temporary CPU allocations.

Implement an honest loading progress indicator based on
actual selected resource sizes.

Suggested progress weighting:

90% asset transfers
8% graphics preparation
2% first successfully rendered frame

Benchmark cold loads on throttled connections.

Compare first-frame images before and after every major
optimization.

---

# 20. Interface and delivery

Create a minimal cinematic interface consistent with the
industrial identity of the environment.

Use a warm parchment loading screen, a restrained geometric
wordmark, atmospheric dust and a subtle staircase silhouette.

Include a thin progress indicator and percentage.

Keep the main scene unobstructed.

Provide three graphics settings only:

- Low
- Medium
- Best

Default to Best.

Display keyboard controls using individual keycaps.

During desktop exploration, show a small corner reminder:

Press Esc to exit

Support installation as a Progressive Web App.

Include:

- Web app manifest
- Standalone display mode
- Home-screen icons
- iOS installation metadata
- Versioned service worker
- Device-specific offline asset caching

Ensure the environment can reopen offline after a complete
online launch.

Deliver a single public entry point.

---

# 21. Required deliverables

Provide:

1. A functioning explorable WebGL2 application.
2. Complete source code.
3. Blender Python generation scripts.
4. Editable Blender source scenes.
5. Reproducible asset processing scripts.
6. Locally stored licensed assets.
7. Baked lighting and reflection resources.
8. Custom GLSL shaders.
9. Automated browser tests.
10. Before-and-after renders.
11. Reference comparison tools.
12. Per-iteration blind reviewer feedback.
13. Performance and memory measurements.
14. Installation and deployment instructions.
15. Asset licensing documentation.
16. A persistent development log.

---

# 22. Definition of success

Before declaring completion, ask yourself:

- What immediately gives away that this is computer generated?
- Which surfaces look too uniform?
- Which architectural features have incorrect proportions?
- Which objects appear to float?
- Which shadows feel disconnected?
- What would a professional VFX artist improve?
- Does the environment remain believable in motion?
- Does it remain convincing away from the reference cameras?
- Can independent reviewers consistently identify the render?
- What evidence supports the claimed improvements?

Address the highest-impact problems before finishing.

The ultimate goal is photographic realism in a freely
explorable, real-time environment.

Be honest about remaining limitations.

Never claim that a render is indistinguishable from a photograph
unless the evidence supports that conclusion.

Begin implementation immediately after completing the necessary
research.

Be autonomous, meticulous and highly critical of your own work.
