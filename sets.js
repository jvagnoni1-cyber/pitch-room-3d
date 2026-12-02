// Three new sets built from the props library: a campsite in the forest, a street
// race, and a living room in the reference style. Each builder fills a context
// with lights, animations, collision circles, drivable vehicles and interactables.
//
// Shared conventions:
//   - obstacles are circles { x, z, r } that the player and vehicles can't enter.
//   - vehicles are { g, x, z, heading, speed, kind, drivable, ob, ... }.
//   - interactables are { x, z, r, kind: 'sit' | 'drive', label, seat?, veh? }.
//   - furniture faces +Z. A seat's yaw is the furniture yaw plus PI, so the sitter faces the front.

import * as THREE from 'three';
import { mats, rbox, cyl, sphere, group, mesh, surface } from './kit.js';
import { kit, kitOr } from './assets.js';

// KayKit models for the sets. Each falls back to the procedural builder if it didn't load.
const TREE_KEYS = ['forest/Tree_1_A', 'forest/Tree_2_A', 'forest/Tree_3_A', 'forest/Tree_4_A', 'forest/Tree_Bare_1_A'];
const BUSH_KEYS = ['forest/Bush_1_A', 'forest/Bush_2_A', 'forest/Bush_3_A'];
const ROCK_KEYS = ['forest/Rock_1_A', 'forest/Rock_2_A', 'forest/Rock_3_A'];
import {
  buildTent, buildCampChair, buildCooler, buildSleepingBag, buildBackpack, buildLantern,
  buildCampfire, buildPicnicTable, buildPine, buildBush, buildRock, buildLog,
  buildStreetLamp, buildBarrier, buildCone, buildTyreStack,
} from './props.js';
import { buildSportsCar, buildMuscleCar, buildPoliceCar, buildVan, buildATV, buildCanoe } from './vehicles.js';
import {
  buildSofa, buildArmchair, buildTV, buildSideboard, buildBookshelf, buildWallShelf,
  buildCoffeeTable, buildFruitBowl, buildMug, buildPlant, buildTopiary, buildRug,
  buildFloorLamp, buildWallAC, buildCabinet, buildWindow, buildPictureFrame, buildDumbbell,
} from './furniture.js';

// Lighting and beacon presets for the new sets. world.js merges these with the old biomes.
export const SET_CFG = {
  camp: {
    sky: 0x9fd0ec, fog: 0xcfe6dc, density: 0.006, ground: 0x5f9e4d,
    hemiSky: 0xdff1ff, hemiGround: 0x4a6a3a, sun: 0xffe3b0, sunI: 1.7,
    accents: [0xffb347, 0xff7a3d, 0xfff1c7],
    beacons: [[-9, -4], [9, -24], [0, -40]],
  },
  race: {
    sky: 0x7fb4e6, fog: 0xc4dcef, density: 0.005, ground: 0x3a3d45,
    hemiSky: 0xe0efff, hemiGround: 0x3a3a40, sun: 0xfff1d6, sunI: 1.6,
    accents: [0xff2d75, 0x2de2ff, 0xffd166],
    beacons: [[0, -14], [0, -40], [0, -66]],
  },
  home: {
    sky: 0x3b2f2a, fog: 0x3b2f2a, density: 0.0, ground: 0xb8815a,
    hemiSky: 0xfff1dc, hemiGround: 0x8a6a4a, sun: 0xffd6a0, sunI: 1.0,
    accents: [0xf2c230, 0xd9463a, 0x3d7fb0],
    // The first beacon is kept more than 3 m from the spawn point (0, 3.6), or Act I finishes on load.
    beacons: [[-0.4, 0.2], [4.6, 1.8], [0.2, -2.6]],
    // Walkable floor inside the room. The player and the camera stay inside these limits.
    bounds: { minX: -5.6, maxX: 5.6, minZ: -4.2, maxZ: 4.3 },
  },
};

export function makeContext(g, R, cfg, o) {
  return { g, R, o, cfg, anims: [], lamps: [], beams: [], obs: [], veh: [], inter: [] };
}

