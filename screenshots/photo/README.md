# East 42 · Browser captures

[Walk the staircase](https://donfour.github.io/silo/?photo&ground) · [Camera marks and reproduction](../../scripts/photo/README.md) · [Photographic references](../../references/studies.md)

All images here were captured in Chromium from the live WebGL2 renderer. The comparison uses the original Extreme shading and the new Photo version at the same camera positions. The two production stills were used for private visual review only.

[![Original Extreme and new Photo captures](comparison.jpg)](comparison.jpg)

| Main landing | Gallery |
| --- | --- |
| [![East 42](east-42.jpg)](east-42.jpg) | [![Gallery](gallery.jpg)](gallery.jpg) |
| Bridge from above | Deep shaft |
| [![Crossing](crossing.jpg)](crossing.jpg) | [![Deep shaft](deep-shaft.jpg)](deep-shaft.jpg) |
| Upward from level 42 | Approaching the first step |
| [![Shaft](shaft.jpg)](shaft.jpg) | [![Approach](approach.jpg)](approach.jpg) |
| Turning on the stairs | Looking down |
| [![Ascent](ascent.jpg)](ascent.jpg) | [![Descent](descent.jpg)](descent.jpg) |
| Enamel and steel | Gallery at eye level |
| [![Enamel](enamel.jpg)](enamel.jpg) | [![Arcade](arcade.jpg)](arcade.jpg) |
| Level 55 | Level 109 |
| [![Level 55](level-55.jpg)](level-55.jpg) | [![Level 109](level-109.jpg)](level-109.jpg) |

## What changed in the blind tests

A fresh reviewer received a pair for each angle after every visual pass. They saw equally sized, unlabeled JPEGs in independently randomized order, with no code, task history or answer keys. They knew one was a production still and one was a real-time render and were asked to ignore people. Percentages are self-reported confidence in identifying the source. They are not a realism score. These model judgments are qualitative, with no independent human study.

| Pass | Main intervention and next observation | Crossing | Shaft |
| --- | --- | ---: | ---: |
| Baseline | Original gallery and shaft. Very pale pillars, bright tread edges and an overlit wall | 99% | 97% |
| 1 | Matched viewing angles and reduced fill. Lamps still looked isolated | 99% | 99% |
| 2 | Worn tread paths, different concrete pours and handrail wear. Dark cutoff above the galleries | 97% | 99% |
| 3 | Cycles relight and camera correction. Uniform window bays and heavy undersides | 99% | 98% |
| 4 | New glazed returns, lamp spill and air light. Bright polygon visible at the end of the shaft | 97% | 99% |
| 5 | Extended levels, longer projection and cast signs. Exposed ribs dominated the spiral | 98% | 99% |
| 6 | Curved precast covers, rounded strip lights and corrected wall seams. Distant geometry faded early | 99% | 97% |
| 7 | Varied enamel, softer stair edges and more gallery lighting. Angular collars remained conspicuous | 96% | 91% |
| 8 | Slim service columns and actual roof glazing. A separate camera check caught an obstructed gallery view | 96–98% | 90–94% |
| 9 | Repositioned the Gallery camera, added bounce to steps and varied the glass. Streaks on lamps remained too prominent | 97–98% | 92–93% |
| 10 | Thin-lens filtering, softer corrosion at the seals, highlights on the rail crown and tuned step bounce | 98% | 95–96% |

All three final reviewers identified both renders. They still saw the rhythm of the steps, similarities between lamp housings and the shape of the nearest landing. Even when the camera angles look close, this is an independently built two-flight stair. Its bridge angles, radius, slab silhouette, position of the sign and visible number of tiers differ from the stills. Neither camera reproduces the original TV framing exactly. The last pass traded a small amount of pixel similarity relative to pass 9 for clearer lamp panels and less uniform rust. The views remain distinguishable.

## Image diagnostics

The following comparison uses the final camera transforms in both Extreme and Photo. Both outputs are measured against the same production still at 768 × 384. Camera marks changed during development, so these matched baseline values differ from the first review. The WebGL camera height, film gate and target are estimates. Neither shot has a ground-truth correspondence for every pixel.

| Angle | Extreme SSIM | Photo SSIM | Extreme mean absolute error | Photo mean absolute error |
| --- | ---: | ---: | ---: | ---: |
| Crossing | 0.433 | 0.599 | 30.8 | 20.1 |
| Shaft | 0.383 | 0.557 | 30.85 | 17.84 |

SSIM uses an 11-pixel Gaussian window with sigma 1.5. Error is the absolute difference in display luma on a 0–255 scale. Source images contain people, set extensions and lens characteristics absent here. Similarity can increase simply by darkening a scene, so the visual reviews and arbitrary eye-level views drove the decisions. See [the measurements](measurements.json). Capture times include software rendering, synchronization, multiple samples and PNG processing. They are not interactive frame times.

Captured on Debian 13 with Chromium 156 and WebGL2 through ANGLE and Mesa llvmpipe. The main frames are 1920 × 960 with three temporal samples. The walking route uses 1280 × 640 with two samples. MSAA was enabled. The before frames use 1440 × 720 with two samples. All public comparisons use renders of the original Deepwell design.
