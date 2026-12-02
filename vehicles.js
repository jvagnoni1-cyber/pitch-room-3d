// Stylised vehicles and boats. Each builder returns a Group whose origin sits on
// the ground, with the nose pointing down -Z. userData.half = { x, z } so the
// game can build collision boxes, and optional anim(t) for flashing lights.

import * as THREE from 'three';
import { mats, rbox, cyl, group, wheel, glassBlock, geo, mesh, setShadow } from './kit.js';

function finish(g, halfX, halfZ, anim = null) {
  g.userData.half = { x: halfX, z: halfZ };
  if (anim) g.userData.anim = anim;
  return setShadow(g);
}

// Blue underglow disc: the glow under the white car in the reference.
function underglow(parent, color, w, l) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, l),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.04;
  parent.add(plane);
  return plane;
}

function sportsBody(g, body, accent, { wide = 0, spoiler = true, scoop = false } = {}) {
  const w = 1.9 + wide;
  rbox(w, 0.55, 4.0, 0.22, body, g, 0, 0.55, 0);            // lower body
  rbox(1.7 + wide, 0.2, 1.2, 0.1, body, g, 0, 0.82, -1.5);  // bonnet
  rbox(1.45 + wide * 0.6, 0.5, 1.9, 0.25, body, g, 0, 1.0, 0.2); // cabin
  glassBlock(1.38 + wide * 0.6, 0.42, 1.7, 0.18, g, 0, 1.05, 0.2); // windows
  rbox(0.22, 0.02, 4.0, 0.01, mats.paint(accent), g, 0, 0.83, 0.05); // racing stripe
  if (scoop) rbox(0.5, 0.18, 0.7, 0.08, body, g, 0, 1.0, -1.1);
  if (spoiler) {
    cyl(0.04, 0.04, 0.35, 8, mats.chrome(), g, -0.7, 0.98, 1.8);
    cyl(0.04, 0.04, 0.35, 8, mats.chrome(), g, 0.7, 0.98, 1.8);
    rbox(1.7 + wide, 0.08, 0.42, 0.03, body, g, 0, 1.18, 1.9);
  }
  // Headlights and tail lights.
  for (const x of [-0.62, 0.62]) {
    rbox(0.36, 0.12, 0.06, 0.03, mats.glow(0xfff4d6, 2.5), g, x, 0.74, -2.0);
    rbox(0.32, 0.12, 0.06, 0.03, mats.glow(0xff2d3d, 2.0), g, x, 0.74, 2.0);
  }
}

export function buildSportsCar(bodyColor = 0xd8dde6, accent = 0xff2d75, { underglowColor = null } = {}) {
  const g = group(null);
  const body = mats.paint(bodyColor);
  sportsBody(g, body, accent);
  const tyre = { radius: 0.42, width: 0.34 };
  for (const [x, z] of [[-0.92, -1.35], [0.92, -1.35], [-0.92, 1.35], [0.92, 1.35]]) {
    wheel(g, x, tyre.radius, z, tyre.radius, tyre.width, 0xdfe6ee);
  }
  if (underglowColor !== null) underglow(g, underglowColor, 1.8, 3.8);
  return finish(g, 1.0, 2.1);
}

export function buildMuscleCar(bodyColor = 0xe0a422, accent = 0x1e8c6e) {
  const g = group(null);
  const body = mats.paint(bodyColor, { clearcoat: 0.9 });
  sportsBody(g, body, accent, { wide: 0.25, scoop: true });
  for (const [x, z] of [[-1.0, -1.35], [1.0, -1.35], [-1.0, 1.35], [1.0, 1.35]]) {
    wheel(g, x, 0.42, z, 0.42, 0.36, 0xc9ced6);
  }
  // Number roundel on the door.
  rbox(0.02, 0.5, 0.5, 0.05, mats.paint(0xffffff), g, 0.99, 0.95, 0.2);
  return finish(g, 1.1, 2.1);
}

