# East 42 · Helix revision

[Walk the stairs](https://donfour.github.io/silo/?cinematic&ground) · [Look across the bridge](https://donfour.github.io/silo/?cinematic&shot=3) · [Look up the shaft](https://donfour.github.io/silo/?cinematic&shot=4) · [Reproduction](../../scripts/cinematic/README.md)

The five survey marks are actual 1920 × 960 Chromium WebGL2 renders. The eight additional views were taken from eye height and near the handrails at 1400 × 700. Select any image to inspect its full resolution.

| East 42 | Gallery |
| --- | --- |
| [![East 42](east-42.jpg)](east-42.jpg) | [![Gallery](gallery.jpg)](gallery.jpg) |
| Crossing | Deep shaft |
| [![Crossing](crossing.jpg)](crossing.jpg) | [![Deep shaft](deep-shaft.jpg)](deep-shaft.jpg) |
| Upper shaft | Approach |
| [![Shaft](shaft.jpg)](shaft.jpg) | [![Approach](approach.jpg)](approach.jpg) |
| Ascent | Descent |
| [![Ascent](ascent.jpg)](ascent.jpg) | [![Descent](descent.jpg)](descent.jpg) |
| Handrail | Sign and lamp |
| [![Handrail](handrail.jpg)](handrail.jpg) | [![Sign](enamel.jpg)](enamel.jpg) |
| Level 55 | Level 109 |
| [![Level 55](level-55.jpg)](level-55.jpg) | [![Level 109](level-109.jpg)](level-109.jpg) |

[Gallery walkway](arcade.jpg) · [Before and after](comparison.jpg)

## Upper rail and bridge

The old and new cameras both use a 36 mm gate. The outside width of the straight span changed from 2.862 m to 2.399 m. The revised stair has two sizes of passing bay. They alternate every third level. The landings meet both windings at the original elevation.

The [projection check](../../scripts/cinematic/measure.mjs) measures the shortest distance from each hand-marked point to the projected top rail of the upper flight. It uses a 580 × 290 grid. The mean fell from **31.5 to 11.7 pixels**. Both camera and mesh changed. The six points helped fit the shape, so this is an alignment check on the fit itself.

| Reference x, y | Previous error in px | Revised error in px |
| --- | ---: | ---: |
| 457, 25 | 45.2 | 17.8 |
| 424, 42 | 9.5 | 0.9 |
| 420, 62 | 0.1 | 1.0 |
| 439, 92 | 5.5 | 4.0 |
| 506, 124 | 45.8 | 11.2 |
| 573, 149 | 82.8 | 35.3 |

## Independent A/B review

For every round, three fresh AI reviewers with no prior conversation received separately randomized pairs. The two views were a crossing and an upward look. Reviewers saw only unlabeled, normalized JPEGs and were asked to ignore people. Each selected a television still and reported confidence. All selected the source still correctly in both pairs. The three numbers per view are their stated confidence percentages. They are subjective and uncalibrated. These were independent contexts on the same model family.

SSIM and mean absolute luminance error use the order **crossing / shaft**. MAE is on a 0–255 scale. The models and lenses differ between passes. These scores measure image alignment, and respond strongly to the placement of bright lamps. The [production stills](../../references/studies.md) are excluded from the repository and the deployed app.

| Pass | Crossing % | Shaft % | SSIM | MAE | Observation |
| --- | --- | --- | --- | --- | --- |
| Baseline | 99 / 99 / 99 | 99 / 98 / 98 | 0.619 / 0.555 | 17.86 / 18.15 | Reviewers picked the slope, span width, pale stair stripes and dark shaft. |
| 1 | 99 / 99 / 99 | 98 / 97 / 97 | 0.639 / 0.543 | 15.7 / 19.15 | A 140° sweep brought another bridge across the stair. Rejected despite lower crossing error. |
| 2 | 99 / 99 / 99 | 99 / 97 / 98 | 0.661 / 0.55 | 15.81 / 18.35 | Restored the 120° axes and tried widening every flight. The shaft looked scalloped and the steps lost contrast. |
| 3 | 99 / 99 / 98 | 99 / 98 / 99 | 0.643 / 0.523 | 16.74 / 19.92 | A passing bay on every third floor and a shinier rim. Reviewers saw the oversized blue spill and a span obstructing the right foreground. |
| 4 | 99 / 99 / 99 | 98 / 97 / 98 | 0.609 / 0.558 | 20.12 / 16.97 | Exposed the inner return and reduced the blue spill. The rebuilt foreground collar took up too much of the frame. |
| 5 | 99 / 99 / 99 | 98 / 98 / 98 | 0.63 / 0.548 | 17.87 / 18.31 | Moved the service trunks away from the public side. The bridge color approached the still but the near light skewed the highlights and the shaft still looked too regular. |
| 6 | 99 / 99 / 99 | 97 / 96 / 97 | 0.649 / 0.56 | 15.37 / 17.77 | Corrected the rail normals, dimmed recessed windows and compared three camera pairs. Reviewers still saw a steep stair and wanted more variation in the highlights. |
| 7 | 99 / 99 / 99 | 98 / 98 / 98 | 0.659 / 0.552 | 15.33 / 18.14 | The crossing exposure came close. The stair silhouette still dropped quickly at the right edge. A check from the top of the flight showed lost contrast underfoot. |
| 8 | 99 / 99 / 99 | 97 / 98 / 98 | 0.649 / 0.542 | 16.15 / 18.7 | Delayed the turn, alternated the size of the bays, eased the bridge cheeks and restored texture to the steps. Selected for the closer rail contour and view walking down. The shaft score regressed. |

## What still reads as synthetic

The reference has a shallower projected V between spans and a different rise around the core. The bridge structure repeats at shorter intervals in Deepwell. The light levels change but the glazing and apertures still share recognizable shapes, especially in the distance. Some reflected highlights and shadows rely on probes and the original light bake. The two stills lack camera intrinsics, measured structural dimensions, reverse views, an overlapping moving sequence and calibrated light data. Those constraints leave the geometry and lighting underdetermined. The walkthrough stays physically modeled and unoccupied. The surrounding galleries remain closed.

## Selection and exposure

Pass 7 placed the crossing highlights closer to the still. Pass 8 has the more convincing outer bend, a visible lower sconce and more separation between individual steps on descent. The final crossing improved both full-frame metrics relative to the initial build. The upward view lost some image alignment. Its nearer rim catches more light than the reference, and a larger part of the wall is blue. No reviewer was fooled by either view.

These are 8-bit median RGB values with 95th-percentile luma in parentheses. The regions are fixed image patches and include different objects after changing the camera. They give useful exposure cues when the underlying features align.

| Patch | Reference | Before | Selected |
| --- | --- | --- | --- |
| Crossing treads | 31, 47, 53 (55) | 29, 38, 40 (50) | 28, 42, 47 (50) |
| Bridge | 25, 34, 37 (40) | 28, 39, 40 (45) | 22, 33, 35 (41) |
| Rear gallery | 31, 42, 45 (55) | 31, 44, 49 (70) | 30, 42, 47 (54) |
| Shaft core | 14, 13, 10 (27) | 13, 12, 11 (59) | 13, 12, 10 (30) |
| Shaft perimeter | 27, 24, 20 (82) | 23, 21, 19 (60) | 24, 21, 18 (49) |
