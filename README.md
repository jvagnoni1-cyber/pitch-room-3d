# Pitch Room 3D

Type a film pitch and the game builds a 3D set around it. Keywords pick the world (neon city, storm coast, or space station), mood words set the weather, and three beacons walk you through the story: setup, midpoint, climax.

Built with Three.js. No install, no build step, no API keys.

## Run it

Browsers block ES module imports from `file://`, so serve the folder:

```bash
cd pitch-room-3d
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Or open the GitHub Pages link for the repo once Pages is enabled.

## Controls

- Click the scene to look around (Esc releases the mouse)
- WASD to move, Shift to run
- Walk into each beacon to move through the acts

## Options

The Options panel has about 40 settings, grouped into camera and lens, picture, time and weather, story, set design, and performance. Most apply instantly. Set-design and story changes rebuild the set from your pitch.

Style presets (Noir, Blockbuster, Horror, Music video, Documentary, Western, Dreamscape) set several options at once. Settings are saved in your browser.

## Files

- `index.html`: layout and styles
- `main.js`: renderer, camera, input, story beats, per-frame loop
- `world.js`: pitch parsing and set builders (city, coast, space)
- `options.js`: every option, the style presets, and saving
- `ui.js`: builds the options panel from the option list
- `grade.js`: colour grades, grain, and vignette shader
