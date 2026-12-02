// Every knob the options panel shows.
// scope 'live' applies immediately; 'rebuild' regenerates the set from the pitch.

export const DEFAULTS = {
  // camera
  lens: 'standard', moveSpeed: 7, sensitivity: 1, headBob: false, invertY: false, camDistance: 5, showHiker: true,
  // picture
  grade: 'none', exposure: 1.1, bloom: 1, grain: 0, vignette: 0.3, letterbox: 'off', fogMult: 1,
  // time and weather
  time: 'day', weather: 'auto', rainAmount: 1, lightning: true, lightningRate: 0.35, shake: 1,
  // story
  structure: 'three', midFog: 1.8, labels: true, titleCard: true,
  // set design
  biome: 'auto', palette: 'auto', density: 0.85, neon: 0.6, lamps: 6, lampGlow: 1,
  rocks: 24, waves: 1, boat: true, planet: true, stars: 'high',
  // performance and UI
  quality: 'high', shadows: true, showHint: true,
  // hidden: bumped by the re-roll button
  seedOffset: 0,
};

const range = (key, label, min, max, step, scope = 'live') => ({ key, label, type: 'range', min, max, step, scope });
const select = (key, label, choices, scope = 'live') => ({ key, label, type: 'select', choices, scope });
const toggle = (key, label, scope = 'live') => ({ key, label, type: 'toggle', scope });

export const GROUPS = [
  {
    title: 'Camera & lens',
    open: true,
    items: [
      select('lens', 'Lens', [
        ['wide', 'Wide (75°)'], ['standard', 'Standard (60°)'], ['tele', 'Tele (38°)'], ['tight', 'Tight macro (22°)'],
      ]),
      range('moveSpeed', 'Walk speed', 3, 20, 1),
      range('camDistance', 'Camera distance', 2, 12, 0.5),
      range('sensitivity', 'Mouse sensitivity', 0.5, 3, 0.1),
      toggle('showHiker', 'Show the hiker (off = free camera)'),
      toggle('headBob', 'Handheld head bob'),
      toggle('invertY', 'Invert mouse Y'),
    ],
  },
  {
    title: 'Picture',
    items: [
      select('grade', 'Colour grade', [
        ['none', 'None'], ['tealOrange', 'Teal & orange'], ['bleach', 'Bleach bypass'],
        ['mono', 'Black & white'], ['vintage', 'Vintage sepia'],
      ]),
      range('exposure', 'Exposure', 0.5, 2, 0.05),
      range('bloom', 'Bloom / glow', 0, 2, 0.05),
      range('grain', 'Film grain', 0, 1, 0.05),
      range('vignette', 'Vignette', 0, 1, 0.05),
      select('letterbox', 'Letterbox', [['off', 'Off'], ['239', '2.39:1 scope'], ['185', '1.85:1 widescreen']]),
      range('fogMult', 'Fog thickness', 0, 3, 0.1),
    ],
  },
  {
    title: 'Time & weather',
    items: [
      select('time', 'Time of day', [['day', 'Day'], ['dawn', 'Dawn'], ['dusk', 'Dusk'], ['night', 'Night']]),
      select('weather', 'Weather', [
        ['auto', 'Auto (from pitch)'], ['clear', 'Clear'], ['rain', 'Rain'], ['storm', 'Storm'], ['fog', 'Fog'],
      ]),
      range('rainAmount', 'Rain amount', 0, 1, 0.05),
      toggle('lightning', 'Lightning'),
      range('lightningRate', 'Lightning frequency', 0, 1, 0.05),
      range('shake', 'Camera shake', 0, 1, 0.05),
    ],
  },
  {
    title: 'Story',
    items: [
      select('structure', 'Story structure', [
        ['three', 'Three-act (3 beacons)'], ['two', 'Two-act (no midpoint)'], ['one', 'Single beat (1 beacon)'],
      ], 'rebuild'),
      range('midFog', 'Midpoint fog boost', 1, 3, 0.1),
      toggle('labels', 'Show beacon labels'),
      toggle('titleCard', 'Title card on build'),
    ],
  },
  {
    title: 'Set design',
    items: [
      select('biome', 'Set type', [
        ['auto', 'Auto (from pitch)'], ['city', 'Neon city'], ['coast', 'Storm coast'], ['space', 'Space station'],
        ['camp', 'Forest campsite'], ['race', 'Street race'], ['home', 'Living room'],
      ], 'rebuild'),
      select('palette', 'Colour palette', [
        ['auto', 'Auto'], ['neon', 'Neon'], ['pastel', 'Pastel'], ['mono', 'Monochrome'], ['acid', 'Acid'],
      ], 'rebuild'),
      range('density', 'City density', 0.2, 1, 0.05, 'rebuild'),
      range('neon', 'Neon signs', 0, 1, 0.05, 'rebuild'),
      range('lamps', 'Street lamps', 0, 6, 1, 'rebuild'),
      range('lampGlow', 'Lamp & beam glow', 0, 2, 0.05),
      range('rocks', 'Rocks', 0, 40, 1, 'rebuild'),
      range('waves', 'Wave height', 0, 3, 0.05),
      toggle('boat', 'Boat', 'rebuild'),
      toggle('planet', 'Planet', 'rebuild'),
      select('stars', 'Starfield', [['off', 'Off'], ['low', 'Low'], ['high', 'High']], 'rebuild'),
    ],
  },
  {
    title: 'Performance',
    items: [
      select('quality', 'Quality', [['low', 'Low (school laptops)'], ['medium', 'Medium'], ['high', 'High']], 'rebuild'),
      toggle('shadows', 'Shadows from the sun'),
      toggle('showHint', 'Show controls hint'),
    ],
  },
];

