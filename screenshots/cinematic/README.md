# East 42 · Cinematic+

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

## Independent A/B review

For every round, three fresh AI reviewers with no prior conversation received separately randomized pairs. The two views were a crossing and an upward look. Reviewers saw only unlabeled, normalized JPEGs and were asked to ignore people. Each selected a television still and reported confidence. All selected the source still correctly in both pairs. The three numbers per view are their stated confidence percentages. They are subjective and uncalibrated. These were independent contexts on the same model family.

SSIM and mean absolute luminance error use the order **crossing / shaft**. MAE is on a 0–255 scale. The models and lenses differ between passes. These scores measure image alignment, and respond strongly to the placement of bright lamps. The fourth crossing had better overall alignment than later versions. Later passes kept the near lamp and stronger surface texture for the moving view. The [production stills](../../references/studies.md) are excluded from the repository and the deployed app.

| Pass | Crossing % | Shaft % | SSIM | MAE | Observation |
| --- | --- | --- | --- | --- | --- |
| Photo | 98 / 98 / 99 | 96 / 96 / 97 | 0.599 / 0.557 | 20.1 / 17.84 | The original drum fills the right side. Bright treads and repeating collars compress the shaft. |
| 1 | 99 / 99 / 99 | 98 / 98 / 97 | 0.63 / 0.525 | 19.82 / 19.35 | Fitted the bridge with a longer lens and slimmed the piers. A column occluded the flight. |
| 2 | 99 / 99 / 99 | 99 / 99 / 98 | 0.626 / 0.519 | 18.1 / 20.33 | Changed winding, recast all 28 steps and skinned the bridge services. Lamp trim broke up at distance. |
| 3 | 99 / 99 / 99 | 97 / 99 / 98 | 0.654 / 0.565 | 16.87 / 18.17 | Repositioned risers and rebuilt the diffuser response. The upper flight still hid its treads. |
| 4 | 99 / 99 / 99 | 99 / 97 / 99 | 0.684 / 0.57 | 15.49 / 18.0 | Raised the oblique camera. Added a 12-bounce relight, denser scattering samples and localized spill. Nearby concrete lost contrast. |
| 5 | 99 / 99 / 99 | 98 / 97 / 96 | 0.627 / 0.572 | 16.8 / 17.13 | Added hollow returns, taller rails and caged lights. Improved the shaft. The bridge still looked heavy. |
| 6 | 99 / 99 / 99 | 97 / 97 / 98 | 0.597 / 0.519 | 22.06 / 21.45 | Narrowed the transfer and updated the walking bounds. The new near lamp drew attention to repeated orange streaks. |
| 7 | 99 / 99 / 99 | 98 / 98 / 98 | 0.612 / 0.553 | 19.27 / 17.94 | Added a ten-pane framed housing and separate spline hardware. A detail crop exposed distortion on the side toward the atrium. |
| 8 | 99 / 99 / 99 | 97 / 97 / 98 | 0.626 / 0.566 | 18.23 / 17.37 | Restricted the pier transform, revised the window banks and added contact variation. Close inspection confirmed that the western panes now align. Bright halos still repeated. |
| 9 | 99 / 99 / 99 | 97 / 97 / 98 | 0.619 / 0.555 | 17.86 / 18.15 | Coupled the main collars to their haze and spill, varied gallery glazing and localized tread light. Repeated stair pitch and broad bridge silhouettes remained visible. |

## What still reads as synthetic

The stairs have a steeper apparent pitch and wider, more regular treads than the reference. The repeated bridge axes give the shaft a different silhouette. Reflections on the opal panels, deep window reveals and pockets of shadow below the decks still lack the variety of a live set. The two stills show different views without a calibrated lens, depth, a complete reverse angle or a measured lighting rig. They cannot supply the missing surfaces for photogrammetry. The reconstruction uses original geometry and local surface shading throughout. The galleries stay unoccupied and closed.
