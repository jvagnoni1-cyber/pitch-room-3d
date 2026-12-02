import * as THREE from 'three';
import { SET_CFG, SET_BUILDERS, makeContext, addProp, addVehicle } from './sets.js';
import { kit, kitOr } from './assets.js';

const BUILDING_KEYS = ['city/building_A', 'city/building_B', 'city/building_C', 'city/building_D',
  'city/building_E', 'city/building_F', 'city/building_G', 'city/building_H'];
import { buildPalm, buildUmbrella, buildCrate, buildAntenna, buildCampChair } from './props.js';
import { buildSportsCar, buildPoliceCar, buildVan } from './vehicles.js';

// Each biome is a set template. The pitch's keywords pick one and tint the mood.
// Word stems match at the start of a word, so "rain" also matches "rainy".
const BIOMES = {
  city: {
    words: ['city', 'neon', 'noir', 'street', 'detective', 'heist', 'bank', 'cyber', 'night', 'taxi', 'alley', 'downtown', 'gang', 'police', 'crime', 'rain'],
    sky: 0x05060d, fog: 0x0b0d1c, density: 0.012,
    ground: 0x161926, hemiSky: 0x3a4a7a, hemiGround: 0x101018, sun: 0x8aa0ff, sunI: 0.5,
    accents: [0xff2d75, 0x2de2ff, 0xffb13b],
    beacons: [[0, -18], [40, 0], [0, -60]],
  },
  coast: {
    words: ['sea', 'ocean', 'lighthouse', 'ship', 'island', 'storm', 'pirate', 'coast', 'beach', 'boat', 'harbour', 'harbor', 'fishing', 'wave', 'sailor'],
    sky: 0x3b6a8a, fog: 0x9cc3d3, density: 0.006,
    ground: 0xd8c08a, hemiSky: 0xbfe0f0, hemiGround: 0x8a7a5a, sun: 0xffe2b0, sunI: 1.4,
    accents: [0xffd27a, 0xffffff, 0xff7b54],
    beacons: [[0, -10], [18, -22], [-6, -34]],
  },
  space: {
    words: ['space', 'station', 'alien', 'mars', 'orbit', 'robot', 'planet', 'starship', 'moon', 'galaxy', 'astronaut', 'colony', 'asteroid'],
    sky: 0x000005, fog: 0x000008, density: 0.0015,
    ground: 0x1a1f2b, hemiSky: 0x303a60, hemiGround: 0x05050a, sun: 0xdde6ff, sunI: 0.9,
    accents: [0x7cff6b, 0x6bd8ff, 0xff6bd8],
    beacons: [[0, -12], [15, -25], [-10, -40]],
  },
  camp: {
    words: ['camp', 'tent', 'forest', 'hike', 'hiking', 'river', 'canoe', 'mountain', 'wilderness', 'campfire', 'lake', 'woods', 'trail', 'backpack', 'outdoor'],
    ...SET_CFG.camp,
  },
  race: {
    words: ['race', 'racing', 'racer', 'track', 'drift', 'speed', 'drag', 'pit', 'garage', 'chase', 'grand prix', 'car', 'police'],
    ...SET_CFG.race,
  },
  home: {
    words: ['home', 'house', 'apartment', 'living', 'family', 'couch', 'sofa', 'kitchen', 'flat', 'lounge', 'domestic', 'suburb', 'room', 'tv', 'sitcom', 'roommate'],
    ...SET_CFG.home,
  },
};

// Mood words add weather and light on top of the biome.
const MOODS = {
  rain: ['rain', 'storm', 'flood', 'monsoon', 'wet'],
  haunt: ['haunt', 'ghost', 'fog', 'mist', 'grave', 'cursed', 'horror', 'dead'],
  heat: ['desert', 'summer', 'heat', 'sun', 'dust', 'western', 'beach'],
};

