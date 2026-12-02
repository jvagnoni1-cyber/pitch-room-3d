import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { parsePitch, buildWorld } from './world.js';
import { DEFAULTS, STYLES, loadOptions, saveOptions, needsRebuild } from './options.js';
import { GradeShader, GRADE_MODES } from './grade.js';
import { mountOptions } from './ui.js';
import { buildHiker, animateHiker, faceHiker, setHikerVisible } from './character.js';
import { loadKit } from './assets.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const pitchBox = $('pitch');
const statusEl = $('status');
const captionEl = $('caption');
const labelsEl = $('labels');
const hintEl = $('hint');
const promptEl = $('prompt');
const barTop = $('bar-top');
const barBottom = $('bar-bottom');
const optsPanel = $('options');
const optsRoot = $('opt-groups');
const styleSel = $('style');

// The one options object. Panel changes mutate it in place, so world code sees them.
const opts = loadOptions();

const PLAYER_R = 0.42;                 // body radius used for collisions
const DEFAULT_BOUNDS = { minX: -420, maxX: 420, minZ: -420, maxZ: 420 };
const SUN_OFFSET = new THREE.Vector3(-30, 60, 20);
const SHADOW_SIZE = { low: 1024, medium: 2048, high: 2048 };

const WRAP = 'Film wrapped. Hit "Build the set" or re-roll for another take.';
const STRUCTURES = {
  three: {
    beacons: [0, 1, 2],
    labels: ['I', 'II', 'III'],
    stages: [
      { caption: 'Act I (setup): the world as pitched. Walk to the first beacon.', fog: 0, storm: 0 },
      { caption: 'Act II (midpoint): stakes rise and the fog thickens. Walk to the second beacon.', fog: 1, storm: 0 },
      { caption: 'Act III (climax): the storm hits. Walk to the last beacon.', fog: 1, storm: 1 },
      { caption: WRAP, fog: 1, storm: 1 },
    ],
  },
  two: {
    beacons: [0, 2],
    labels: ['I', 'II'],
    stages: [
      { caption: 'Act I (setup): the world as pitched. Walk to the first beacon.', fog: 0, storm: 0 },
      { caption: 'Act II (climax): the storm hits with no midpoint. Walk to the last beacon.', fog: 1, storm: 1 },
      { caption: WRAP, fog: 1, storm: 1 },
    ],
  },
  one: {
    beacons: [1],
    labels: ['Beat'],
    stages: [
      { caption: 'Single beat: the whole film in one walk. Reach the beacon.', fog: 0.5, storm: 0 },
      { caption: WRAP, fog: 0.5, storm: 0 },
    ],
  },
};

const LENS_FOV = { wide: 75, standard: 60, tele: 38, tight: 22 };
const LETTERBOX = { off: 0, '239': 2.39, '185': 1.85 };
const QUALITY_PIXELS = { low: 1, medium: 1.5, high: 2 };
const TIME = {
  day: { tint: [1, 1, 1], sun: 1, color: null },
  dawn: { tint: [1.25, 0.85, 0.7], sun: 0.9, color: 0xffb27a },
  dusk: { tint: [0.9, 0.55, 0.8], sun: 0.7, color: 0xff7a4a },
  night: { tint: [0.35, 0.4, 0.6], sun: 0.25, color: 0x8fb0ff },
};

// ---------- Renderer, scene, camera ----------

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060d);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1500);

const hemi = new THREE.HemisphereLight(0x3a4a7a, 0x101018, 1);
const sun = new THREE.DirectionalLight(0xffffff, 0.5);
sun.position.copy(SUN_OFFSET);
sun.shadow.camera.left = -40;
sun.shadow.camera.right = 40;
sun.shadow.camera.top = 40;
sun.shadow.camera.bottom = -40;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 260;
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
scene.add(hemi, sun, sun.target);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.6, 0.4, 0.85);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const gradePass = new ShaderPass(GradeShader);
composer.addPass(gradePass);

// ---------- State ----------

const worldGroup = new THREE.Group();
scene.add(worldGroup);

// The hiker lives outside the world group so rebuilding the set never removes them.
const hiker = buildHiker();
scene.add(hiker.root);
hiker.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

