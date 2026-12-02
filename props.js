// Outdoor, street, coast and space props: camping gear, trees, rocks, lamps,
// barriers, palms, umbrellas and crates. Origin on the ground, front toward -Z.

import * as THREE from 'three';
import { mats, rbox, cyl, sphere, group, mesh, geo, setShadow } from './kit.js';

function done(g, r = 0.5) {
  g.userData.obstacle = r; // collision radius used by the world
  return setShadow(g);
}

// ---------- Camping ----------

export function buildTent(color = 0xe8604c) {
  const g = group(null);
  const shape = new THREE.Shape();
  shape.moveTo(-1.3, 0);
  shape.lineTo(1.3, 0);
  shape.lineTo(0, 1.5);
  shape.closePath();
  const body = new THREE.ExtrudeGeometry(shape, {
    depth: 3.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2,
  });
  body.translate(0, 0, -1.6);
  const m = mesh(body, mats.fabric(color), g, 0, 0, 0);
  m.castShadow = true;
  // Dark door flap on the front face.
  const door = mesh(new THREE.PlaneGeometry(1.0, 1.0), mats.fabric(0x1b1d22), g, 0, 0.5, -1.64, 0, Math.PI, 0);
  door.castShadow = false;
  // Guy ropes.
  for (const x of [-1.5, 1.5]) cyl(0.012, 0.012, 1.4, 4, mats.matte(0xdedede), g, x, 0.7, 0.3, 0, 0, x > 0 ? -0.9 : 0.9);
  return done(g, 1.3);
}

export function buildCampChair(color = 0x2f6b9a) {
  const g = group(null);
  rbox(0.6, 0.06, 0.6, 0.02, mats.fabric(color), g, 0, 0.42, 0);
  rbox(0.6, 0.5, 0.06, 0.02, mats.fabric(color), g, 0, 0.7, -0.3, -0.25, 0, 0);
  for (const [x, z] of [[-0.27, -0.27], [0.27, -0.27], [-0.27, 0.27], [0.27, 0.27]]) {
    cyl(0.02, 0.02, 0.42, 6, mats.chrome(), g, x, 0.21, z);
  }
  return done(g, 0.4);
}

export function buildCooler(color = 0x2f8fd1) {
  const g = group(null);
  rbox(0.9, 0.5, 0.55, 0.08, mats.paint(color, { clearcoat: 0.3 }), g, 0, 0.25, 0);
  rbox(0.92, 0.1, 0.57, 0.05, mats.paint(0xf0f2f5, { clearcoat: 0.3 }), g, 0, 0.55, 0);
  rbox(0.3, 0.05, 0.05, 0.02, mats.matte(0x222428), g, 0, 0.62, 0.2);
  return done(g, 0.5);
}

export function buildSleepingBag(color = 0x3d7fb0) {
  const g = group(null);
  rbox(1.0, 0.16, 2.0, 0.07, mats.fabric(color), g, 0, 0.08, 0);
  rbox(0.5, 0.05, 0.06, 0.02, mats.fabric(0x233f57), g, 0, 0.17, -0.6);
  return done(g, 0.6);
}

export function buildBackpack(color = 0xe8702a) {
  const g = group(null);
  rbox(0.5, 0.72, 0.3, 0.12, mats.fabric(color), g, 0, 0.36, 0);
  rbox(0.4, 0.28, 0.08, 0.06, mats.fabric(0xc9561a), g, 0, 0.25, -0.18);
  return done(g, 0.3);
}

export function buildLantern() {
  const g = group(null);
  cyl(0.18, 0.2, 0.08, 16, mats.paint(0x2a2d33), g, 0, 0.04, 0);
  cyl(0.16, 0.16, 0.34, 16, mats.glow(0xffc857, 1.8), g, 0, 0.25, 0);
  cyl(0.2, 0.2, 0.06, 16, mats.paint(0x2a2d33), g, 0, 0.45, 0);
  cyl(0.01, 0.01, 0.2, 6, mats.chrome(), g, 0, 0.6, 0);
  return done(g, 0.2);
}

