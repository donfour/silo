# Recording the Deepwell tour

The eight shots use the original city configuration. They render the actual Three.js scene in Firefox with the HUD hidden and sample a scripted camera at 24 fps. The camera follows the level 42 bridge to its wall marker and continues on the mechanical gallery at level 92. The stair and aerial shots are directed camera moves. They do not measure player physics or real-time frame rate.

## Capture

Use the normal Node setup in the main README. Provide Python 3 with NumPy and SciPy, Bash, and FFmpeg with libx264 and AAC. On Linux use a display that supports WebGL2 in Firefox. Run from the project root.

```sh
npm ci
npx playwright install firefox chromium
npm run build
npm run preview -- --host 127.0.0.1 --port 3000
```

Run the remaining commands in another terminal. The scout pass provides a quick framing check before a full render.

```sh
node scripts/demo/run.mjs --scout
node scripts/demo/run.mjs
bash scripts/demo/render.sh
```

The encoder writes `Deepwell-Demo.mp4` in the project root. Provide an absolute path with `OUT` to change the output. Intermediate frames and sound are in `.local/demo`. Allow at least 600 MB of free space. The scripts replace their previous outputs.

- `BASE` sets the URL of the served build. Use `HEADLESS=1` only if Firefox provides WebGL2 in headless mode. `CHROMIUM` can point at a local Chromium executable for the title layers.
- `RESUME=1` skips complete shots after an interrupted capture. `SHOTS=4,5` renders just the gallery landing and mechanical walk. Use `PREPASS=0` to skip the optional depth prepass on the city geometry.
- `tour.mjs` defines the paths and durations. Adjust coordinates if the seed or architectural dimensions change. When retiming shots, adjust the sound cues, chapter fades and keyframes too.
- `sound.py` synthesizes an original stereo mix using the transformer frequencies from the game, reverberated boot steps, machinery and a restrained tonal bed. The video sound is produced offline.
- `labels.mjs` uses the app wordmark and the bundled fonts. All scene artwork comes from the application. See the main asset license file.

## Checks

Inspect the resulting MP4 including the transition onto the stairs, the landing at 15 seconds, the mechanical gallery cut at 19.25 seconds and the last tilt up the shaft. Confirm that the video decodes and has 720 frames.

```sh
ffmpeg -v error -xerror -i Deepwell-Demo.mp4 -f null -
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,channels Deepwell-Demo.mp4
```

## Two-angle motion study

From the project root, with the preview running on port 3000, run the following to animate the two new camera presets. Each move passes through its comparison pose at the midpoint. The recording contains only WebGL2 output with the first eight seconds of the synthesized soundtrack. No reference stills appear.

```sh
node scripts/demo/studies.mjs
bash scripts/demo/encode-studies.sh
```

The result is `Deepwell-Studies.mp4`, an eight-second, 1440 × 720, 24 fps capture. The source frames are in `.local/studies`. The encoding script synthesizes the soundtrack when the earlier tour's WAV is absent. Set `FILM` for another MP4 path. The rate of this offline recording is independent of the frame rate on the rendering device.

## Three-shot fidelity study

Run the following from the project root with a graphical Firefox display, FFmpeg, the dependencies above and the current production build served on port 3000.

```sh
OUT=.local/fidelity/film WIDTH=1280 node scripts/demo/fidelity.mjs
OUT=.local/fidelity/film FILM=Deepwell-Fidelity.mp4 bash scripts/demo/encode-studies.sh
ffmpeg -v error -xerror -i Deepwell-Fidelity.mp4 -f null -
```

The eight-second study uses the High preset, the lateral bridge move, an eye-height ascent along the main helix and a vertical inspection of the well. The script advances the camera and animation in fixed steps and records actual frames from the WebGL2 canvas. It uses a depth prepass to reduce overdraw. The three shots contain 48, 84 and 60 frames respectively. The mixed sound is from the first eight seconds of the original procedural score. The 24 fps export does not measure the interactive frame rate.
