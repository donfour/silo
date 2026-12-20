# Comparing two camera angles

> This review documents [the earlier build](https://github.com/donfour/silo/tree/c3b7238). The current [exterior views](../screenshots/README.md) omit people and interiors. View 14 is now called Bridge Elevation.

Both views render the same explorable city, including the railings, windows, inhabitants and mist. Choose a view, click the scene, and move freely. There is no projected photograph, image backdrop of the set or shot-specific lighting override. The references are Apple publicity stills published with [Polygon’s staircase interview](https://www.polygon.com/23710614/silo-apple-tv-staircase-design-show). Source images are not part of the distribution.

| View | Subject and source | Camera XYZ in metres | Target XYZ | Vertical FOV |
| --- | --- | --- | --- | --- |
| [13 · Shaft Lights](https://github.com/donfour/silo/blob/c3b7238/screenshots/13.jpg) | [View up the staircase](https://static0.polygonimages.com/wordpress/wp-content/uploads/chorus/uploads/chorus_asset/file/24631533/silo_apple_tv_sci_fi_show_up_stairs.jpg) | 11.72, −245, 6.77 | −2.76, −204, −0.72 | 60° |
| [14 · Shift Change](https://github.com/donfour/silo/blob/c3b7238/screenshots/14.jpg) | [Bridge and stair](https://static0.polygonimages.com/wordpress/wp-content/uploads/chorus/uploads/chorus_asset/file/24631536/silo_stairs_apple_tv_above.jpg) | 13.36, 6.5, 5.8 | 0, 3.4, 10.8 | 41° |

These are the Deepwell camera parameters for the default seed, inferred visually from the perspective of the columns, the stair silhouette and the intersections of the bridge with the frame. No original camera metadata was available. The camera roll angles are 0.138 and 0.015 radians respectively. The default aspect ratio for the comparisons is 2:1. Browser windows of different shapes show different horizontal coverage. The targets are specified in metres relative to the level 42 origin. The poses in the source subtract 33 mm from the Y position because Walker adds that much eye clearance.

See the [current photographic review](fidelity.md) for updated measurements, heatmaps, limitations and reproduction instructions.

## Changes in the earlier release

- Replaced the single exposed flight with two interleaved stairs. The secondary route has its own ramps, rails and a transfer bridge at each full turn. This lets the upper stair cross the foreground of the bridge view while keeping both walking paths continuous.
- Added a second ring of supports with opal light bands, recessed radial lamps, concrete parapets with curved ends, and intervals of enclosed gallery. Residents are procedurally modelled and share three outfits with minor head turns and breathing.
- Reduced isolated bulbs and open windows. The smaller light sources now have deposits on the glass and localized spill. Exposure varies with height, surface orientation and shielding. The lower levels use dim amber fixtures while the residential well receives a cooler indirect wash.
- Compared dozens of camera candidates. Rechecked the first build at the final coordinates to isolate the changes from the different framing. Adjusted the camera response, distant stair edges, atmospheric extinction and final contrast after viewing the intermediate captures.

## Earlier release measurements

The following rounded values describe 8-bit display-referred luma. The analysis resizes the images to 640 × 320, then computes 0.21 R + 0.72 G + 0.07 B per pixel. This checks broad brightness and contrast. Matching statistics do not imply a photographic match.

| View | Apple still, mean ± SD | Original WebGL, mean ± SD | Revised WebGL, mean ± SD |
| --- | --- | --- | --- |
| Shaft Lights | 24 ± 25 | 85 ± 40 | 24 ± 22 |
| Shift Change | 41 ± 24 | 55 ± 31 | 41 ± 25 |

The comparison is closest at the two frame sizes shown. At full resolution the column spacing, streaks on the diffusers, contours of the double spiral and repeated window patterns distinguish the model. People are effective as distance cues. They have simple clothing and facial geometry, with no crowd simulation. Wider camera moves reveal transitions in geometry density and the limitations of local shadow coverage.

## Reproduction

With the production build served on port 3000, install the Playwright Firefox build and run `MAX=1 VIEWS=13,14 npm run fidelity` to capture the present cameras. The earlier `npm run studies` script uses High quality. A Firefox-compatible display with WebGL2 is required. Set `BASE` to use another URL. The default captures are 1920 × 960. Use `SURVEY=1 WIDTH=1200 npm run studies` for the first twelve views. The reference stills are never required at runtime. See [the camera recording instructions](../scripts/demo/README.md) for the short motion test.

Run `node tests/tones.mjs` to measure the exported WebGL images. To include earlier renders or your own reference files, supply their paths as positional arguments.
