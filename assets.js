// KayKit model library (CC0). Models are loaded once at start-up from ./assets/.
// Builders ask for a model with kit(key) or kitOr(key, fallback). When a model is
// missing or failed to load, the procedural version is used instead, so a build
// never breaks because of an asset.
//
// Scale: each pack has its own unit size, so every entry carries the scale that
// brings it to the game's metres. rot is a Y-rotation offset (radians) to correct
// the model's facing if it turns out the wrong way round in play.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CITY = 4.7;      // City Builder pieces: a 2-unit building tile is about 9.4 m
const FOREST = 1.6;    // Forest Nature trees
const HEX = 4;         // Medieval Hexagon props
const ONE = 1;         // Furniture, Dungeon, Platformer, Halloween pieces are already in metres
const CAR_FACING = Math.PI; // KayKit cars face +Z (front wheels at +Z); the game's cars face -Z

const MANIFEST = {
  'city/building_A': { file: 'assets/city/building_A.gltf', scale: CITY },
  'city/building_B': { file: 'assets/city/building_B.gltf', scale: CITY },
  'city/building_C': { file: 'assets/city/building_C.gltf', scale: CITY },
  'city/building_D': { file: 'assets/city/building_D.gltf', scale: CITY },
  'city/building_E': { file: 'assets/city/building_E.gltf', scale: CITY },
  'city/building_F': { file: 'assets/city/building_F.gltf', scale: CITY },
  'city/building_G': { file: 'assets/city/building_G.gltf', scale: CITY },
  'city/building_H': { file: 'assets/city/building_H.gltf', scale: CITY },
  'city/car_hatchback': { file: 'assets/city/car_hatchback.gltf', scale: CITY, rot: CAR_FACING },
  'city/car_police': { file: 'assets/city/car_police.gltf', scale: CITY, rot: CAR_FACING },
  'city/car_sedan': { file: 'assets/city/car_sedan.gltf', scale: CITY, rot: CAR_FACING },
  'city/car_stationwagon': { file: 'assets/city/car_stationwagon.gltf', scale: CITY, rot: CAR_FACING },
  'city/car_taxi': { file: 'assets/city/car_taxi.gltf', scale: CITY, rot: CAR_FACING },
  'city/streetlight': { file: 'assets/city/streetlight.gltf', scale: CITY },
  'city/trafficlight_A': { file: 'assets/city/trafficlight_A.gltf', scale: CITY },
  'city/bench': { file: 'assets/city/bench.gltf', scale: CITY },
  'city/firehydrant': { file: 'assets/city/firehydrant.gltf', scale: CITY },

  'forest/Tree_1_A': { file: 'assets/forest/Tree_1_A_Color1.gltf', scale: FOREST },
  'forest/Tree_2_A': { file: 'assets/forest/Tree_2_A_Color1.gltf', scale: FOREST },
  'forest/Tree_3_A': { file: 'assets/forest/Tree_3_A_Color1.gltf', scale: FOREST },
  'forest/Tree_4_A': { file: 'assets/forest/Tree_4_A_Color1.gltf', scale: FOREST },
  'forest/Tree_Bare_1_A': { file: 'assets/forest/Tree_Bare_1_A_Color1.gltf', scale: FOREST },
  'forest/Bush_1_A': { file: 'assets/forest/Bush_1_A_Color1.gltf', scale: 5 },
  'forest/Bush_2_A': { file: 'assets/forest/Bush_2_A_Color1.gltf', scale: 5 },
  'forest/Bush_3_A': { file: 'assets/forest/Bush_3_A_Color1.gltf', scale: 5 },
  'forest/Rock_1_A': { file: 'assets/forest/Rock_1_A_Color1.gltf', scale: 2.5 },
  'forest/Rock_2_A': { file: 'assets/forest/Rock_2_A_Color1.gltf', scale: 2.5 },
  'forest/Rock_3_A': { file: 'assets/forest/Rock_3_A_Color1.gltf', scale: 2.5 },

  'furniture/couch': { file: 'assets/furniture/couch.gltf', scale: ONE },
  'furniture/couch_pillows': { file: 'assets/furniture/couch_pillows.gltf', scale: ONE },
  'furniture/armchair': { file: 'assets/furniture/armchair.gltf', scale: ONE },
  'furniture/armchair_pillows': { file: 'assets/furniture/armchair_pillows.gltf', scale: ONE },
  'furniture/lamp_standing': { file: 'assets/furniture/lamp_standing.gltf', scale: ONE },
  'furniture/lamp_table': { file: 'assets/furniture/lamp_table.gltf', scale: ONE },
  'furniture/rug_rectangle_A': { file: 'assets/furniture/rug_rectangle_A.gltf', scale: ONE },
  'furniture/pictureframe_large_A': { file: 'assets/furniture/pictureframe_large_A.gltf', scale: ONE },
  'furniture/cabinet_medium': { file: 'assets/furniture/cabinet_medium.gltf', scale: ONE },
  'furniture/shelf_B_large': { file: 'assets/furniture/shelf_B_large.gltf', scale: ONE },
  'furniture/book_set': { file: 'assets/furniture/book_set.gltf', scale: ONE },
  'furniture/pillow_A': { file: 'assets/furniture/pillow_A.gltf', scale: ONE },
  'furniture/chair_A': { file: 'assets/furniture/chair_A.gltf', scale: ONE },

  'dungeon/chair': { file: 'assets/dungeon/chair.gltf', scale: ONE },
  'dungeon/table_medium': { file: 'assets/dungeon/table_medium.gltf', scale: ONE },
  'dungeon/table_small': { file: 'assets/dungeon/table_small.gltf', scale: ONE },
  'dungeon/torch_lit': { file: 'assets/dungeon/torch_lit.gltf', scale: ONE },

  'hexagon/tent': { file: 'assets/hexagon/tent.gltf', scale: HEX },
  'hexagon/barrel': { file: 'assets/hexagon/barrel.gltf', scale: HEX },
  'hexagon/crate_A_big': { file: 'assets/hexagon/crate_A_big.gltf', scale: HEX },
  'hexagon/tree_single_A_cut': { file: 'assets/hexagon/tree_single_A_cut.gltf', scale: HEX },
  'hexagon/rock_single_A': { file: 'assets/hexagon/rock_single_A.gltf', scale: HEX },

  'platformer/cone': { file: 'assets/platformer/cone.gltf', scale: ONE },
  'platformer/cone_blue': { file: 'assets/platformer/cone_blue.gltf', scale: ONE },
  'halloween/lantern_standing': { file: 'assets/halloween/lantern_standing.gltf', scale: ONE },

  // Space Base (CC0). Measured in metres already.
  'space/landingpad_small': { file: 'assets/space/landingpad_small.gltf', scale: ONE },
  'space/lander_A': { file: 'assets/space/lander_A.gltf', scale: ONE },
  'space/solarpanel': { file: 'assets/space/solarpanel.gltf', scale: ONE },
  'space/windturbine_low': { file: 'assets/space/windturbine_low.gltf', scale: ONE },

  // ResourceBits (CC0). Measured in metres already.
  'resource/Wood_Log_A': { file: 'assets/resource/Wood_Log_A.gltf', scale: ONE },
  'resource/Fuel_A_Barrel': { file: 'assets/resource/Fuel_A_Barrel.gltf', scale: ONE },
  'resource/Fuel_B_Barrel': { file: 'assets/resource/Fuel_B_Barrel.gltf', scale: ONE },
  'resource/Fuel_A_Jerrycan': { file: 'assets/resource/Fuel_A_Jerrycan.gltf', scale: ONE },

  // Fantasy Props MegaKit (CC0). Measured in metres already.
  'fantasy/Bookcase_2': { file: 'assets/fantasy/Bookcase_2.gltf', scale: ONE },
  'fantasy/Crate_Wooden': { file: 'assets/fantasy/Crate_Wooden.gltf', scale: ONE },
  'fantasy/Barrel': { file: 'assets/fantasy/Barrel.gltf', scale: ONE },
};