// Player: on foot ('walk'), seated ('sit') or behind the wheel ('drive').
const player = { pos: new THREE.Vector3(0, 0, 10), face: 0, state: 'walk', seat: null, veh: null, anim: 0 };
// Orbit camera: yaw turns around the player, pitch is how far above the player the camera sits.
const cam = { yaw: 0, pitch: 0.25 };
const camTarget = new THREE.Vector3();
const tmpP = new THREE.Vector3();

let obstacles = [];
let vehicles = [];
let interactables = [];
let bounds = DEFAULT_BOUNDS;
let actionQueued = false;
let mouseIdle = 9;
let moving = false;

const keys = {};
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();

let world = null;
let currentSpec = null;
let activePitch = pitchBox.value;
let beaconObjs = [];
let act = 0;              // number of beacons reached
let flash = 0;            // lightning flash level
let base = { hemi: 1, sun: 0.5, fog: 0.01 };
let stageCaption = '';
let titleUntil = 0;
let buildTimer = 0;

// ---------- Building ----------

function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}

function clearWorld() {
  for (const c of [...worldGroup.children]) {
    disposeTree(c);
    worldGroup.remove(c);
  }
  for (const b of beaconObjs) b.el.remove();
  beaconObjs = [];
}

function currentStructure() {
  return STRUCTURES[opts.structure] || STRUCTURES.three;
}

function currentStage() {
  const s = currentStructure();
  return s.stages[Math.min(act, s.stages.length - 1)];
}

function buildBeacons(list, labels) {
  list.forEach((xz, i) => {
    const grp = new THREE.Group();
    grp.position.set(xz[0], 0, xz[1]);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 7, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    shaft.position.y = 3.5;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.2, 0.08, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0xffd166 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1;
    grp.add(shaft, ring);
    worldGroup.add(grp);

    const el = document.createElement('div');
    el.className = 'label';
    el.textContent = labels[i];
    labelsEl.appendChild(el);

    beaconObjs.push({ grp, ring, el, xz, done: false });
  });
}

function setCaption(text) {
  captionEl.textContent = text;
}

function weatherState(spec) {
  let w = opts.weather;
  if (w === 'auto') {
    if (spec.mood.rain) w = 'rain';
    else if (spec.mood.haunt) w = 'fog';
    else w = spec.biome === 'city' || spec.biome === 'coast' ? 'rain' : 'clear';
  }
  const rain = ({ clear: 0, rain: 0.6, storm: 1, fog: 0.15 }[w] ?? 0) * opts.rainAmount;
  return { name: w, rain, fogMul: w === 'fog' ? 2.5 : 1, storm: w === 'storm' };
}

function build(text) {
  activePitch = text;
  const spec = parsePitch(text);
  if (opts.biome !== 'auto') spec.biome = opts.biome;
  currentSpec = spec;

  clearWorld();
  world = buildWorld(worldGroup, spec, opts);
  const cfg = world.cfg;
  obstacles = world.obstacles;
  vehicles = world.vehicles;
  interactables = world.interactables;
  bounds = cfg.bounds || DEFAULT_BOUNDS;

  // Every mesh in the set casts and receives the sun's shadow.
  worldGroup.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  const tod = TIME[opts.time] || TIME.day;
  const tint = (hex) => {
    const c = new THREE.Color(hex);
    c.r *= tod.tint[0];
    c.g *= tod.tint[1];
    c.b *= tod.tint[2];
    return c;
  };
  scene.background = tint(cfg.sky);
  scene.fog = new THREE.FogExp2(tint(cfg.fog), cfg.density);
  hemi.color.copy(tint(cfg.hemiSky));
  hemi.groundColor.copy(tint(cfg.hemiGround));
  sun.color.set(tod.color ?? (spec.mood.heat ? 0xffc27a : cfg.sun));
  sun.intensity = cfg.sunI * tod.sun;

  base = { hemi: 1, sun: cfg.sunI * tod.sun, fog: cfg.density };
  hemi.intensity = 1;

  const S = currentStructure();
  buildBeacons(S.beacons.map((i) => cfg.beacons[i]), S.labels);

  player.pos.set(cfg.spawn[0], 0, cfg.spawn[1]);
  player.face = 0;
  player.state = 'walk';
  player.seat = null;
  player.veh = null;
  player.anim = 0;
  cam.yaw = 0;
  cam.pitch = spec.biome === 'home' ? 0.12 : 0.25;
  act = 0;
  flash = 0;
  setHikerVisible(hiker, opts.showHiker);

  const wx = weatherState(spec);
  statusEl.textContent = `${spec.biome} · ${opts.time} · ${wx.name}`;

  stageCaption = S.stages[0].caption;
  if (opts.titleCard) {
    const title = spec.text.replace(/\s+/g, ' ').slice(0, 70);
    setCaption(`Now showing: ${title.charAt(0).toUpperCase()}${title.slice(1)}`);
    titleUntil = performance.now() + 4500;
  } else {
    setCaption(stageCaption);
    titleUntil = 0;
  }
}

