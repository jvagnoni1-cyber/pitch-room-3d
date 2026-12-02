# Pitch Room 3D

Type a film pitch and the game builds a 3D set around it. Keywords pick the set: a neon city, a storm coast, a space station, a forest campsite, a street race or a living room. Mood words set the weather. Three beacons walk you through the story: setup, midpoint, climax.

Built with Three.js. No install, no build step, no API keys.

## Run it

Browsers block ES module imports from `file://`, so serve the folder:

```bash
cd pitch-room-3d
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

Or open the GitHub Pages link for the repo once Pages is enabled (Settings > Pages, source: `main` branch, root folder).

## Controls

- Click the scene to take the mouse. Esc releases it.
- Mouse moves the camera around the hiker.
- WASD moves relative to the camera. Shift runs.
- E sits on a seat or gets into a vehicle, and E again gets out. The prompt appears when you are close enough.
- Driving: W accelerates, S brakes then reverses, A and D steer.
- Walk into each beacon to move through the acts.

## Sets

- **Neon city:** blocks, neon signs, street lamps, parked cars (two drive).
- **Storm coast:** animated sea, lighthouse with a sweeping beam, boat, rocks, palms.
- **Space station:** rotating station, starfield, dust, blinking antenna pillars.
- **Forest campsite:** pines, river and canoe, tents, campfire with four chairs to sit on, an ATV to ride.
- **Street race:** lane markings, barriers, cones, parked sports, muscle and police cars (two drive), a van.
- **Living room:** sofa and armchair to sit on, TV, sideboard, bookshelf, coffee table, lamps, plants and wall shelves. The room has walls and walkable limits.

Pitch keywords pick the set. The Options panel can override it.

## Options

The Options panel covers camera and lens (including camera distance and whether the hiker is shown), picture, time and weather, story, set design, and performance (including shadows). Most options apply instantly. Set type, density, palette, quality and story structure rebuild the set from your pitch.

Style presets (Noir, Blockbuster, Horror, Music video, Documentary, Western, Dreamscape) set several options at once. Settings are saved in your browser.

## Files

- `index.html`: layout, styles, and the preset buttons
- `main.js`: renderer, orbit camera, input, player states (walk, sit, drive), collision, shadows, story beats, per-frame loop
- `world.js`: pitch parsing, set selection, and the city, coast and space builders
- `sets.js`: the campsite, street race and living room builders, with their collision circles, vehicles and interactables
- `kit.js`: shared materials, cached geometry and helper functions
- `props.js`: camping and street props (tents, pines, lamps, cones and so on)
- `vehicles.js`: sports, muscle and police cars, a van, an ATV, a canoe and a raft
- `furniture.js`: sofa, armchair, TV, bookshelf, lamps, plants and other interior pieces
- `character.js`: the hiker rig, with walk, run, idle and sit poses
- `options.js`: every option, the style presets, and saving
- `ui.js`: builds the options panel from the option list
- `grade.js`: colour grades, grain, and vignette shader

## Known limits

- The models are procedural: built from primitives in code, not sculpted assets. They are stylised, not photoreal.
- Collision uses simple circles, so tight spaces can feel rough.
- Performance depends on the machine. Use the Quality option (Low for older school laptops) and turn off shadows if the frame rate drops.