function place(c, obj, x, z, rot = 0, y = 0) {
  obj.position.set(x, y, z);
  obj.rotation.y = rot;
  c.g.add(obj);
  return obj;
}

function circle(c, x, z, r) {
  const ob = { x, z, r };
  c.obs.push(ob);
  return ob;
}

// Static prop with a collision circle. Radius comes from the prop unless overridden.
export function addProp(c, obj, x, z, rot = 0, r = null) {
  place(c, obj, x, z, rot);
  const rr = r ?? obj.userData.obstacle;
  if (rr) circle(c, x, z, rr);
  return obj;
}

// Vehicle with physics data. Drivable ones get an E-to-drive interactable.
export function addVehicle(c, vehicle, x, z, rot, { drivable = false, kind = 'car', maxSpeed = 16, accel = 14, turn = 1.9 } = {}) {
  place(c, vehicle, x, z, rot);
  const h = vehicle.userData.half;
  const ob = circle(c, x, z, Math.max(h.x, h.z) * 0.85);
  const v = { g: vehicle, x, z, heading: rot, speed: 0, kind, drivable, ob, half: h, maxSpeed, accel, turn, driven: false };
  c.veh.push(v);
  if (drivable) c.inter.push({ x, z, r: 2.6, kind: 'drive', label: kind === 'atv' ? 'Ride the ATV' : 'Drive', veh: v });
  return v;
}

// Seat in furniture space. (lx, lz) is local to the piece at (fx, fz) with yaw rot.
export function seatAt(fx, fz, rot, lx, lz) {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return { x: fx + lx * c + lz * s, z: fz - lx * s + lz * c, yaw: rot + Math.PI };
}

export function addSeat(c, fx, fz, rot, lx, lz, label = 'Sit down') {
  const seat = seatAt(fx, fz, rot, lx, lz);
  c.inter.push({ x: seat.x, z: seat.z, r: 1.4, kind: 'sit', label, seat });
  return seat;
}

// Object hung on the back wall (its face is at z = -4.5).
function wallItem(c, obj, x, y) {
  obj.position.set(x, y, -4.45);
  c.g.add(obj);
  return obj;
}

function addWall(c, w, h, d, x, y, z, color) {
  return rbox(w, h, d, 0.04, surface(color, { rough: 0.95, speck: 0xb9a48a, repeat: 4 }), c.g, x, y, z);
}

// ---------- Campsite ----------