// Campfire with logs and a flickering flame. anim(t) scales the flame.
export function buildCampfire() {
  const g = group(null);
  for (const [ry, x] of [[0.6, 0], [-0.6, 0]]) {
    cyl(0.14, 0.14, 1.4, 10, mats.matte(0x5a3a22, 0.95), g, x, 0.14, 0, 0, ry, Math.PI / 2);
  }
  const flameOuter = mesh(geo('cone', 0.35, 0.9, 12), mats.glow(0xff7a1f, 2.4), g, 0, 0.6, 0);
  const flameInner = mesh(geo('cone', 0.2, 0.6, 10), mats.glow(0xffe08a, 3), g, 0, 0.5, 0);
  const anim = (t) => {
    const s = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.05;
    flameOuter.scale.set(s, 1 + Math.sin(t * 9) * 0.12, s);
    flameInner.scale.set(s * 0.9, 1 + Math.sin(t * 11) * 0.15, s * 0.9);
  };
  g.userData.anim = anim;
  return done(g, 0.8);
}

export function buildPicnicTable(color = 0x9c6b3c) {
  const g = group(null);
  rbox(1.8, 0.08, 0.9, 0.02, mats.matte(color, 0.8), g, 0, 0.72, 0);
  for (const z of [-0.6, 0.6]) rbox(1.8, 0.07, 0.3, 0.02, mats.matte(color, 0.8), g, 0, 0.42, z);
  for (const x of [-0.7, 0.7]) rbox(0.1, 0.72, 0.8, 0.02, mats.matte(0x6e4a2a, 0.8), g, x, 0.36, 0);
  return done(g, 0.9);
}

export function buildPine(color = 0x2e5b3a, scale = 1) {
  const g = group(null);
  cyl(0.18, 0.24, 1.2, 8, mats.matte(0x5a3a22, 0.95), g, 0, 0.6, 0);
  cyl(0, 1.1, 1.6, 9, mats.matte(color, 0.85), g, 0, 1.7, 0);
  cyl(0, 0.85, 1.3, 9, mats.matte(color, 0.85), g, 0, 2.4, 0);
  cyl(0, 0.55, 1.0, 9, mats.matte(color, 0.85), g, 0, 3.0, 0);
  g.scale.setScalar(scale);
  return done(g, 0.55 * scale);
}

export function buildBush(color = 0x3f7d45, seed = 1) {
  const g = group(null);
  const offs = [[0, 0.35, 0, 0.45], [0.4, 0.3, 0.1, 0.35], [-0.38, 0.28, -0.05, 0.36], [0.12, 0.3, -0.35, 0.3]];
  offs.forEach(([x, y, z, r], i) => {
    const k = 0.9 + ((seed * (i + 3)) % 7) / 35;
    sphere(r * k, mats.matte(color, 0.9), g, x, y, z);
  });
  return done(g, 0.4);
}

export function buildRock(color = 0x6b7078, size = 1) {
  const g = group(null);
  const mesh1 = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), mats.matte(color, 0.95));
  mesh1.scale.set(1.2, 0.7, 1);
  mesh1.position.y = 0.3 * size;
  mesh1.castShadow = mesh1.receiveShadow = true;
  g.add(mesh1);
  return done(g, 0.9 * size);
}

export function buildLog(length = 2.2) {
  const g = group(null);
  cyl(0.18, 0.18, length, 10, mats.matte(0x6e4a2a, 0.9), g, 0, 0.18, 0, 0, 0, Math.PI / 2);
  return done(g, 0.3);
}

// ---------- Street ----------

export function buildStreetLamp(color = 0xffd9a0) {
  const g = group(null);
  cyl(0.07, 0.1, 4.2, 10, mats.paint(0x2a2d33, { clearcoat: 0.3 }), g, 0, 2.1, 0);
  rbox(0.5, 0.12, 0.3, 0.05, mats.paint(0x2a2d33), g, 0, 4.2, 0);
  rbox(0.4, 0.1, 0.22, 0.04, mats.glow(color, 2.6), g, 0, 4.12, 0);
  return done(g, 0.25);
}

export function buildBench(color = 0x8a5a33) {
  const g = group(null);
  rbox(1.7, 0.08, 0.5, 0.03, mats.matte(color, 0.7), g, 0, 0.46, 0);
  rbox(1.7, 0.35, 0.07, 0.03, mats.matte(color, 0.7), g, 0, 0.7, -0.22, -0.2, 0, 0);
  for (const x of [-0.7, 0.7]) rbox(0.08, 0.44, 0.45, 0.02, mats.matte(0x2b2d33, 0.6), g, x, 0.22, 0);
  return done(g, 0.9);
}