export function buildPoliceCar() {
  const g = group(null);
  const white = mats.paint(0xf2f4f7);
  sportsBody(g, white, 0x1d3f7a, { spoiler: false });
  // Light bar: red and blue lamps that alternate.
  const red = mats.glow(0xff2a2a, 3);
  const blue = mats.glow(0x2a7bff, 3);
  const redBar = rbox(0.5, 0.12, 0.2, 0.05, red, g, -0.25, 1.32, 0.3);
  const blueBar = rbox(0.5, 0.12, 0.2, 0.05, blue, g, 0.25, 1.32, 0.3);
  rbox(1.3, 0.1, 0.3, 0.04, mats.matte(0x222428), g, 0, 1.25, 0.3);
  for (const [x, z] of [[-0.92, -1.35], [0.92, -1.35], [-0.92, 1.35], [0.92, 1.35]]) {
    wheel(g, x, 0.42, z, 0.42, 0.34, 0xdfe6ee);
  }
  underglow(g, 0x5ec8ff, 1.8, 3.8);
  const anim = (t) => {
    const on = Math.floor(t * 4) % 2 === 0;
    redBar.material = on ? red : mats.glow(0x330000, 0.1);
    blueBar.material = on ? mats.glow(0x081a40, 0.1) : blue;
  };
  return finish(g, 1.0, 2.1, anim);
}

export function buildVan(bodyColor = 0xf6c31a, trim = 0x202228) {
  const g = group(null);
  const body = mats.paint(bodyColor, { clearcoat: 0.6, rough: 0.4 });
  rbox(2.0, 1.5, 3.6, 0.28, body, g, 0, 1.2, 0);       // cargo box
  rbox(2.04, 0.22, 1.4, 0.1, body, g, 0, 1.35, -1.15); // cab roof overhang
  rbox(2.05, 0.2, 2.6, 0.08, mats.matte(trim, 0.6), g, 0, 0.5, 0); // skirt
  glassBlock(1.92, 0.42, 0.9, 0.12, g, 0, 1.45, -1.25); // windscreen
  glassBlock(2.02, 0.35, 0.2, 0.05, g, 0, 1.35, 0.0);   // side window strip
  rbox(1.2, 0.3, 0.3, 0.06, mats.glow(0xfff1c7, 2.2), g, 0, 2.0, -1.2); // roof lights
  for (const [x, z] of [[-1.02, -1.15], [1.02, -1.15], [-1.02, 1.1], [1.02, 1.1]]) {
    wheel(g, x, 0.46, z, 0.46, 0.36, 0x9aa3ad);
  }
  return finish(g, 1.05, 2.0);
}

export function buildATV(color = 0xf2c230) {
  const g = group(null);
  const body = mats.paint(color, { clearcoat: 0.5, rough: 0.4 });
  rbox(1.1, 0.5, 1.7, 0.2, body, g, 0, 0.62, 0);
  rbox(0.55, 0.22, 0.75, 0.1, mats.matte(0x22252b, 0.7), g, 0, 0.98, 0.25);
  cyl(0.03, 0.03, 0.9, 8, mats.chrome(), g, 0, 1.2, -0.7, 0, 0, Math.PI / 2 - 0.4);
  rbox(0.36, 0.14, 0.06, 0.03, mats.glow(0xfff4d6, 2.5), g, 0, 0.85, -0.88);
  for (const [x, z] of [[-0.72, -0.85], [0.72, -0.85], [-0.72, 0.85], [0.72, 0.85]]) {
    wheel(g, x, 0.4, z, 0.4, 0.4, 0x2b2f36);
  }
  return finish(g, 0.8, 1.0);
}

// Canoe: an upper hemisphere stretched along Z, with a dark inner shell.
export function buildCanoe(color = 0xe85a2a) {
  const g = group(null);
  const hull = new THREE.Mesh(geo('sph', 1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mats.paint(color, { clearcoat: 0.5 }));
  hull.scale.set(0.62, 0.34, 2.1);
  hull.position.y = 0.1;
  hull.castShadow = hull.receiveShadow = true;
  g.add(hull);
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x3a1d12, roughness: 0.9, side: THREE.BackSide });
  const inner = new THREE.Mesh(geo('sph', 1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), innerMat);
  inner.scale.set(0.55, 0.3, 2.0);
  inner.position.y = 0.12;
  g.add(inner);
  return finish(g, 0.65, 2.2);
}

// Inflatable raft, like the green one in the reference.
export function buildRaft(color = 0x5b7a3a) {
  const g = group(null);
  const tube = mesh(geo('tor', 1.0, 0.3, 16, 40), mats.paint(color, { clearcoat: 0.3, rough: 0.6 }), g, 0, 0.3, 0);
  tube.rotation.x = Math.PI / 2;
  tube.scale.set(1, 1, 1.9);
  rbox(1.5, 0.05, 3.4, 0.02, mats.fabric(0x3c4a2a), g, 0, 0.1, 0);
  for (const z of [-0.9, 0.9]) rbox(1.2, 0.08, 0.3, 0.03, mats.matte(0x2b2d30, 0.7), g, 0, 0.16, z);
  return finish(g, 1.2, 2.2);
}