// Loaded templates: key -> { template: Group, meta: { half, rad, height } }
const library = new Map();
const loader = new GLTFLoader();

function wrapModel(gltfScene, entry) {
  const wrap = new THREE.Group();
  gltfScene.scale.setScalar(entry.scale);
  gltfScene.rotation.y = entry.rot || 0;
  wrap.add(gltfScene);
  return wrap;
}

// Loads every manifest entry in parallel. A failed file is logged and skipped.
export async function loadKit() {
  const jobs = Object.entries(MANIFEST).map(async ([key, entry]) => {
    try {
      const gltf = await loader.loadAsync(entry.file);
      const wrap = wrapModel(gltf.scene, entry);
      wrap.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const size = new THREE.Box3().setFromObject(wrap).getSize(new THREE.Vector3());
      const half = { x: size.x / 2, z: size.z / 2 };
      library.set(key, {
        template: wrap,
        meta: { half, rad: Math.max(half.x, half.z), height: size.y },
      });
    } catch (err) {
      console.warn('model not loaded, using procedural fallback:', key, err?.message || err);
    }
  });
  await Promise.all(jobs);
  return library.size;
}

// A fresh copy of a loaded model, or null if it isn't available.
// The copy carries userData.half (for vehicles), userData.height and userData.obstacle (for props).
export function kit(key, obstacle = null) {
  const item = library.get(key);
  if (!item) return null;
  const g = item.template.clone(true);
  g.userData.half = { ...item.meta.half };
  g.userData.height = item.meta.height;
  g.userData.obstacle = obstacle ?? item.meta.rad;
  g.userData.kit = key;
  return g;
}

// The model if it loaded, otherwise whatever the fallback builds.
export function kitOr(key, fallback, obstacle = null) {
  return kit(key, obstacle) ?? fallback();
}

export function kitReady() {
  return library.size > 0;
}
