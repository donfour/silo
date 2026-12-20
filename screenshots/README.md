# Deepwell camera studies

The fourteen captures use Max quality in the production browser build at 1920 × 960. The test harness uses the same WebGL2 renderer with the interface hidden. [View the interface](explorer.jpg), [touch layout](mobile.jpg) and [the two comparison studies](../references/fidelity.md).

![All twelve rendered views](contact-sheet.jpg)

| View | Level | Focus |
| --- | --- | --- |
| [01 · Central Atrium](01.jpg) | 42 | Main crossing, spiral and central utility spine |
| [02 · The Crown](02.jpg) | 42 | Upward view through support members |
| [03 · The Drop](03.jpg) | 42 | Downward view into haze |
| [04 · Spiral Stair](04.jpg) | 42 | Eye-level treads and railing |
| [05 · Concrete & Steel](05.jpg) | 42 | Formwork, fixings and aged pipe risers |
| [06 · Residential Walk](06.jpg) | 41 | Curved gallery and residential fittings |
| [07 · Apartment 42A](07.jpg) | 42 | Furnished interior with cached fixture shadow |
| [08 · Pump Station](08.jpg) | 92 | Utility tunnel and welding equipment |
| [09 · Maintenance Deck](09.jpg) | 92 | Cantilevered work bay overlooking the core |
| [10 · The Commons](10.jpg) | 62 | Distant floors from the bridge |
| [11 · Pressure Lines](11.jpg) | 92 | Pipe couplings, wear and shut-off valve |
| [12 · Night Shift](12.jpg) | 92 | Low-light intake fan and work area |
| [13 · Shaft Lights](13.jpg) | 96 | Lower well and the underside of the spans |
| [14 · Shift Change](14.jpg) | 42 | Bridge elevation and the double spiral |

## Comparison frames

The [review baseline](baseline/) contains the initial captures at the start of the whole-environment pass, including preliminary work on the stairs. The [previous release](previous/) shows the two study cameras and three fixed viewpoints before those first stair changes. The current WebGL2 cameras 13 and 14 use updated positions and lenses. All other cameras retain the same marks.

With the two comparison photographs available locally, recreate the before and after comparison from the project root with

```sh
node tests/compare.mjs screenshots screenshots/baseline /path/to/shaft.jpg /path/to/bridge.jpg
```

The output includes the two source photographs in a comparison grid. Use it for review and keep the show images outside the application.
