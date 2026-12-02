// Shared helpers for every prop: cached materials and geometry, rounded boxes,
// canvas textures, and a shadow flag setter. Nothing here touches the DOM
// except the optional canvas textures, so the builders also run in Node for tests.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const cache = new Map();

function cached(key, make) {
  let v = cache.get(key);
  if (!v) {
    v = make();
    cache.set(key, v);
  }
  return v;
}

export const mats = {
  // Clearcoat paint: the glossy look on the reference cars.
  paint(color, { clearcoat = 0.8, rough = 0.32 } = {}) {
    return cached(`paint:${color}:${clearcoat}:${rough}`, () => new THREE.MeshPhysicalMaterial({
      color, roughness: rough, metalness: 0.05, clearcoat, clearcoatRoughness: 0.12,
    }));
  },
  matte(color, rough = 0.85) {
    return cached(`matte:${color}:${rough}`, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
  },
  fabric(color) {
    return cached(`fabric:${color}`, () => new THREE.MeshStandardMaterial({ color, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }));
  },
  chrome() {
    return cached('chrome', () => new THREE.MeshStandardMaterial({ color: 0xdfe6ee, roughness: 0.18, metalness: 1 }));
  },
  rubber() {
    return cached('rubber', () => new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.9 }));
  },
  glass(tint = 0x1c2a3a) {
    return cached(`glass:${tint}`, () => new THREE.MeshPhysicalMaterial({
      color: tint, roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.85,
    }));
  },
  // Emissive material: lights, neon, flames. Feeds the bloom pass.
  glow(color, intensity = 2) {
    return cached(`glow:${color}:${intensity}`, () => new THREE.MeshStandardMaterial({
      color: 0x000000, emissive: color, emissiveIntensity: intensity, roughness: 0.4,
    }));
  },
  basic(color) {
    return cached(`basic:${color}`, () => new THREE.MeshBasicMaterial({ color }));
  },
  skin: () => mats.matte(0xf0c9a4, 0.7),
};

// Canvas noise texture for ground surfaces. Returns null without a DOM (tests).
export function noiseTex(base, speck, { size = 256, repeat = 8 } = {}) {
  if (typeof document === 'undefined') return null;
  return cached(`tex:${base}:${speck}:${size}:${repeat}`, () => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const x = cv.getContext('2d');
    x.fillStyle = base;
    x.fillRect(0, 0, size, size);
    for (let i = 0; i < size * size * 0.08; i++) {
      x.globalAlpha = Math.random() * 0.45;
      x.fillStyle = speck;
      x.fillRect(Math.random() * size, Math.random() * size, 1 + Math.random() * 2, 1 + Math.random() * 2);
    }
    x.globalAlpha = 1;
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });
}

// Ground or wall material with an optional noise texture.
export function surface(color, { rough = 0.9, speck = null, repeat = 8 } = {}) {
  const map = speck ? noiseTex(`#${color.toString(16).padStart(6, '0')}`, speck, { repeat }) : null;
  return cached(`surf:${color}:${rough}:${speck}:${repeat}`, () => new THREE.MeshStandardMaterial({
    color: map ? 0xffffff : color, map, roughness: rough, metalness: 0,
  }));
}

export function geo(kind, ...args) {
  return cached(`geo:${kind}:${args.join(',')}`, () => {
    switch (kind) {
      case 'rbox': {
        const [w, h, d, r] = args;
        const rr = Math.max(0.001, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
        return new RoundedBoxGeometry(w, h, d, 3, rr);
      }
      case 'box': return new THREE.BoxGeometry(...args);
      case 'cyl': return new THREE.CylinderGeometry(...args);
      case 'sph': return new THREE.SphereGeometry(...args);
      case 'cap': return new THREE.CapsuleGeometry(...args);
      case 'cone': return new THREE.ConeGeometry(...args);
      case 'tor': return new THREE.TorusGeometry(...args);
      default: throw new Error(`unknown geometry ${kind}`);
    }
  });
}

// Mesh factories. Each one casts and receives shadows and adds itself to parent.
export function mesh(g, m, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}

export function rbox(w, h, d, r, m, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  return mesh(geo('rbox', w, h, d, r), m, parent, x, y, z, rx, ry, rz);
}

export function cyl(rt, rb, h, seg, m, parent, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  return mesh(geo('cyl', rt, rb, h, seg), m, parent, x, y, z, rx, ry, rz);
}

export function sphere(r, m, parent, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  const o = mesh(geo('sph', r, 20, 14), m, parent, x, y, z);
  o.scale.set(sx, sy, sz);
  return o;
}

export function group(parent, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  if (parent) parent.add(g);
  return g;
}

// Wheel with tyre, rim and hub. Axle runs along X. Rolls along the car's forward (-Z).
export function wheel(parent, x, y, z, radius = 0.42, width = 0.34, rimColor = 0xdfe6ee) {
  const g = group(parent, x, y, z);
  g.rotation.z = 0; // axle is set by the rotation below
  cyl(radius, radius, width, 28, mats.rubber(), g, 0, 0, 0, 0, 0, Math.PI / 2);
  cyl(radius * 0.6, radius * 0.6, width + 0.02, 20, mats.paint(rimColor, { clearcoat: 0.9, rough: 0.2 }), g, 0, 0, 0, 0, 0, Math.PI / 2);
  cyl(radius * 0.18, radius * 0.18, width + 0.04, 12, mats.chrome(), g, 0, 0, 0, 0, 0, Math.PI / 2);
  return g;
}

// Glass-only layer above a body (windscreen, windows).
export function glassBlock(w, h, d, r, parent, x, y, z) {
  return rbox(w, h, d, r, mats.glass(), parent, x, y, z);
}

export function setShadow(root, cast = true, receive = true) {
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = receive;
    }
  });
  return root;
}

// Frees GPU resources of everything under obj. Cached materials and geometries
// are re-created on the next use, so sharing is safe.
export function disposeTree(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
  });
}