function scheduleBuild() {
  clearTimeout(buildTimer);
  buildTimer = setTimeout(() => build(activePitch), 250);
}

// ---------- Options ----------

function layoutBars() {
  const a = LETTERBOX[opts.letterbox] || 0;
  let bar = 0;
  if (a) bar = Math.max(0, (window.innerHeight - window.innerWidth / a) / 2);
  barTop.style.height = `${bar}px`;
  barBottom.style.height = `${bar}px`;
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  layoutBars();
}

// Options that don't need a rebuild. Called on every change and at start.
function applyStatic() {
  const pr = Math.min(window.devicePixelRatio, QUALITY_PIXELS[opts.quality] || 2);
  renderer.setPixelRatio(pr);
  composer.setPixelRatio(pr);
  renderer.toneMappingExposure = opts.exposure;

  renderer.shadowMap.enabled = opts.shadows;
  sun.castShadow = opts.shadows;
  const size = SHADOW_SIZE[opts.quality] || 2048;
  if (sun.shadow.mapSize.x !== size) {
    sun.shadow.mapSize.set(size, size);
    if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  }

  camera.fov = LENS_FOV[opts.lens] || 60;
  camera.updateProjectionMatrix();
  labelsEl.style.display = opts.labels ? 'block' : 'none';
  hintEl.style.display = opts.showHint ? 'block' : 'none';
  if (player.state !== 'drive') setHikerVisible(hiker, opts.showHiker);
  resize();
}

function onChange(patch) {
  const rebuild = needsRebuild(patch);
  Object.assign(opts, patch);
  saveOptions(opts);
  if (rebuild) scheduleBuild();
  else applyStatic();
}

function renderOptions() {
  mountOptions(optsRoot, opts, onChange);
}

styleSel.addEventListener('change', () => {
  const preset = STYLES[styleSel.value];
  styleSel.value = '';
  if (!preset) return;
  const rebuild = needsRebuild(preset);
  Object.assign(opts, preset);
  saveOptions(opts);
  renderOptions();
  if (rebuild) scheduleBuild();
  else applyStatic();
});

$('opts-toggle').addEventListener('click', () => {
  optsPanel.classList.toggle('open');
});

$('reroll').addEventListener('click', () => {
  opts.seedOffset = (opts.seedOffset | 0) + 1;
  saveOptions(opts);
  build(activePitch);
});

$('reset').addEventListener('click', () => {
  Object.assign(opts, DEFAULTS);
  saveOptions(opts);
  renderOptions();
  applyStatic();
  build(activePitch);
});

// ---------- Input ----------

canvas.addEventListener('click', () => {
  if (document.pointerLockElement !== canvas) canvas.requestPointerLock();
});

document.addEventListener('mousemove', (e) => {
  if (document.pointerLockElement !== canvas) return;
  const k = 0.0022 * opts.sensitivity;
  const sign = opts.invertY ? -1 : 1;
  cam.yaw -= e.movementX * k;
  cam.pitch = THREE.MathUtils.clamp(cam.pitch + sign * e.movementY * k, -0.1, 1.2);
  mouseIdle = 0;
});

