# Deepwell exterior views

The fourteen captures use Max quality in the production browser build at 1920 × 960. The test harness uses the same WebGL2 renderer with the interface hidden. [View the interface](explorer.jpg), [touch layout](mobile.jpg) and [the two comparison studies](../references/fidelity.md).

![All fourteen rendered views](contact-sheet.jpg)

| View | Level | Focus |
| --- | --- | --- |
| [01 · Central Atrium](01.jpg) | 42 | Main crossing, spiral and central utility spine |
| [02 · The Crown](02.jpg) | 42 | Upward view through support members |
| [03 · The Drop](03.jpg) | 42 | Downward view into haze |
| [04 · Spiral Stair](04.jpg) | 42 | Eye-level treads and railing |
| [05 · Concrete & Steel](05.jpg) | 42 | Formwork, fixings and aged pipe risers |
| [06 · Residential Walk](06.jpg) | 41 | Curved gallery and residential fittings |
| [07 · Gallery Landing](07.jpg) | 42 | Enamel level marker and exposed utilities |
| [08 · Mechanical Walk](08.jpg) | 92 | Mechanical gallery and equipment |
| [09 · Maintenance Deck](09.jpg) | 92 | Cantilevered work bay overlooking the core |
| [10 · Midlevel Crossing](10.jpg) | 62 | Distant floors from the bridge |
| [11 · Freight Stair](11.jpg) | 42 | Service helix from the rear transfer landing |
| [12 · Lower Crossing](12.jpg) | 92 | Approach to the lower central stair from the bridge |
| [13 · Shaft Lights](13.jpg) | 96 | Lower well and the underside of the spans |
| [14 · Bridge Elevation](14.jpg) | 42 | Bridge elevation and the double spiral |

## Comparison frames

The [review baseline](baseline/) contains the initial captures at the start of the whole-environment pass, including preliminary work on the stairs. The [previous release](previous/) shows the two study cameras and three fixed viewpoints before those first stair changes. Both folders are historical and include people and interiors removed from the current build. Views 7, 8, 11 and 12 now open on the exterior routes listed above.

With the two comparison photographs available locally, recreate the before and after comparison from the project root with

```sh
node tests/compare.mjs screenshots screenshots/baseline /path/to/shaft.jpg /path/to/bridge.jpg
```

The output includes the two source photographs in a comparison grid. Use it for review and keep the show images outside the application.