const PALETTES = {
  neon: [0xff2d75, 0x2de2ff, 0xc8ff3b, 0xff6bd8],
  pastel: [0xffb3c6, 0xbde0fe, 0xcdb4db, 0xffe5b4],
  mono: [0xffffff, 0xbfc5d2, 0x7b8294],
  acid: [0x7cff00, 0xff00c8, 0xfff200],
};

const RAIN_COUNT = { low: 1200, medium: 2400, high: 3500 };
const DUST_COUNT = { low: 500, medium: 900, high: 1200 };
const STAR_COUNT = { off: 0, low: 800, high: 2500 };

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Small seeded random so the same pitch and re-roll always build the same set.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function parsePitch(text) {
  const raw = (text || '').trim() || 'a quiet film';
  const clean = raw.toLowerCase();
  const seed = hash(clean);

  let biome = null;
  let best = 0;
  for (const [name, b] of Object.entries(BIOMES)) {
    const hits = b.words.filter((w) => new RegExp(`\\b${escapeRe(w)}`).test(clean)).length;
    if (hits > best) { best = hits; biome = name; }
  }
  if (!biome) biome = ['city', 'coast', 'space', 'camp', 'race', 'home'][seed % 6];

  const mood = {};
  for (const [k, words] of Object.entries(MOODS)) {
    mood[k] = words.some((w) => new RegExp(`\\b${escapeRe(w)}`).test(clean));
  }
  return { text: raw, seed, biome, mood };
}

function makeParticles(c, kind, count, color, opacity, fall, size) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 120;
    pos[i * 3 + 1] = Math.random() * 60;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 120;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false });
  const points = new THREE.Points(geo, mat);
  c.g.add(points);
  c.fx = { kind, points, pos, count, fall };
}

// ---------- City ----------

function buildCity(c) {
  const { g, R, o, cfg, anims } = c;

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(900, 900),
    new THREE.MeshStandardMaterial({ color: cfg.ground, roughness: 0.3, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  g.add(ground);

  const blockGeo = new THREE.BoxGeometry(1, 1, 1);
  const blockMat = new THREE.MeshStandardMaterial({ color: 0x191c2c, roughness: 0.5, metalness: 0.1 });

  // Grid of blocks with open streets at x = 0 and z = 0. Density decides how many survive.
  for (let gx = -7; gx <= 7; gx++) {
    for (let gz = -7; gz <= 7; gz++) {
      if (gx === 0 || gz === 0 || R() > o.density) continue;
      const w = 8 + R() * 3;
      const d = 8 + R() * 3;
      const h = 6 + R() ** 2 * 50;
      const x = gx * 22 + (R() - 0.5) * 4;
      const z = gz * 22 + (R() - 0.5) * 4;

      // KayKit building when it loaded, otherwise a plain box block.
      const turn = Math.floor(R() * 4) * (Math.PI / 2);
      const kb = kit(BUILDING_KEYS[Math.floor(R() * BUILDING_KEYS.length)]);
      if (kb) {
        kb.position.set(x, 0, z);
        kb.rotation.y = turn;
        g.add(kb);
        c.obs.push({ x, z, r: kb.userData.obstacle });
        if (R() < o.neon) addNeon(c, x, z, 9.4, 9.4, kb.userData.height, turn);
        continue;
      }
      const b = new THREE.Mesh(blockGeo, blockMat);
      b.scale.set(w, h, d);
      b.position.set(x, h / 2, z);
      g.add(b);
      c.obs.push({ x, z, r: Math.max(w, d) / 2 * 1.02 });
      if (R() < o.neon) addNeon(c, x, z, w, d, h);
    }
  }

  // Street lamps along the x = -7 side of the main street.
  for (let i = 0; i < o.lamps; i++) {
    const z = (i - 3) * 24 + 12;
    const post = kit('city/streetlight');
    if (post) { post.position.set(-7, 0, z); g.add(post); }
    const lamp = new THREE.PointLight(0xffb36b, 30, 70, 1.5);
    lamp.position.set(-7, post ? 4.3 : 7, z);
    g.add(lamp);
    c.lamps.push(lamp);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0 })
    );
    bulb.position.copy(lamp.position);
    g.add(bulb);
  }

  // Parked cars along the street. Two of them can be driven.
  addVehicle(c, kitOr('city/car_sedan', () => buildSportsCar(0xff3d5a, 0x2de2ff)), -6, -30, 0);
  addVehicle(c, kitOr('city/car_taxi', () => buildVan(0xf6c31a)), 6, 40, Math.PI);
  addVehicle(c, kitOr('city/car_police', buildPoliceCar), -6, 60, 0, { drivable: true, maxSpeed: 22, accel: 16, turn: 2.0 });
  addVehicle(c, kitOr('city/car_hatchback', () => buildSportsCar(0xf2f4f7, 0x1d3f7a, { underglowColor: 0x5ec8ff })), 6, -70, Math.PI, { drivable: true, maxSpeed: 24, accel: 18, turn: 2.2 });
}