// Style presets set several options at once. They are a quick way to see how the knobs combine.
export const STYLES = {
  noir: {
    grade: 'mono', grain: 0.35, vignette: 0.6, letterbox: '239', lightning: false,
    time: 'night', weather: 'rain', neon: 0.4, palette: 'mono', bloom: 0.5, exposure: 1, lens: 'standard', headBob: false,
  },
  blockbuster: {
    grade: 'tealOrange', bloom: 1.2, lens: 'standard', letterbox: '239', grain: 0, vignette: 0.2,
    exposure: 1.1, time: 'dusk', lightning: true, lightningRate: 0.2, headBob: false,
  },
  horror: {
    grade: 'bleach', fogMult: 2.5, midFog: 2.5, time: 'night', vignette: 0.8, grain: 0.5,
    lens: 'wide', lightning: true, lightningRate: 0.25, weather: 'fog', letterbox: 'off', headBob: true,
  },
  musicVideo: {
    palette: 'neon', bloom: 1.8, neon: 1, grade: 'none', lens: 'tight', letterbox: 'off',
    headBob: false, lightningRate: 0.5, time: 'night', lampGlow: 1.6,
  },
  documentary: {
    grade: 'none', lens: 'standard', grain: 0.1, vignette: 0, headBob: true, letterbox: 'off',
    bloom: 0.3, time: 'day', weather: 'clear', lightning: false, palette: 'auto', exposure: 1,
  },
  western: {
    grade: 'vintage', grain: 0.3, letterbox: '239', time: 'dusk', weather: 'clear', lens: 'tele',
    vignette: 0.5, bloom: 0.5, lightning: false,
  },
  dream: {
    palette: 'pastel', bloom: 1.6, fogMult: 1.5, waves: 2, grade: 'none', lens: 'tight',
    grain: 0.1, time: 'dawn', lampGlow: 1.5, lightning: false,
  },
};

export const STYLE_LABELS = {
  noir: 'Noir', blockbuster: 'Blockbuster', horror: 'Horror', musicVideo: 'Music video',
  documentary: 'Documentary', western: 'Western', dream: 'Dreamscape',
};

const STORAGE_KEY = 'pitchroom3d.options';
const REBUILD = new Set(GROUPS.flatMap((g) => g.items).filter((i) => i.scope === 'rebuild').map((i) => i.key));

export function needsRebuild(patch) {
  return Object.keys(patch).some((k) => REBUILD.has(k));
}

export function loadOptions() {
  const out = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    for (const k of Object.keys(DEFAULTS)) if (k in saved) out[k] = saved[k];
  } catch {
    // storage can be blocked (private mode); defaults still work
  }
  return out;
}

export function saveOptions(opts) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(opts));
  } catch {
    // ignore: options just won't persist
  }
}