window.addEventListener('keydown', (e) => {
  if (['TEXTAREA', 'INPUT', 'SELECT'].includes(e.target.tagName)) return;
  keys[e.code] = true;
  if (e.code === 'KeyE' && !e.repeat) actionQueued = true;
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });
window.addEventListener('blur', () => { for (const k in keys) keys[k] = false; });

$('build').addEventListener('click', () => build(pitchBox.value));
pitchBox.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) build(pitchBox.value);
});
document.querySelectorAll('[data-pitch]').forEach((btn) => {
  btn.addEventListener('click', () => {
    pitchBox.value = btn.dataset.pitch;
    build(btn.dataset.pitch);
  });
});

window.addEventListener('resize', resize);

// ---------- Collision ----------

// Pushes p (anything with x and z) out of every collision circle it overlaps.
// skip lets a driven vehicle ignore its own circle. Returns true if anything was pushed.
function pushOut(p, r, skip = null) {
  let hit = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const ob of obstacles) {
      if (ob === skip) continue;
      const dx = p.x - ob.x;
      const dz = p.z - ob.z;
      const min = ob.r + r;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min) {
        const d = Math.sqrt(d2) || 1e-4;
        const push = min - d;
        p.x += (dx / d) * push;
        p.z += (dz / d) * push;
        hit = true;
      }
    }
  }
  return hit;
}

function clampBounds(p) {
  p.x = THREE.MathUtils.clamp(p.x, bounds.minX, bounds.maxX);
  p.z = THREE.MathUtils.clamp(p.z, bounds.minZ, bounds.maxZ);
}

// ---------- Player states ----------

function walkStep(dt) {
  const run = keys.ShiftLeft || keys.ShiftRight;
  const speed = opts.moveSpeed * (run ? 2 : 1) * dt;
  // Camera-relative axes, so W always goes where the camera looks.
  const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
  const rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
  let dx = 0, dz = 0;
  if (keys.KeyW) { dx += fx; dz += fz; }
  if (keys.KeyS) { dx -= fx; dz -= fz; }
  if (keys.KeyD) { dx += rx; dz += rz; }
  if (keys.KeyA) { dx -= rx; dz -= rz; }
  moving = dx !== 0 || dz !== 0;
  if (moving) {
    const len = Math.hypot(dx, dz);
    dx /= len;
    dz /= len;
    player.pos.x += dx * speed;
    player.pos.z += dz * speed;
    // The model faces -Z at rotation 0, so the yaw that faces (dx, dz) is atan2(-dx, -dz).
    player.face = Math.atan2(-dx, -dz);
  }
  pushOut(player.pos, PLAYER_R);
  clampBounds(player.pos);
}

// Car physics: throttle, brake or reverse, coasting, steering. Speed drops on a hit.
function driveStep(dt) {
  const v = player.veh;
  const thr = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
  if (thr > 0) {
    v.speed = Math.min(v.maxSpeed, v.speed + v.accel * dt);
  } else if (thr < 0) {
    if (v.speed > 0.5) v.speed = Math.max(0, v.speed - v.accel * 2 * dt);
    else v.speed = Math.max(-v.maxSpeed * 0.4, v.speed - v.accel * 0.6 * dt);
  } else {
    v.speed *= Math.max(0, 1 - 1.2 * dt);
  }

  // Heading grows to the left (+Y rotation). Steering flips when reversing, as in a real car.
  const steer = (keys.KeyA ? 1 : 0) - (keys.KeyD ? 1 : 0);
  const grip = Math.min(1, Math.abs(v.speed) / 4);
  if (v.speed !== 0) v.heading += steer * v.turn * grip * Math.sign(v.speed) * dt;

  v.x += -Math.sin(v.heading) * v.speed * dt;
  v.z += -Math.cos(v.heading) * v.speed * dt;
  tmpP.set(v.x, 0, v.z);
  if (pushOut(tmpP, v.ob.r, v.ob)) v.speed *= 0.3;
  clampBounds(tmpP);
  v.x = tmpP.x;
  v.z = tmpP.z;

  v.g.position.set(v.x, 0, v.z);
  v.g.rotation.y = v.heading;
  v.ob.x = v.x;
  v.ob.z = v.z;
  player.pos.set(v.x, 0, v.z);
  moving = Math.abs(v.speed) > 0.1;
}