function addNeon(c, x, z, w, d, h, rot = 0) {
  const { g, R, accents, anims } = c;
  const color = accents[Math.floor(R() * accents.length)];
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.6, 1.4 + R() * 2),
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
  );
  // Sits on the front face of the block, turned with the block.
  const out = d / 2 + 0.05;
  sign.position.set(x + Math.sin(rot) * out, 4 + R() * Math.max(1, h - 8), z + Math.cos(rot) * out);
  sign.rotation.y = rot;
  g.add(sign);
  if (R() < 0.3) {
    const phase = R() * 20;
    anims.push((t) => { sign.visible = Math.sin(t * 7 + phase) > -0.6; });
  }
}

// ---------- Coast ----------

function buildCoast(c) {
  const { g, R, o, cfg, anims } = c;

  const sand = new THREE.Mesh(
    new THREE.CircleGeometry(45, 64),
    new THREE.MeshStandardMaterial({ color: cfg.ground, roughness: 1 })
  );
  sand.rotation.x = -Math.PI / 2;
  g.add(sand);

  // Sea: vertices bob in a sum of sine waves. Wave height is read live.
  const seaGeo = new THREE.PlaneGeometry(900, 900, 120, 120);
  seaGeo.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(
    seaGeo,
    new THREE.MeshStandardMaterial({ color: 0x1d6a8f, roughness: 0.15, metalness: 0.3 })
  );
  sea.position.y = -1.2;
  g.add(sea);
  const base = seaGeo.attributes.position.array.slice();
  anims.push((t, dt, live) => {
    const p = seaGeo.attributes.position.array;
    const amp = live.waves;
    for (let i = 0; i < p.length; i += 3) {
      p[i + 1] = (Math.sin(base[i] * 0.05 + t * 1.3) * 0.35 + Math.cos(base[i + 2] * 0.04 + t) * 0.3) * amp;
    }
    seaGeo.attributes.position.needsUpdate = true;
    seaGeo.computeVertexNormals();
  });

  // Lighthouse with a rotating beam.
  const lh = new THREE.Group();
  lh.position.set(34, 0, -40);
  const tower = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 2, 28, 24),
    new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6 })
  );
  tower.position.y = 14;
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(1.72, 1.72, 4, 24),
    new THREE.MeshStandardMaterial({ color: 0xc62828 })
  );
  band.position.y = 12;
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(1.3, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe08a })
  );
  lantern.position.y = 29;
  const beam = new THREE.SpotLight(0xffe08a, 500, 260, 0.2, 0.6, 1.5);
  beam.position.y = 29;
  beam.target.position.set(40, -20, 0);
  lh.add(tower, band, lantern, beam, beam.target);
  g.add(lh);
  c.beams.push(beam);
  c.obs.push({ x: 34, z: -40, r: 2.2 });
  anims.push((t) => {
    beam.target.position.set(34 + Math.cos(t * 0.7) * 60, -20, -40 + Math.sin(t * 0.7) * 60);
  });

  // Boat bobbing out on the water.
  if (o.boat) {
    const boat = new THREE.Group();
    boat.position.set(-52, -0.9, 20);
    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(8, 2, 3),
      new THREE.MeshStandardMaterial({ color: 0x5a3a22, roughness: 0.8 })
    );
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(3, 2, 2),
      new THREE.MeshStandardMaterial({ color: 0xeeeeee })
    );
    cabin.position.set(-1, 2, 0);
    boat.add(hull, cabin);
    g.add(boat);
    anims.push((t) => {
      boat.position.y = -0.9 + Math.sin(t * 1.1) * 0.2;
      boat.rotation.z = Math.sin(t * 0.8) * 0.05;
    });
  }

  // Rocks ringing the island.
  const rockGeo = new THREE.IcosahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x4a4f55, roughness: 0.9, flatShading: true });
  for (let i = 0; i < o.rocks; i++) {
    const a = R() * Math.PI * 2;
    const r = 50 + R() * 45;
    const s = 2 + R() * 4;
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.scale.set(s * (1 + R()), s * 0.6, s * (1 + R()));
    rock.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    g.add(rock);
    c.obs.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, r: s * 0.9 });
  }

  // Palms and a beach umbrella with two chairs, out of the way of the beacons.
  for (const [x, z] of [[-20, 12], [22, 8], [-28, -10]]) addProp(c, buildPalm(0x3f8f4a), x, z, R() * 6);
  addProp(c, buildUmbrella(0xff7b54), 10, 14, 0);
  addProp(c, buildCampChair(0x2f6b9a), 8.4, 14.2, -Math.PI / 2 + 0.2, 0.4);
  addProp(c, buildCampChair(0xf2c230), 11.6, 14.2, Math.PI / 2 - 0.2, 0.4);
}

