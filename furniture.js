// Living-room furniture and decor in the style of the reference interior:
// soft fabric, warm wood, a wall AC unit, a TV with a landscape on screen, plants
// and a fruit bowl. Furniture faces +Z, so a sitter faces +Z too.

import * as THREE from 'three';
import { mats, rbox, cyl, sphere, group, mesh, geo, setShadow } from './kit.js';

function done(g, r) {
  g.userData.obstacle = r;
  return setShadow(g);
}

const WOOD = 0x8a5a33;
const DARK_WOOD = 0x3d2a1e;

export function buildSofa(color = 0xd9c7b2, cushion = 0xe9dccb) {
  const g = group(null);
  rbox(2.4, 0.42, 1.0, 0.18, mats.fabric(color), g, 0, 0.36, 0);
  rbox(2.4, 0.6, 0.32, 0.16, mats.fabric(color), g, 0, 0.78, -0.34);
  for (const x of [-1.05, 1.05]) rbox(0.3, 0.5, 1.0, 0.14, mats.fabric(color), g, x, 0.6, 0);
  for (const x of [-0.52, 0.52]) rbox(1.05, 0.16, 0.78, 0.08, mats.fabric(cushion), g, x, 0.6, 0.1);
  rbox(0.45, 0.4, 0.14, 0.1, mats.fabric(0xc9552c), g, -0.8, 0.9, -0.12, 0, 0, 0.12);
  rbox(0.45, 0.4, 0.14, 0.1, mats.fabric(0x3c7d6a), g, 0.8, 0.9, -0.12, 0, 0, -0.12);
  for (const [x, z] of [[-1.0, 0.4], [1.0, 0.4], [-1.0, -0.4], [1.0, -0.4]]) {
    cyl(0.04, 0.03, 0.12, 8, mats.matte(DARK_WOOD), g, x, 0.06, z);
  }
  return done(g, 1.2);
}

export function buildArmchair(color = 0x2d5fb8) {
  const g = group(null);
  rbox(1.2, 0.45, 1.1, 0.2, mats.fabric(color), g, 0, 0.4, 0);
  rbox(1.2, 0.72, 0.3, 0.16, mats.fabric(color), g, 0, 0.88, -0.42);
  for (const x of [-0.55, 0.55]) rbox(0.2, 0.5, 1.1, 0.1, mats.fabric(color), g, x, 0.65, 0);
  rbox(0.9, 0.18, 0.82, 0.08, mats.fabric(0x3d72cf), g, 0, 0.66, 0.06);
  rbox(0.42, 0.42, 0.12, 0.08, mats.fabric(0xf4f1ea), g, -0.2, 0.92, -0.2, 0, 0, 0.1);
  for (const [x, z] of [[-0.5, 0.45], [0.5, 0.45], [-0.5, -0.45], [0.5, -0.45]]) {
    cyl(0.03, 0.02, 0.22, 8, mats.matte(DARK_WOOD), g, x, 0.11, z);
  }
  return done(g, 0.8);
}

// Canvas landscape for the TV: autumn trees, a lake and mountains. Null without a DOM.
let screenTexCache = null;
function screenTexture() {
  if (typeof document === 'undefined') return null;
  if (screenTexCache) return screenTexCache;
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 290;
  const x = cv.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 180);
  sky.addColorStop(0, '#f1c27a');
  sky.addColorStop(1, '#fbe8b5');
  x.fillStyle = sky;
  x.fillRect(0, 0, 512, 290);
  x.fillStyle = '#8f7fa8';
  x.beginPath(); x.moveTo(0, 150); x.lineTo(120, 70); x.lineTo(200, 130); x.lineTo(300, 60); x.lineTo(420, 140); x.lineTo(512, 90); x.lineTo(512, 170); x.lineTo(0, 170); x.fill();
  x.fillStyle = '#4f86b8';
  x.fillRect(0, 170, 512, 120);
  const leaves = ['#e0632b', '#f2a33a', '#c8412a', '#f7c948'];
  for (let i = 0; i < 40; i++) {
    x.fillStyle = leaves[i % leaves.length];
    x.beginPath();
    x.arc(20 + ((i * 97) % 480), 150 + ((i * 53) % 60), 10 + (i % 4) * 4, 0, Math.PI * 2);
    x.fill();
  }
  screenTexCache = new THREE.CanvasTexture(cv);
  screenTexCache.colorSpace = THREE.SRGBColorSpace;
  return screenTexCache;
}

export function buildTV() {
  const g = group(null);
  const bezel = mats.paint(0x16181d, { clearcoat: 0.5 });
  rbox(1.7, 0.95, 0.08, 0.03, bezel, g, 0, 1.2, 0);
  const tex = screenTexture();
  const screenMat = tex
    ? new THREE.MeshBasicMaterial({ map: tex })
    : mats.basic(0xf1c27a);
  const screen = mesh(new THREE.PlaneGeometry(1.6, 0.86), screenMat, g, 0, 1.2, 0.045);
  screen.castShadow = false;
  rbox(0.5, 0.35, 0.3, 0.05, bezel, g, 0, 0.72, 0);
  return done(g, 0.9);
}

