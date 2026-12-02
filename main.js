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

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const pitchBox = $('pitch');
const statusEl = $('status');
const captionEl = $('caption');
const labelsEl = $('labels');
const hintEl = $('hint');
const barTop = $('bar-top');
const barBottom = $('bar-bottom');
const optsPanel = $('options');
const optsRoot = $('opt-groups');
const styleSel = $('style');

// The one options object. Panel changes mutate it in place, so world code sees them.
const opts = loadOptions();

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

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05060d);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1500);
camera.rotation.order = 'YXZ';

const hemi = new THREE.HemisphereLight(0x3a4a7a, 0x101018, 1);
const sun = new THREE.DirectionalLight(0xffffff, 0.5);
sun.position.set(-40, 80, 30);
scene.add(hemi, sun);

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

const player = { pos: new THREE.Vector3(0, 1.7, 10), yaw: 0, pitch: 0 };
const keys = {};
const clock = new THREE.Clock();
const tmp = new THREE.Vector3();

let world = null;
let currentSpec = null;
let activePitch = pitchBox.value;
let beaconObjs = [];
let act = 0;              // number of beacons reached
let flash = 0;            // lightning flash level
let moving = false;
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
    else w = spec.biome === 'city' ? 'rain' : 'clear';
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

  player.pos.set(0, 1.7, 10);
  player.yaw = 0;
  player.pitch = 0;
  act = 0;
  flash = 0;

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
  camera.fov = LENS_FOV[opts.lens] || 60;
  camera.updateProjectionMatrix();
  labelsEl.style.display = opts.labels ? 'block' : 'none';
  hintEl.style.display = opts.showHint ? 'block' : 'none';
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
  player.yaw -= e.movementX * k;
  player.pitch = THREE.MathUtils.clamp(player.pitch - sign * e.movementY * k, -1.4, 1.4);
});

window.addEventListener('keydown', (e) => {
  if (['TEXTAREA', 'INPUT', 'SELECT'].includes(e.target.tagName)) return;
  keys[e.code] = true;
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

// ---------- Per-frame ----------

function step(dt) {
  const run = keys.ShiftLeft || keys.ShiftRight;
  const speed = opts.moveSpeed * (run ? 2 : 1) * dt;
  const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
  const rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw);
  let dx = 0, dz = 0;
  if (keys.KeyW) { dx += fx; dz += fz; }
  if (keys.KeyS) { dx -= fx; dz -= fz; }
  if (keys.KeyD) { dx += rx; dz += rz; }
  if (keys.KeyA) { dx -= rx; dz -= rz; }
  moving = dx !== 0 || dz !== 0;
  if (moving) {
    const len = Math.hypot(dx, dz);
    player.pos.x += (dx / len) * speed;
    player.pos.z += (dz / len) * speed;
  }
  player.pos.x = THREE.MathUtils.clamp(player.pos.x, -420, 420);
  player.pos.z = THREE.MathUtils.clamp(player.pos.z, -420, 420);
}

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

  step(dt);
  camera.position.copy(player.pos);
  if (opts.headBob && moving) camera.position.y += Math.sin(t * 9) * 0.04;
  camera.rotation.set(player.pitch, player.yaw, 0);

  if (world && currentSpec) {
    const wx = weatherState(currentSpec);
    world.update(t, dt, player.pos, act, { rain: wx.rain, waves: opts.waves, lampGlow: opts.lampGlow });
    checkBeacons();
    applyActLook(dt, currentStage(), wx);
  }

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
build(activePitch);
frame();