export function buildCamp(c) {
  const { g, R } = c;
  mesh(new THREE.PlaneGeometry(400, 400), surface(0x5f9e4d, { rough: 0.95, speck: 0x3f7a34, repeat: 60 }), g, 0, 0, 0, -Math.PI / 2);

  // River along x = -30, with a canoe drifting in it.
  const water = new THREE.MeshPhysicalMaterial({ color: 0x2f7fa8, roughness: 0.08, metalness: 0.1, clearcoat: 1 });
  mesh(new THREE.PlaneGeometry(14, 400), water, g, -30, 0.03, 0, -Math.PI / 2);
  place(c, buildCanoe(0xe85a2a), -27, 4, 0.2, 0.02);

  // Forest around the clearing. Pines, bushes and rocks avoid the clearing and the river.
  const inClearing = (x, z) => x > -18 && x < 18 && z > -48 && z < 14;
  const inRiver = (x) => x > -40 && x < -20;
  for (let i = 0; i < 120; i++) {
    const a = R() * Math.PI * 2;
    const r = 20 + R() * 44;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (inClearing(x, z) || inRiver(x)) continue;
    const col = [0x2e5b3a, 0x3a6b3f, 0x24503a][Math.floor(R() * 3)];
    const treeKey = TREE_KEYS[Math.floor(R() * TREE_KEYS.length)];
    // Trees block only at the trunk, so the player can walk up to them.
    addProp(c, kitOr(treeKey, () => buildPine(col, 0.9 + R() * 0.8)), x, z, R() * Math.PI * 2, 0.7);
  }
  for (let i = 0; i < 40; i++) {
    const a = R() * Math.PI * 2;
    const r = 8 + R() * 30;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (inClearing(x, z) || inRiver(x)) continue;
    addProp(c, kitOr(BUSH_KEYS[i % BUSH_KEYS.length], () => buildBush([0x3f7d45, 0x4f8f4a, 0x2f6b3a][i % 3], i + 2)), x, z, R() * 6, 0);
  }
  for (let i = 0; i < 14; i++) {
    const a = R() * Math.PI * 2;
    const r = 10 + R() * 28;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (inClearing(x, z) || inRiver(x)) continue;
    addProp(c, kitOr(ROCK_KEYS[Math.floor(R() * ROCK_KEYS.length)], () => buildRock(0x6b7078, 0.7 + R() * 0.8)), x, z, R() * 6);
  }

  // Two tents, sleeping bags and a backpack.
  addProp(c, kitOr('hexagon/tent', () => buildTent(0xe8604c)), -5, -8, 0.35);
  addProp(c, kitOr('hexagon/tent', () => buildTent(0x3d7fb0)), 4.5, -6, -0.4);
  place(c, buildSleepingBag(0xf2c230), -2.6, -10.5, 0.9);
  place(c, buildSleepingBag(0x7fc8a9), 7.6, -8.4, -0.5);
  place(c, buildBackpack(0xe8702a), 2.6, -9.2, 0.3, 0.02);

  // Campfire with flicker, and a warm light that pulses with it.
  const fire = buildCampfire();
  addProp(c, fire, 0, -14, 0);
  c.anims.push((t) => fire.userData.anim(t));
  const fireLight = new THREE.PointLight(0xff8a3a, 30, 18, 2);
  fireLight.position.set(0, 1.2, -14);
  g.add(fireLight);
  c.anims.push((t) => { fireLight.intensity = 30 + Math.sin(t * 11) * 4 + Math.sin(t * 5.3) * 3; });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    place(c, kitOr('resource/Wood_Log_A', () => buildLog(1.8)), Math.cos(a) * 1.5, -14 + Math.sin(a) * 1.5, a + Math.PI / 2, 0);
  }

  // Four camp chairs around the fire, each facing it.
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const px = Math.cos(a) * 2.5;
    const pz = -14 + Math.sin(a) * 2.5;
    const rot = Math.atan2(0 - px, -14 - pz);
    addProp(c, buildCampChair([0x2f6b9a, 0xd9463a, 0x3c7d6a, 0xf2c230][i]), px, pz, rot);
    addSeat(c, px, pz, rot, 0, 0.05, 'Sit by the fire');
  }

  // Picnic table, cooler and lanterns.
  addProp(c, buildPicnicTable(), 7, -14, 0.2);
  addProp(c, buildCooler(0x2f8fd1), -3, -3, 0.4);
  for (const [x, z] of [[-2.4, -5.5], [3.2, -3.2]]) {
    place(c, buildLantern(), x, z, 0);
    const l = new THREE.PointLight(0xffc45a, 22, 9, 2);
    l.position.set(x, 1.0, z);
    g.add(l);
    c.lamps.push(l);
  }

  // Supplies by the tents: a wooden crate and a barrel. Skipped if the models are missing.
  const crate = kit('fantasy/Crate_Wooden');
  if (crate) addProp(c, crate, -8, -2.5, 0.3);
  const barrel = kit('fantasy/Barrel');
  if (barrel) addProp(c, barrel, 7, -1.5, 0);

  // A drivable ATV parked at the edge of the clearing.
  addVehicle(c, buildATV(0xf2c230), 10, 4, 0.6, { drivable: true, kind: 'atv', maxSpeed: 12, accel: 10, turn: 2.4 });

  return c;
}

// ---------- Street race ----------