export function buildSideboard(color = 0x3d2a1e) {
  const g = group(null);
  rbox(2.2, 0.6, 0.5, 0.05, mats.matte(color, 0.6), g, 0, 0.36, 0);
  for (const x of [-0.5, 0.5]) rbox(0.02, 0.5, 0.02, 0.005, mats.matte(0x111111), g, x, 0.36, 0.26);
  return done(g, 1.1);
}

export function buildBookshelf(seed = 3) {
  const g = group(null);
  rbox(1.2, 2.2, 0.4, 0.04, mats.matte(WOOD, 0.7), g, 0, 1.1, 0);
  const cols = [0xd9463a, 0x3d7fb0, 0xf2c230, 0x3c7d6a, 0xe8e0d0, 0x7d4fa0];
  let s = seed;
  for (let shelf = 0; shelf < 4; shelf++) {
    let x = -0.5;
    while (x < 0.45) {
      s = (s * 9301 + 49297) % 233280;
      const w = 0.07 + (s % 5) * 0.01;
      const h = 0.36 + ((s >> 3) % 6) * 0.03;
      const c = cols[s % cols.length];
      rbox(w, h, 0.3, 0.01, mats.matte(c, 0.7), g, x + w / 2, 0.2 + shelf * 0.5 + h / 2, 0.03);
      x += w + 0.01;
    }
  }
  return done(g, 0.7);
}

export function buildWallShelf() {
  const g = group(null);
  rbox(1.6, 0.07, 0.3, 0.02, mats.matte(DARK_WOOD, 0.6), g, 0, 0, 0);
  rbox(0.14, 0.26, 0.12, 0.02, mats.matte(0xd9463a, 0.7), g, -0.55, 0.165, 0);
  rbox(0.14, 0.24, 0.12, 0.02, mats.matte(0x3d7fb0, 0.7), g, -0.4, 0.155, 0);
  rbox(0.5, 0.2, 0.25, 0.04, mats.matte(0xefe9dc, 0.7), g, 0.1, 0.135, 0);
  sphere(0.12, mats.matte(0x8a5a33, 0.5), g, 0.55, 0.18, 0, 1, 1.4, 1);
  return g;
}

export function buildCoffeeTable() {
  const g = group(null);
  cyl(0.7, 0.7, 0.06, 32, mats.paint(0x3d2a1e, { clearcoat: 0.6, rough: 0.3 }), g, 0, 0.5, 0);
  cyl(0.06, 0.06, 0.48, 10, mats.chrome(), g, 0, 0.24, 0);
  for (const a of [0, 2.1, 4.2]) cyl(0.03, 0.03, 0.5, 6, mats.chrome(), g, Math.cos(a) * 0.4, 0.25, Math.sin(a) * 0.4);
  return done(g, 0.8);
}

export function buildFruitBowl() {
  const g = group(null);
  const bowl = new THREE.Mesh(geo('cyl', 0.3, 0.12, 0.18, 24), mats.paint(0xf5f3ee, { clearcoat: 0.8, rough: 0.2 }));
  bowl.position.y = 0.09;
  bowl.castShadow = true;
  g.add(bowl);
  const fruit = [
    [0.12, 0.2, 0.05, 0xffa53a], [-0.1, 0.2, 0.08, 0xf2c230], [0.02, 0.22, -0.12, 0xd9463a],
    [-0.05, 0.24, 0.12, 0xff8a2a], [0.16, 0.2, -0.06, 0xe1b53a],
  ];
  for (const [x, y, z, c] of fruit) sphere(0.075, mats.paint(c, { clearcoat: 0.6, rough: 0.4 }), g, x, y, z);
  for (let i = 0; i < 3; i++) sphere(0.035, mats.paint(0x6a3d9a, { clearcoat: 0.6 }), g, -0.2 + i * 0.04, 0.12, -0.2 + i * 0.03);
  return done(g, 0.3);
}

export function buildMug(color = 0xf3efe6) {
  const g = group(null);
  cyl(0.085, 0.08, 0.2, 20, mats.paint(color, { clearcoat: 0.8, rough: 0.2 }), g, 0, 0.1, 0);
  const handle = mesh(geo('tor', 0.06, 0.012, 8, 16), mats.paint(color), g, 0.1, 0.1, 0);
  handle.rotation.y = Math.PI / 2;
  return done(g, 0.1);
}

export function buildPlant(potColor = 0xc9a27a, leaf = 0x3f8a4c, tall = false) {
  const g = group(null);
  cyl(0.24, 0.17, 0.42, 20, mats.matte(potColor, 0.8), g, 0, 0.21, 0);
  cyl(0.23, 0.23, 0.03, 20, mats.matte(0x3a2a1c, 1), g, 0, 0.42, 0);
  const top = tall ? 1.6 : 0.9;
  if (tall) cyl(0.03, 0.04, top, 8, mats.matte(0x5a3a22), g, 0, 0.42 + top / 2, 0);
  const pts = tall
    ? [[0, 0.7, 0, 0.36], [0.2, 1.2, 0.1, 0.3], [-0.2, 1.3, -0.05, 0.3], [0.05, 1.7, 0, 0.28]]
    : [[0, 0.62, 0, 0.36], [0.25, 0.56, 0.1, 0.28], [-0.22, 0.6, -0.1, 0.3], [0.05, 0.9, -0.1, 0.24]];
  for (const [x, y, z, r] of pts) sphere(r, mats.matte(leaf, 0.7), g, x, y, z);
  return done(g, 0.3);
}

