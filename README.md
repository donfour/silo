# Silo

[**Walk the staircase**](https://donfour.github.io/silo/) · [**Read the full AI prompt**](PROMPT.md)

![The East 42 bridge and spiral staircase](public/silo.jpg)

An open-ended first-person walk through the bridges, galleries and double helix of a 120-level underground city. You start on the East 42 bridge facing the stairs. Follow either flight to the next landing, or cross a bridge to walk the outer gallery.

## Install Silo

Open [Silo](https://donfour.github.io/silo/) in your browser.

- On iPhone or iPad, open Safari’s Share menu, choose **Add to Home Screen**, leave **Open as Web App** enabled if shown and tap **Add**. In compact Safari, tap **…** to find Share.
- On Android, open Chrome’s **⋮** menu and choose **Add to Home screen** → **Install**.
- On desktop, use the install icon in the Chrome or Edge address bar and choose to open in a window.

Open Silo from its new icon while online and let the walk finish loading once. The app saves the files your device uses so it can reopen offline. Browsers can clear that storage when space runs low. Close all Silo tabs and windows to let a downloaded update take effect, then reopen online.

## Controls

- **Desktop** · Click the scene once to capture the mouse. Move the mouse to look around, use **WASD** to walk and hold **Shift** to run. Press **Esc** to release the cursor and bring back the controls.
- **Touch** · Drag the four arrows at bottom left to move and swipe the scene to look around. Both controls work together.
- **Quality** · Open the sliders at the top right to change quality. Every visit starts on **Best** using Cinematic+. Choose **Medium** or **Low** for a lighter rendering load. Changing quality keeps your position.

The walk needs a recent WebGL2 browser. Desktop Explore starts only when the browser grants pointer lock. The cursor disappears and mouse movement turns the camera without hitting a screen edge. If capture is blocked, open Silo directly in a desktop browser tab, allow mouse capture and click again. Esc or losing browser capture restores the controls.

## Run locally

Use Node.js 24 and npm. The meshes, scanned surfaces and baked lighting are included.

```sh
npm ci
npm run dev
```

For a production build and browser checks, run the following commands.

```sh
npm test
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

With the preview server running, open another terminal.

```sh
npx playwright install chromium
BASE=http://127.0.0.1:4173/ npm run test:browser
BASE=http://127.0.0.1:4173/ npm run test:pwa
```

The Playwright checks exercise loading progress, reduced motion, desktop and touch input, quality switching and old bookmarks. Screenshots go to `.local/walk/`. Set `CHROMIUM` to use a system browser. The mobile check emulates a touch device. Testing on physical phones is still needed to validate hardware memory limits.

The production build includes a service worker scoped to the deployment directory. Serve it over HTTPS or on localhost. The PWA test checks installation requirements and compares online and offline frames with the HTTP cache disabled on the return visit. Run `npm run icons` to regenerate the home screen icons from the Silo mark.

## Loading speed

Vite builds lossless transfer packs from the existing scene files in `src/ultra/`. The ignored `delivery/` directory contains generated files. Restart Vite after changing a source texture or light volume. Serve the `.gz` files as opaque binary files. The application decompresses these specific files with the browser's native gzip decoder.

After `npm run build` and installing Playwright Chromium, run `npm run test:startup`. The test launches its own loopback server, disables the HTTP cache and saves the first rendered frame, resource timings and progress events. Defaults are 20 Mbps, 90 ms latency and one run each for desktop, a phone profile and the WebP fallback. Set `DEVICE` to `desktop`, `phone` or `fallback` to isolate a profile. Use `DEVICE=full` to exercise the full desktop resolution for image checks on a software renderer.

To compare two builds on one machine, use separate output directories and the same browser and GPU. The second command checks every first frame against the corresponding PNG from the first run.

```sh
BUILD=path/to/older/dist OUT=.local/before REPEATS=2 npm run test:startup
REFERENCE=.local/before OUT=.local/after REPEATS=2 npm run test:startup
```

See [cold-load results](PERFORMANCE.md#silo-cold-loads) for the measured times and test conditions.

## Opening titles

The loading percentage estimates progress using the sizes of the scene files selected for your device. Downloads account for 90%, preparing the graphics for 8% and the first successful frame for the last 2%. The title fades into the staircase as soon as that frame is ready.

The paper texture, spiral and dust layers are checked in. Run `npm run titles` to regenerate them from a fixed seed. The dust, progress bar and fade respect the reduced motion setting on your device.

This is an independent fan project. The title treatment draws on [Antibody’s opening sequence](https://antibody.tv/works/silo/). See the [credits](ASSET_LICENSES.md#opening-titles) for details.

## Rendering and assets

The walk uses the same WebGL2 Cinematic+ scene at all three settings. Desktop Best targets 1920 × 960 with up to 4× MSAA. iPhone and iPad Best use a 1280 × 640 pixel budget, temporal antialiasing and smaller texture arrays with ASTC when available. Other aspect ratios redistribute that pixel budget. Software renderers use lower resolutions. See [quality.js](src/ultra/quality.js) for each budget.

- [Stair construction and lighting](scripts/cinematic/README.md) covers the Blender modules, dimensions and Cycles lightmaps. [Material preparation](scripts/extreme/README.md) covers the radiance field and relief maps.
- The walk uses fixed, measured modules. The original configurable TypeScript geometry generator in `src/generation` and its asset tools are available offline. Editing `src/config/city.json` does not change the baked staircase. Generated assets from those tools stay in `.local/assets/`.
- [Credits and licenses](ASSET_LICENSES.md) document the source materials. [Render studies](screenshots/helix/README.md) show the evolution of the geometry.

## Publishing

The `main` branch holds the source. GitHub Pages serves the root of `gh-pages`. Publish the contents of a clean `dist/` including `.nojekyll`, removing obsolete files from the previous build. The only entry point is `index.html`. Older bookmarks with query options open the same walk.