export function buildRace(c) {
  const { g } = c;
  mesh(new THREE.PlaneGeometry(400, 400), surface(0x3a3d45, { rough: 0.6, speck: 0x2a2d33, repeat: 50 }), g, 0, 0, 0, -Math.PI / 2);

  // Lane markings: dashed centre line, solid edge lines, and a checkered start strip.
  const white = mats.matte(0xf2f2f2, 0.6);
  for (let z = 30; z > -110; z -= 6) rbox(0.16, 0.01, 2.6, 0.005, white, g, 0, 0.01, z);
  for (const x of [-12.3, 12.3]) rbox(0.22, 0.01, 150, 0.005, white, g, x, 0.01, -55);
  for (let i = -12; i < 12; i++) {
    rbox(1.2, 0.01, 0.8, 0.005, i % 2 === 0 ? white : mats.matte(0x17181b, 0.6), g, i * 1.2 + 0.6, 0.01, 12);
  }

  // Barriers along both edges, with a collision circle for each piece.
  for (let z = 20; z > -95; z -= 2.2) {
    addProp(c, buildBarrier(), -13.5, z, Math.PI / 2, 1.0);
    addProp(c, buildBarrier(), 13.5, z, Math.PI / 2, 1.0);
  }
  for (const [x, z] of [[-14, 24], [14, 24], [-14, -100], [14, -100]]) addProp(c, buildTyreStack(4), x, z, 0);

  // Pit supplies beside the start-line tyres: two fuel barrels and a jerrycan.
  for (const [key, x, z] of [['resource/Fuel_A_Barrel', -16, 29.5], ['resource/Fuel_B_Barrel', -16, 31.2], ['resource/Fuel_A_Jerrycan', 16, 29]]) {
    const m = kit(key);
    if (m) addProp(c, m, x, z, 0.4);
  }
  for (let z = 10; z > -110; z -= 30) {
    addProp(c, kitOr('city/streetlight', () => buildStreetLamp(0xffd9a0)), -11.4, z, 0);
    addProp(c, kitOr('city/streetlight', () => buildStreetLamp(0xffd9a0)), 11.4, z - 15, 0);
  }
  for (let z = -4; z > -70; z -= 9) {
    addProp(c, kitOr('platformer/cone', buildCone), 2.4, z, 0);
  }

  // Parked cars in the lanes; the police car and two others can be driven.
  addVehicle(c, kitOr('city/car_hatchback', () => buildSportsCar(0xff3d5a, 0x2de2ff)), -3.6, -12, 0);
  addVehicle(c, kitOr('city/car_stationwagon', () => buildMuscleCar(0xe0a422, 0x1e8c6e)), 3.6, -12, Math.PI);
  addVehicle(c, kitOr('city/car_police', buildPoliceCar), -3.6, -26, 0, { drivable: true, maxSpeed: 26, accel: 18, turn: 2.1 });
  addVehicle(c, kitOr('city/car_taxi', () => buildVan(0xf6c31a)), 3.6, -32, Math.PI);
  addVehicle(c, kitOr('city/car_sedan', () => buildSportsCar(0xf2f4f7, 0x1d3f7a, { underglowColor: 0x5ec8ff })), -3.6, -44, 0, { drivable: true, maxSpeed: 28, accel: 20, turn: 2.2 });
  addVehicle(c, kitOr('city/car_hatchback', () => buildSportsCar(0xff2d75, 0x2de2ff)), 3.6, -52, Math.PI, { drivable: true, maxSpeed: 24, accel: 16, turn: 2.0 });
  // Four more parked cars so the lanes read as a lineup rather than a few cars in the distance.
  addVehicle(c, kitOr('city/car_taxi', () => buildVan(0xf6c31a)), 3.6, -20, Math.PI);
  addVehicle(c, kitOr('city/car_stationwagon', () => buildMuscleCar(0xe0a422, 0x1e8c6e)), -3.6, -38, 0);
  addVehicle(c, kitOr('city/car_police', buildPoliceCar), 3.6, -60, Math.PI);
  addVehicle(c, kitOr('city/car_hatchback', () => buildSportsCar(0xf2f4f7, 0x1d3f7a)), -3.6, -68, 0);
  return c;
}

// ---------- Living room ----------