export function buildTopiary(color = 0x8a5a2b) {
  // The brown bushy plant in the reference: a sculpted sphere cluster on a stem.
  const g = group(null);
  cyl(0.22, 0.16, 0.4, 20, mats.matte(0xd9d4c8, 0.8), g, 0, 0.2, 0);
  cyl(0.03, 0.03, 0.5, 8, mats.matte(0x4a3320), g, 0, 0.65, 0);
  for (const [x, y, z, r] of [[0, 1.05, 0, 0.42], [0.3, 0.92, 0.1, 0.28], [-0.3, 0.95, -0.05, 0.3], [0.1, 1.38, 0.05, 0.3]]) {
    sphere(r, mats.matte(color, 0.9), g, x, y, z);
  }
  return done(g, 0.35);
}

export function buildRug(color = 0xb8553a) {
  const g = group(null);
  rbox(2.6, 0.03, 1.7, 0.01, mats.fabric(color), g, 0, 0.015, 0);
  return g;
}

export function buildFloorLamp() {
  const g = group(null);
  cyl(0.25, 0.28, 0.05, 20, mats.matte(0x222428, 0.5), g, 0, 0.025, 0);
  cyl(0.02, 0.02, 1.6, 8, mats.chrome(), g, 0, 0.85, 0);
  cyl(0.22, 0.36, 0.36, 24, mats.fabric(0xf4e6cc), g, 0, 1.6, 0);
  sphere(0.1, mats.glow(0xffd58a, 3), g, 0, 1.45, 0);
  return done(g, 0.3);
}

export function buildWallAC() {
  const g = group(null);
  rbox(1.1, 0.36, 0.3, 0.1, mats.paint(0xf4f6f8, { clearcoat: 0.5 }), g, 0, 0, 0);
  rbox(0.9, 0.05, 0.04, 0.01, mats.matte(0x2a2d33), g, 0, -0.1, 0.16);
  sphere(0.02, mats.glow(0x6aff9a, 2), g, 0.42, -0.12, 0.16);
  return g;
}

export function buildCabinet(color = 0x2b2e35) {
  const g = group(null);
  rbox(1.2, 0.9, 0.36, 0.04, mats.paint(color, { clearcoat: 0.4 }), g, 0, 0, 0);
  rbox(0.56, 0.84, 0.02, 0.01, mats.glass(0x3a4450), g, -0.3, 0, 0.19);
  rbox(0.56, 0.84, 0.02, 0.01, mats.paint(color, { clearcoat: 0.3 }), g, 0.3, 0, 0.19);
  rbox(0.02, 0.3, 0.02, 0.005, mats.chrome(), g, 0.1, 0, 0.21);
  return g;
}

export function buildWindow(w = 1.6, h = 1.2) {
  const g = group(null);
  mesh(new THREE.PlaneGeometry(w, h), mats.basic(0xffe6b0), g, 0, 0, 0.01);
  rbox(w + 0.12, 0.08, 0.06, 0.02, mats.matte(0xf4f1ea, 0.6), g, 0, h / 2, 0);
  rbox(w + 0.12, 0.08, 0.06, 0.02, mats.matte(0xf4f1ea, 0.6), g, 0, -h / 2, 0);
  rbox(0.08, h, 0.06, 0.02, mats.matte(0xf4f1ea, 0.6), g, -w / 2, 0, 0);
  rbox(0.08, h, 0.06, 0.02, mats.matte(0xf4f1ea, 0.6), g, w / 2, 0, 0);
  rbox(0.06, h, 0.06, 0.02, mats.matte(0xf4f1ea, 0.6), g, 0, 0, 0);
  return g;
}

export function buildPictureFrame(w = 0.9, h = 0.7, art = 0xe9a13b) {
  const g = group(null);
  rbox(w + 0.08, h + 0.08, 0.05, 0.02, mats.matte(0x2a2d33, 0.5), g, 0, 0, 0);
  mesh(new THREE.PlaneGeometry(w, h), mats.basic(art), g, 0, 0, 0.03);
  return g;
}

export function buildDumbbell(color = 0x2f8f8a) {
  const g = group(null);
  cyl(0.02, 0.02, 0.5, 8, mats.chrome(), g, 0, 0.04, 0, 0, 0, Math.PI / 2);
  for (const x of [-0.27, 0.27]) cyl(0.07, 0.07, 0.1, 16, mats.paint(color, { clearcoat: 0.4 }), g, x, 0.07, 0, 0, 0, Math.PI / 2);
  return done(g, 0.3);
}