function nearestInteractable() {
  let best = null;
  let bestD = Infinity;
  for (const it of interactables) {
    if (it.veh && it.veh.driven) continue;
    const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z);
    if (d < it.r && d < bestD) { best = it; bestD = d; }
  }
  return best;
}

function sitDown(it) {
  player.state = 'sit';
  player.seat = it.seat;
  player.pos.set(it.seat.x, 0, it.seat.z);
  player.face = it.seat.yaw;
  moving = false;
}

function standUp() {
  const s = player.seat;
  // The sitter faces out of the furniture, so standing up means stepping forward.
  player.pos.set(s.x - Math.sin(s.yaw) * 0.8, 0, s.z - Math.cos(s.yaw) * 0.8);
  pushOut(player.pos, PLAYER_R);
  clampBounds(player.pos);
  player.state = 'walk';
  player.seat = null;
}

function enterVehicle(v) {
  player.state = 'drive';
  player.veh = v;
  v.driven = true;
  v.speed = 0;
  setHikerVisible(hiker, false);
}

function exitVehicle() {
  const v = player.veh;
  // Step out on the driver's side (left of the heading).
  const lx = -Math.cos(v.heading);
  const lz = Math.sin(v.heading);
  player.pos.set(v.x + lx * 2.2, 0, v.z + lz * 2.2);
  pushOut(player.pos, PLAYER_R);
  clampBounds(player.pos);
  player.face = Math.atan2(-lx, -lz);
  v.driven = false;
  v.speed = 0;
  player.veh = null;
  player.state = 'walk';
  setHikerVisible(hiker, opts.showHiker);
}

function handleAction(near) {
  if (player.state === 'sit') standUp();
  else if (player.state === 'drive') exitVehicle();
  else if (near && near.kind === 'sit') sitDown(near);
  else if (near && near.kind === 'drive') enterVehicle(near.veh);
}

function updatePlayer(dt, t) {
  // Drive prompts follow the vehicle, which moves.
  for (const it of interactables) {
    if (it.veh) { it.x = it.veh.x; it.z = it.veh.z; }
  }

  const near = player.state === 'walk' ? nearestInteractable() : null;
  if (actionQueued) {
    actionQueued = false;
    handleAction(near);
  }

  let prompt = '';
  if (player.state === 'sit') prompt = 'E: Stand up';
  else if (player.state === 'drive') prompt = 'E: Get out';
  else if (near) prompt = `E: ${near.label}`;
  promptEl.textContent = prompt;
  promptEl.style.display = prompt ? 'block' : 'none';

  if (player.state === 'walk') walkStep(dt);
  else if (player.state === 'drive') driveStep(dt);
  else moving = false;

  const run = keys.ShiftLeft || keys.ShiftRight;
  const animTarget = player.state === 'walk' && moving ? (run ? 1 : 0.5) : 0;
  player.anim += (animTarget - player.anim) * Math.min(1, dt * 8);

  hiker.root.position.set(player.pos.x, 0, player.pos.z);
  faceHiker(hiker, dt, player.face);
  animateHiker(hiker, dt, t, player.anim, player.state === 'sit');
}

// ---------- Camera and sun ----------

function placeCamera(dt, t) {
  const driving = player.state === 'drive';
  // Behind the wheel, the camera drifts back behind the car once the mouse has been still.
  if (driving && mouseIdle > 1.2) {
    const h = player.veh.heading;
    const d = Math.atan2(Math.sin(h - cam.yaw), Math.cos(h - cam.yaw));
    cam.yaw += d * Math.min(1, dt * 1.8);
  }

  const dist = opts.camDistance * (driving ? 1.6 : 1);
  const bob = opts.headBob && moving ? Math.sin(t * 9) * 0.03 : 0;
  const lift = player.state === 'sit' ? 1.0 : driving ? 1.0 : 1.5;
  camTarget.set(player.pos.x, lift + bob, player.pos.z);

  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  camera.position.set(
    camTarget.x + Math.sin(cam.yaw) * cp * dist,
    Math.max(0.3, camTarget.y + sp * dist),
    camTarget.z + Math.cos(cam.yaw) * cp * dist,
  );
  // Keep the camera inside the room's side and back walls. The living room has no front wall,
  // so the camera may swing forward of the player's bounds. Otherwise it gets pushed onto the hiker.
  camera.position.x = THREE.MathUtils.clamp(camera.position.x, bounds.minX + 0.2, bounds.maxX - 0.2);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, bounds.minZ + 0.2, bounds.maxZ + 12);
}