// ---------- Space ----------

function buildSpace(c) {
  const { g, R, o, cfg, anims } = c;

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: cfg.ground, roughness: 0.4, metalness: 0.2 })
  );
  floor.rotation.x = -Math.PI / 2;
  const grid = new THREE.GridHelper(400, 80, cfg.accents[1], 0x243049);
  grid.position.y = 0.02;
  g.add(floor, grid);

  // Rotating station: ring, hub, spokes, and a glowing core light.
  const metal = new THREE.MeshStandardMaterial({ color: 0xb8c4d6, metalness: 0.3, roughness: 0.4 });
  const station = new THREE.Group();
  station.position.set(0, 22, -70);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(18, 2.2, 16, 80), metal);
  ring.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(4, 4, 14, 24), metal);
  const core = new THREE.PointLight(cfg.accents[1], 300, 120, 1.5);
  station.add(ring, hub, core);
  for (let k = 0; k < 4; k++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(36, 0.8, 0.8), metal);
    spoke.rotation.y = (k * Math.PI) / 4;
    station.add(spoke);
  }
  g.add(station);
  anims.push((t) => { station.rotation.y = t * 0.15; });

  if (o.planet) {
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(120, 64, 48),
      new THREE.MeshStandardMaterial({ color: cfg.accents[2], roughness: 0.9, fog: false })
    );
    planet.position.set(-260, 140, -420);
    g.add(planet);
  }

  const starCount = STAR_COUNT[o.stars] ?? 0;
  if (starCount > 0) {
    const sp = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const u = Math.random() * 2 - 1;
      const th = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      sp[i * 3] = 900 * s * Math.cos(th);
      sp[i * 3 + 1] = 900 * u;
      sp[i * 3 + 2] = 900 * s * Math.sin(th);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    g.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.5, sizeAttenuation: false, fog: false })));
  }

  // Blinking antenna pillars. Density thins them out.
  for (let i = 0; i < 14; i++) {
    const x = (R() - 0.5) * 120;
    const z = (R() - 0.5) * 120;
    if (Math.hypot(x, z) < 12) continue;
    const h = 6 + R() * 18;
    const keep = R() < o.density;
    if (!keep) continue;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, h, 12), metal);
    pillar.position.set(x, h / 2, z);
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.5, 12, 8),
      new THREE.MeshBasicMaterial({ color: c.accents[i % c.accents.length] })
    );
    tip.position.set(x, h + 0.5, z);
    g.add(pillar, tip);
    c.obs.push({ x, z, r: 1.3 });
    const phase = R() * 6;
    anims.push((t) => { tip.visible = Math.sin(t * 3 + phase) > -0.2; });
  }

  // Crates and antennas around the outside of the landing zone.
  for (let i = 0; i < 8; i++) {
    const a = R() * Math.PI * 2;
    const r = 26 + R() * 30;
    addProp(c, buildCrate([0x6b7a8f, 0x8a6a4a, 0x4a7a6a][i % 3]), Math.cos(a) * r, Math.sin(a) * r, R() * 6);
  }
  for (const [x, z] of [[-30, 10], [28, -30]]) addProp(c, buildAntenna(c.accents[1]), x, z, 0);

  // Landing kit from Space Base: two pads, a lander, solar panels and a wind turbine.
  // Each piece gets its model's own collision radius. Missing models are skipped.
  const landingKit = [
    ['space/landingpad_small', -6, 6, 0],
    ['space/landingpad_small', 9, -8, 0.5],
    ['space/lander_A', -13, -12, 0.8],
    ['space/solarpanel', -9, -15, 0.7],
    ['space/solarpanel', 10, 12, -0.4],
    ['space/windturbine_low', 17, 12, 0],
  ];
  for (const [key, x, z, rot] of landingKit) {
    const m = kit(key);
    if (m) addProp(c, m, x, z, rot);
  }
}

