// The hiker: a stylised character in the look of the reference, with a green
// jacket, mint helmet, round glasses, orange backpack and a walkie-talkie.
// Joints are pivot groups so the walk, run, idle and sit poses are simple maths.
// The model faces -Z, like the cars and furniture.

import { mats, rbox, cyl, sphere, group, geo, mesh, setShadow } from './kit.js';

const JACKET = 0x5aa84a;
const JACKET_DARK = 0x3b6e35;
const SHIRT = 0xf1e4cf;
const PANTS = 0x6b4a2f;
const BOOT = 0x3b2a20;
const HELMET = 0x8fd98a;
const PACK = 0xe8702a;
const MAT = 0x2fa3a0;

const HIP_Y = 0.95;

function capsule(r, len, m, parent, x, y, z, rx = 0, rz = 0) {
  return mesh(geo('cap', r, len, 6, 12), m, parent, x, y, z, rx, 0, rz);
}

export function buildHiker() {
  const root = group(null);
  const model = group(root);
  const body = group(model, 0, HIP_Y, 0);

  // Torso and jacket details.
  rbox(0.6, 0.7, 0.38, 0.16, mats.matte(JACKET, 0.7), body, 0, 0.37, 0);
  rbox(0.3, 0.42, 0.04, 0.02, mats.matte(SHIRT, 0.8), body, 0, 0.36, -0.2);      // shirt front
  rbox(0.62, 0.1, 0.4, 0.04, mats.matte(JACKET_DARK, 0.7), body, 0, 0.0, 0);      // hem
  rbox(0.62, 0.08, 0.42, 0.03, mats.matte(0x4b2e1c, 0.6), body, 0, 0.06, 0);      // belt
  rbox(0.1, 0.1, 0.05, 0.01, mats.chrome(), body, 0, 0.06, -0.22);                // buckle
  rbox(0.2, 0.18, 0.06, 0.03, mats.matte(JACKET_DARK, 0.7), body, 0.16, 0.22, -0.2); // pocket
  rbox(0.2, 0.18, 0.06, 0.03, mats.matte(JACKET_DARK, 0.7), body, -0.16, 0.22, -0.2);

  // Backpack and sleeping mat roll.
  rbox(0.52, 0.72, 0.3, 0.12, mats.fabric(PACK), body, 0, 0.42, -0.32);
  rbox(0.38, 0.26, 0.08, 0.05, mats.fabric(0xc9561a), body, 0, 0.28, -0.48);
  cyl(0.12, 0.12, 0.62, 14, mats.fabric(MAT), body, 0, 0.9, -0.32, 0, 0, Math.PI / 2);

  // Head.
  const head = group(body, 0, 0.98, 0);
  sphere(0.27, mats.skin(), head, 0, 0, 0, 0.96, 1.02, 0.96);
  const helmetGeo = geo('sph', 0.3, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  mesh(helmetGeo, mats.paint(HELMET, { clearcoat: 0.6, rough: 0.3 }), head, 0, 0.04, 0, 0, 0, 0);
  rbox(0.4, 0.04, 0.22, 0.02, mats.paint(HELMET), head, 0, 0.05, -0.27);          // helmet brim
  sphere(0.06, mats.skin(), head, -0.27, -0.02, 0, 0.6, 1, 0.8);                  // ears
  sphere(0.06, mats.skin(), head, 0.27, -0.02, 0, 0.6, 1, 0.8);
  // Round glasses.
  const rim = mats.matte(0x222428, 0.4);
  for (const x of [-0.11, 0.11]) {
    mesh(geo('tor', 0.08, 0.012, 6, 16), rim, head, x, 0.0, -0.25);
    sphere(0.028, mats.matte(0x111214, 0.4), head, x, 0.0, -0.265);
  }
  cyl(0.008, 0.008, 0.08, 4, rim, head, 0, 0.0, -0.25, 0, 0, Math.PI / 2);
  const smile = mesh(geo('tor', 0.07, 0.012, 6, 16, Math.PI), mats.matte(0x7a3b2a, 0.6), head, 0, -0.1, -0.25, 0, 0, Math.PI);

  // Arms: shoulder pivot, elbow pivot, hand. Right arm holds the walkie-talkie.
  const makeArm = (side) => {
    const shoulder = group(body, side * 0.38, 0.6, 0);
    capsule(0.11, 0.22, mats.matte(JACKET, 0.7), shoulder, 0, -0.2, 0);
    const elbow = group(shoulder, 0, -0.42, 0);
    capsule(0.1, 0.2, mats.matte(JACKET, 0.7), elbow, 0, -0.2, 0);
    sphere(0.1, mats.skin(), elbow, 0, -0.44, 0);
    return { shoulder, elbow };
  };
  const armR = makeArm(1);
  const armL = makeArm(-1);
  // Walkie-talkie in the right hand.
  rbox(0.09, 0.26, 0.06, 0.02, mats.matte(0x1d1f23, 0.6), armR.elbow, 0, -0.5, -0.02);
  cyl(0.01, 0.01, 0.12, 6, mats.matte(0x111111), armR.elbow, 0.03, -0.42, -0.02);
  // Flashlight in the left hand.
  cyl(0.05, 0.06, 0.28, 12, mats.paint(0x6ec94b, { clearcoat: 0.6 }), armL.elbow, 0, -0.52, 0.02, Math.PI / 2 - 0.2, 0, 0);
  sphere(0.05, mats.glow(0xdfffd0, 1.5), armL.elbow, -0.12, -0.5, 0.02);

  // Legs: hip pivot, knee pivot, boot.
  const makeLeg = (side) => {
    const hip = group(body, side * 0.16, 0, 0);
    capsule(0.13, 0.22, mats.matte(PANTS, 0.85), hip, 0, -0.24, 0);
    const knee = group(hip, 0, -0.48, 0);
    capsule(0.12, 0.2, mats.matte(PANTS, 0.85), knee, 0, -0.22, 0);
    rbox(0.26, 0.22, 0.36, 0.08, mats.matte(BOOT, 0.55), knee, 0, -0.36, -0.04);
    return { hip, knee };
  };
  const legR = makeLeg(1);
  const legL = makeLeg(-1);

  setShadow(root);
  const rig = { root, model, body, head, smile, armL, armR, legL, legR, phase: 0, pose: 0, poseTarget: 0 };
  return rig;
}

// Walks or idles. speed is 0..1 (0 idle, 1 full run). sit blends toward the sitting pose.
export function animateHiker(rig, dt, t, speed, sit = false) {
  const { body, armL, armR, legL, legR, head } = rig;
  rig.poseTarget = sit ? 1 : 0;
  rig.pose += (rig.poseTarget - rig.pose) * Math.min(1, dt * 8);
  const p = rig.pose;

  rig.phase += dt * (3 + speed * 9);
  const swing = Math.sin(rig.phase) * (0.15 + speed * 0.7);
  const idle = Math.sin(t * 2) * 0.02;

  // Walking swing, blended out while sitting.
  const walkK = 1 - p;
  legR.hip.rotation.x = swing * walkK + p * (Math.PI / 2);
  legL.hip.rotation.x = -swing * walkK + p * (Math.PI / 2);
  legR.knee.rotation.x = Math.max(0, -swing) * 0.9 * walkK - p * (Math.PI / 2);
  legL.knee.rotation.x = Math.max(0, swing) * 0.9 * walkK - p * (Math.PI / 2);

  // Right arm raised with the walkie-talkie when standing; relaxed while sitting.
  armR.shoulder.rotation.x = 0.7 * (1 - p) + swing * -0.4 * walkK + idle;
  armR.elbow.rotation.x = 1.0 * (1 - p) - 0.2 * speed;
  armL.shoulder.rotation.x = -swing * 0.8 * walkK + idle + 0.4 * p;
  armL.elbow.rotation.x = -0.35 * speed - 0.5 * p;

  body.position.y = HIP_Y - 0.5 * p + Math.abs(Math.sin(rig.phase)) * 0.035 * speed + idle * 0.5;
  head.rotation.x = -0.06 * speed;
  head.rotation.y = Math.sin(t * 0.7) * 0.05 * (1 - speed);
}

// Turns the model toward a world yaw (radians), smoothly.
export function faceHiker(rig, dt, yaw) {
  let d = yaw - rig.model.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  rig.model.rotation.y += d * Math.min(1, dt * 12);
}

export function setHikerVisible(rig, v) {
  rig.root.visible = v;
}
