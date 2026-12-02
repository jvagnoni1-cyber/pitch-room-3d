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
- `assets.js`: the model manifest (file, scale, facing) and the loader. Models that fail to load fall back to the procedural art.
- `assets/`: models and textures (all CC0) from the KayKit and Quaternius packs, grouped by pack. See `assets/LICENSES.md`.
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

## Adding models

Each model in `assets.js` has a `file`, a `scale` (to bring the pack's units to metres) and an optional `rot` (a Y-rotation in radians, to fix facing). To add a pack, copy its glTF files and their `.bin` and texture files into a folder under `assets/`, add entries to `MANIFEST`, then call `kit('key')` or `kitOr('key', fallback)` from a builder.

## Known limits

- Most of the set is still procedural: the campsite tents and chairs, the hiker, the TV, the boat, the coast and space sets, and the ATV.
- The KayKit models were measured and loaded in Node, but not yet looked at in a browser. Facing and placement are unverified for everything except the cars (which were checked from their wheel positions). The furniture (couch, armchair) may need a `rot` of π if sitters end up facing the wall. The new Fantasy bookcase is on the living-room wall with a guessed facing and may need a `rot` too.
- The space set uses Space Base pieces for the landing pads, lander, solar panels and turbine, but the rotating station and the crates are still procedural.
- Not used yet: the Adventurers characters (their rig would need an animation mixer to play the idle clips), the Bestiary monsters (no set has a monster role yet, and its licence does not allow the files to be shipped as standalone assets), the Downtown street tiles and props (their textures are large), the SBS textures, and the Godot sky shader (no licence file, so it is not copied in).
- The FBX packs (characters, weapons) and the Brackeys and Binbun effects are not used yet. The FBX pack has no licence file, and the Binbun pack is a Godot project.
- Collision uses simple circles, so tight spaces can feel rough.
- Performance depends on the machine. Use the Quality option (Low for older school laptops) and turn off shadows if the frame rate drops.