export function buildBarrier() {
  const g = group(null);
  rbox(2.0, 0.42, 0.22, 0.05, mats.matte(0xf2f2f2, 0.7), g, 0, 0.6, 0);
  rbox(2.02, 0.2, 0.24, 0.04, mats.matte(0xe0412f, 0.7), g, 0, 0.42, 0);
  for (const x of [-0.85, 0.85]) rbox(0.12, 0.6, 0.12, 0.03, mats.matte(0x3a3d44, 0.6), g, x, 0.3, 0);
  return done(g, 1.0);
}

export function buildCone() {
  const g = group(null);
  cyl(0.02, 0.2, 0.6, 12, mats.matte(0xff6a1a, 0.6), g, 0, 0.3, 0);
  rbox(0.5, 0.05, 0.5, 0.02, mats.matte(0x222428), g, 0, 0.025, 0);
  return done(g, 0.2);
}

export function buildTyreStack(n = 3) {
  const g = group(null);
  for (let i = 0; i < n; i++) {
    cyl(0.42, 0.42, 0.3, 18, mats.rubber(), g, (i % 2) * 0.03, 0.15 + i * 0.3, 0);
  }
  return done(g, 0.45);
}

export function buildSignBoard(color = 0xff2d75, width = 3) {
  const g = group(null);
  rbox(width, 0.8, 0.12, 0.05, mats.paint(0x1c1f27), g, 0, 0, 0);
  rbox(width * 0.9, 0.55, 0.05, 0.04, mats.glow(color, 2.2), g, 0, 0, 0.08);
  return done(g, width / 2);
}

export function buildUmbrella(color = 0xff7b54) {
  const g = group(null);
  cyl(0.03, 0.03, 2.2, 8, mats.chrome(), g, 0, 1.1, 0);
  const canopy = mesh(geo('cone', 1.3, 0.5, 12, 1, true), mats.fabric(color), g, 0, 2.05, 0);
  canopy.castShadow = true;
  return done(g, 0.5);
}

// Palm: a slightly curved trunk built from segments, with fan leaves on top.
export function buildPalm(color = 0x3f8f4a) {
  const g = group(null);
  let x = 0;
  let y = 0;
  for (let i = 0; i < 6; i++) {
    const lean = 0.12 * (i - 2);
    cyl(0.14 - i * 0.012, 0.15 - i * 0.012, 0.9, 8, mats.matte(0x7a5634, 0.9), g, x, y + 0.45, 0, 0, 0, lean);
    x += Math.sin(lean) * 0.9;
    y += Math.cos(lean) * 0.9;
  }
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const leaf = mesh(geo('cone', 0.5, 1.8, 5), mats.matte(color, 0.7), g, x + Math.cos(a) * 0.4, y + 0.2, Math.sin(a) * 0.4);
    leaf.rotation.set(Math.PI / 2 - 0.5, -a, 0);
    leaf.scale.set(1, 1, 0.4);
  }
  return done(g, 0.5);
}

// ---------- Space ----------

export function buildCrate(color = 0x6b7a8f) {
  const g = group(null);
  rbox(1, 1, 1, 0.04, mats.paint(color, { clearcoat: 0.2, rough: 0.5 }), g, 0, 0.5, 0);
  rbox(1.02, 0.1, 0.1, 0.02, mats.matte(0x1a1d24), g, 0, 0.5, 0.5);
  return done(g, 0.6);
}

export function buildAntenna(color = 0x6bd8ff) {
  const g = group(null);
  cyl(0.05, 0.12, 3.4, 8, mats.chrome(), g, 0, 1.7, 0);
  sphere(0.18, mats.glow(color, 3), g, 0, 3.5, 0);
  return done(g, 0.2);
}

export function buildDome(color = 0xcfe7ff) {
  const g = group(null);
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    mats.glass(color)
  );
  shell.castShadow = true;
  g.add(shell);
  cyl(3.1, 3.1, 0.2, 32, mats.paint(0x3a4252), g, 0, 0.1, 0);
  return done(g, 3.0);
}