// The sun follows the player so the shadow box always covers the area around them.
function updateSun() {
  sun.target.position.set(player.pos.x, 0, player.pos.z);
  sun.position.copy(sun.target.position).add(SUN_OFFSET);
}

// ---------- Story and per-frame effects ----------

function checkBeacons() {
  const b = beaconObjs[act];
  if (!b) return;
  if (Math.hypot(player.pos.x - b.xz[0], player.pos.z - b.xz[1]) < 3) {
    b.done = true;
    act++;
    stageCaption = currentStage().caption;
    if (!titleUntil) setCaption(stageCaption);
  }
}

// Stage effects: midpoint fog and dimmer light, storm lightning and bloom at the climax.
function applyActLook(dt, stage, wx) {
  const k = Math.min(1, dt * 2);
  const fogT = base.fog * (1 + stage.fog * (opts.midFog - 1)) * wx.fogMul * opts.fogMult;
  const sunT = base.sun * (1 - 0.4 * stage.fog);
  const bloomT = opts.bloom * (0.6 + 0.3 * stage.fog + 0.4 * stage.storm);

  scene.fog.density += (fogT - scene.fog.density) * k;
  sun.intensity += (sunT - sun.intensity) * k;
  bloom.strength += (bloomT - bloom.strength) * k;

  const stormOn = stage.storm || wx.storm;
  if (opts.lightning && stormOn && Math.random() < dt * opts.lightningRate * 0.6) flash = 1;
  flash = Math.max(0, flash - dt * 2.5);
  hemi.intensity = base.hemi + flash * 2.5;

  const shake = opts.shake * flash;
  camera.position.x += (Math.random() - 0.5) * 0.08 * shake;
  camera.position.y += (Math.random() - 0.5) * 0.04 * shake;
}

function updateLabels(t) {
  beaconObjs.forEach((b, i) => {
    b.ring.scale.setScalar(1 + Math.sin(t * 3 + i) * 0.08);
    tmp.set(b.xz[0], 8, b.xz[1]).project(camera);
    const onScreen = Math.abs(tmp.z) < 1;
    b.el.style.display = onScreen && opts.labels ? 'block' : 'none';
    if (onScreen) {
      const x = (tmp.x * 0.5 + 0.5) * window.innerWidth;
      const y = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
      b.el.style.transform = `translate(${x}px, ${y}px)`;
    }
    b.el.classList.toggle('done', b.done);
  });
}

function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  mouseIdle += dt;

  if (world && currentSpec) {
    const wx = weatherState(currentSpec);
    updatePlayer(dt, t);
    world.update(t, dt, player.pos, act, { rain: wx.rain, waves: opts.waves, lampGlow: opts.lampGlow });
    checkBeacons();
    placeCamera(dt, t);
    applyActLook(dt, currentStage(), wx);
    updateSun();
  } else {
    placeCamera(dt, t);
  }
  camera.lookAt(camTarget);

  if (titleUntil && performance.now() > titleUntil) {
    titleUntil = 0;
    setCaption(stageCaption);
  }

  gradePass.uniforms.mode.value = GRADE_MODES[opts.grade] ?? 0;
  gradePass.uniforms.grain.value = opts.grain;
  gradePass.uniforms.vignette.value = opts.vignette;
  gradePass.uniforms.time.value = t;

  camera.updateMatrixWorld();
  updateLabels(t);
  composer.render();
  requestAnimationFrame(frame);
}

// ---------- Start ----------

renderOptions();
applyStatic();
statusEl.textContent = 'Loading models…';
frame();
// Models load in parallel, then the first set is built. A model that fails to load falls back to procedural art.
loadKit().then((n) => {
  console.info(`KayKit models loaded: ${n}`);
  build(activePitch);
});