export function buildHome(c) {
  const { g } = c;

  // Open-plan floor, wood, with the room walls at the back and sides.
  mesh(new THREE.PlaneGeometry(80, 80), surface(0xb8815a, { rough: 0.55, speck: 0x8a5a33, repeat: 14 }), g, 0, 0, 0, -Math.PI / 2);
  addWall(c, 12, 3.3, 0.2, 0, 1.65, -4.6, 0xf2d7b0);     // back wall
  addWall(c, 0.2, 3.3, 9.2, -6, 1.65, 0, 0xefcfa8);      // left wall
  addWall(c, 0.2, 3.3, 9.2, 6, 1.65, 0, 0xefcfa8);       // right wall
  addWall(c, 12, 0.2, 9.2, 0, 3.3, 0, 0xf6e6d2);         // ceiling strip, so the camera reads as indoors

  // Window, AC unit, picture and cabinets on the back wall.
  wallItem(c, buildWindow(1.8, 1.3), -2.2, 1.9);
  wallItem(c, buildWallAC(), -4.4, 2.7);
  wallItem(c, kitOr('furniture/pictureframe_large_A', () => buildPictureFrame(0.9, 0.7, 0xe9a13b)), -4.5, 1.4);
  wallItem(c, buildCabinet(0x2b2e35), 4.4, 2.2);
  wallItem(c, buildCabinet(0x2b2e35), 4.4, 0.45);

  // Wall shelf above the TV, bookshelf on the left wall.
  wallItem(c, kitOr('furniture/shelf_B_large', () => buildWallShelf()), 2.3, 2.5);
  addProp(c, kitOr('fantasy/Bookcase_2', () => buildBookshelf(7)), -5.5, 1.2, Math.PI / 2, 0.75);

  // TV on the sideboard, facing the room.
  addProp(c, buildSideboard(0x3d2a1e), 2.3, -4.25, 0, 1.1);
  const tv = buildTV();
  tv.position.set(2.3, 0, -4.2);
  g.add(tv);

  // Sofa facing the TV, with the coffee table between them.
  const sofaRot = Math.PI;
  addProp(c, kitOr('furniture/couch', () => buildSofa(0xd9c7b2, 0xe9dccb)), 2.3, 0.8, sofaRot, 1.2);
  addSeat(c, 2.3, 0.8, sofaRot, -0.6, 0.1, 'Sit on the sofa');
  addSeat(c, 2.3, 0.8, sofaRot, 0.6, 0.1, 'Sit on the sofa');
  addProp(c, buildCoffeeTable(), 2.3, -0.9, 0, 0.8);
  place(c, buildFruitBowl(), 2.3, -0.9, 0, 0.53);
  place(c, buildMug(0xf3efe6), 2.8, -0.6, 0, 0.53);
  place(c, buildMug(0xd9463a), 1.8, -1.2, 0, 0.53);
  place(c, kitOr('furniture/rug_rectangle_A', () => buildRug(0xb8553a)), 2.3, -0.5, 0, 0);

  // Blue armchair turned toward the coffee table.
  const armRot = 2.09;
  addProp(c, kitOr('furniture/armchair_pillows', () => buildArmchair(0x2d5fb8)), -2.2, 1.6, armRot, 0.8);
  addSeat(c, -2.2, 1.6, armRot, 0, 0.05, 'Sit in the armchair');

  // Floor lamp (a warm light), plants, dumbbells.
  addProp(c, kitOr('furniture/lamp_standing', buildFloorLamp), -4.3, 2.6, 0, 0.3);
  const lampLight = new THREE.PointLight(0xffd58a, 26, 9, 2);
  lampLight.position.set(-4.3, 1.9, 2.6);
  g.add(lampLight);
  c.lamps.push(lampLight);
  addProp(c, buildTopiary(0x8a5a2b), 5.1, 3.2, 0, 0.35);
  addProp(c, buildPlant(0xc9a27a, 0x3f8a4c, true), -5.1, -3.3, 0, 0.35);
  addProp(c, buildPlant(0xd9d4c8, 0x4a9a58, false), 4.8, -3.3, 0, 0.3);
  place(c, buildDumbbell(0x2f8f8a), -3.0, -1.2, 0.4);
  place(c, buildDumbbell(0xd9463a), -3.0, -0.7, 1.1);
  return c;
}

export const SET_BUILDERS = { camp: buildCamp, race: buildRace, home: buildHome };