// ---------- Entry point ----------

// opts is the live options object. Values read in update() respond without a rebuild.
export function buildWorld(group, spec, opts) {
  const baseCfg = BIOMES[spec.biome];
  const accents = PALETTES[opts.palette] || baseCfg.accents;
  const cfg = { ...baseCfg, accents, spawn: spec.biome === 'home' ? [0, 3.6] : [0, 10] };

  const R = rng(spec.seed + (opts.seedOffset | 0) * 7919);
  const c = makeContext(group, R, cfg, opts);
  c.accents = accents;

  if (spec.biome === 'city') buildCity(c);
  else if (spec.biome === 'coast') buildCoast(c);
  else if (spec.biome === 'space') buildSpace(c);
  else SET_BUILDERS[spec.biome](c);

  if (spec.biome === 'space') {
    makeParticles(c, 'dust', DUST_COUNT[opts.quality] ?? 900, cfg.accents[1], 0.6, 1.2, 0.2);
  } else if (spec.biome !== 'home') {
    makeParticles(c, 'rain', RAIN_COUNT[opts.quality] ?? 2400, 0xaed4ff, 0.45, 14, 0.12);
  }

  const { anims, lamps, beams, fx } = c;

  return {
    cfg,
    beacons: cfg.beacons,
    obstacles: c.obs,
    vehicles: c.veh,
    interactables: c.inter,
    update(t, dt, player, act, live) {
      for (const f of anims) f(t, dt, live);

      // Each light remembers the intensity it was built with, so the glow option scales from there.
      for (const l of lamps) {
        if (l.userData.base === undefined) l.userData.base = l.intensity;
        l.intensity = l.userData.base * live.lampGlow;
      }
      for (const b of beams) {
        if (b.userData.base === undefined) b.userData.base = b.intensity;
        b.intensity = b.userData.base * live.lampGlow;
      }

      if (fx) {
        // Dust is always on for space. Rain follows the weather level (0..1).
        const level = fx.kind === 'dust' ? 1 : live.rain;
        const active = Math.floor(fx.count * Math.min(1, level));
        fx.points.geometry.setDrawRange(0, active);
        if (active > 0) {
          const p = fx.pos;
          const drop = fx.fall * (1 + act * 0.5) * dt; // falls faster as the film progresses
          for (let i = 1; i < p.length; i += 3) {
            p[i] -= drop;
            if (p[i] < 0) p[i] += 60;
          }
          fx.points.geometry.attributes.position.needsUpdate = true;
          fx.points.position.set(player.x, 0, player.z);
        }
      }
    },
  };
}
