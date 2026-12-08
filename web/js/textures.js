// Procedural 64x64 pixel textures, painted with the palette. One texture repeat = 2 m unless noted.
import * as THREE from 'three';
import { P } from './palette.js';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const pick = a => a[rnd() * a.length | 0];

// 3x5 stencil font for signs and crate markings
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111', F: '111100110100100',
  G: '011100101101011', H: '101101111101101', I: '111010010010111', K: '101101110101101', L: '100100100100111', N: '101111111111101',
  O: '010101101101010', R: '110101110101101', S: '011100010001110', T: '111010010010010', X: '101101010101101', Y: '101101010010010',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', ' ': '000000000000000'
};
function text(g, str, x, y, col, s = 1) {
  g.fillStyle = col;
  for (const ch of str) {
    const f = FONT[ch] || FONT[' '];
    for (let i = 0; i < 15; i++) if (f[i] === '1') g.fillRect(x + (i % 3) * s, y + (i / 3 | 0) * s, s, s);
    x += 4 * s;
  }
}
const textW = (str, s = 1) => str.length * 4 * s - s;

function noise(g, x, y, w, h, cols, density = 1) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (rnd() < density) { g.fillStyle = pick(cols); g.fillRect(i, j, 1, 1); }
}
function bevel(g, x, y, w, h, lite, dark) {
  g.fillStyle = lite; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h);
  g.fillStyle = dark; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h);
}
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function rivets(g, pts, c1 = P.k9, c2 = P.k3) { for (const [x, y] of pts) { rect(g, x, y, 1, 1, c1); rect(g, x + 1, y + 1, 1, 1, c2); } }
function hazard(g, x, y, w, h, period = 8) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { g.fillStyle = ((i + j) % period) < period / 2 ? P.y3 : P.k1; g.fillRect(x + i, y + j, 1, 1); }
}

const PAINT = {
  wallSteel(g) {
    rect(g, 0, 0, 64, 64, P.k5); noise(g, 0, 0, 64, 64, [P.k4, P.k6, P.s2], 0.35);
    for (const x of [0, 32]) { bevel(g, x, 0, 32, 40, P.k8, P.k2); rivets(g, [[x + 3, 3], [x + 27, 3], [x + 3, 35], [x + 27, 35]]); }
    rect(g, 0, 40, 64, 6, P.k3); bevel(g, 0, 40, 64, 6, P.k6, P.k1);
    for (let x = 4; x < 64; x += 8) rect(g, x, 42, 4, 2, P.k1);
    rect(g, 0, 46, 64, 18, P.s2); noise(g, 0, 46, 64, 18, [P.s1, P.s3, P.k4], 0.3); bevel(g, 0, 46, 64, 18, P.s3, P.k1);
  },
  wallConcrete(g, crack) {
    rect(g, 0, 0, 64, 64, P.k6); noise(g, 0, 0, 64, 64, [P.k5, P.k7, P.k6, P.k5], 0.6);
    for (let r = 0; r < 8; r++) {
      const y = r * 8, off = (r & 1) * 8;
      rect(g, 0, y, 64, 1, P.k3);
      for (let x = off; x < 64 + 16; x += 16) rect(g, x % 64, y, 1, 8, P.k3);
      rect(g, 0, y + 1, 64, 1, P.k8);
    }
    if (crack) { let x = 30, y = 8; g.fillStyle = P.k2; for (let i = 0; i < 46; i++) { g.fillRect(x, y, 1, 1); y++; x += rnd() < 0.5 ? -1 : 1; } }
    for (let i = 0; i < 6; i++) rect(g, rnd() * 64 | 0, 56 + (rnd() * 8 | 0), 3, 1, P.b3);
  },
  wallOffice(g) {
    rect(g, 0, 0, 64, 40, P.b8); noise(g, 0, 0, 64, 40, [P.b7, P.w0], 0.25);
    for (let x = 0; x < 64; x += 8) rect(g, x, 0, 1, 40, P.b7);
    rect(g, 0, 38, 64, 3, P.b5); rect(g, 0, 41, 64, 23, P.t2); noise(g, 0, 41, 64, 23, [P.t1, P.t3], 0.35);
    for (const x of [0, 32]) bevel(g, x + 2, 44, 28, 17, P.t3, P.t1);
  },
  wallRack(g) {
    rect(g, 0, 0, 64, 64, P.k2);
    for (const x of [1, 33]) {
      rect(g, x, 0, 30, 64, P.k3); bevel(g, x, 0, 30, 64, P.k6, P.k0);
      for (let y = 3; y < 62; y += 5) {
        rect(g, x + 2, y, 26, 4, P.k1); bevel(g, x + 2, y, 26, 4, P.k5, P.k0);
        for (let i = 0; i < 3; i++) rect(g, x + 4 + i * 3, y + 1, 1, 1, pick([P.g4, P.g4, P.y4, P.c3, P.k4]));
        noise(g, x + 14, y + 1, 12, 2, [P.k0, P.k4], 0.5);
      }
    }
  },
  wallExit(g) {
    PAINT.wallSteel(g);
    rect(g, 12, 10, 40, 16, P.k0); bevel(g, 12, 10, 40, 16, P.k7, P.k0);
    rect(g, 14, 12, 36, 12, P.g2); text(g, 'EXIT', 32 - textW('EXIT', 2) / 2, 13, P.g5, 2);
  },
  door(g) {
    rect(g, 0, 0, 64, 64, P.k6); noise(g, 0, 0, 64, 64, [P.k5, P.k7], 0.3);
    bevel(g, 0, 0, 64, 64, P.k9, P.k2);
    rect(g, 31, 0, 2, 64, P.k2);
    hazard(g, 0, 54, 64, 6);
    rect(g, 10, 10, 12, 20, P.k2); rect(g, 42, 10, 12, 20, P.k2); rect(g, 11, 11, 10, 18, P.s3); rect(g, 43, 11, 10, 18, P.s3);
    rivets(g, [[4, 4], [58, 4], [4, 48], [58, 48], [26, 34], [36, 34]]);
  },
  doorRed(g) {
    PAINT.door(g);
    rect(g, 0, 36, 64, 8, P.r3); rect(g, 0, 36, 64, 1, P.r5); rect(g, 0, 43, 64, 1, P.r1);
    rect(g, 26, 12, 12, 16, P.k1); rect(g, 28, 14, 8, 6, P.r4); rect(g, 30, 22, 4, 4, P.r2);
  },
  track(g) {
    rect(g, 0, 0, 64, 64, P.k3); noise(g, 0, 0, 64, 64, [P.k2, P.k4], 0.4);
    for (const x of [20, 40]) { rect(g, x, 0, 4, 64, P.k6); rect(g, x, 0, 1, 64, P.k9); }
    for (let y = 0; y < 64; y += 16) hazard(g, 0, y, 16, 4, 4);
  },
  floorPlate(g) {
    rect(g, 0, 0, 64, 64, P.k5);
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
      const o = ((y / 8) & 1) * 4;
      rect(g, x + o, y + 2, 3, 1, P.k8); rect(g, x + o + 1, y + 3, 3, 1, P.k3);
    }
    noise(g, 0, 0, 64, 64, [P.k4, P.k6, P.b2], 0.15); bevel(g, 0, 0, 64, 64, P.k7, P.k2);
  },
  floorDock(g) {
    rect(g, 0, 0, 64, 64, P.k5); noise(g, 0, 0, 64, 64, [P.k4, P.k6, P.k5, P.k4], 0.7);
    for (let i = 0; i < 5; i++) { const x = rnd() * 56 | 0, y = rnd() * 56 | 0; noise(g, x, y, 8, 6, [P.b2, P.k3], 0.5); }
    rect(g, 0, 0, 64, 1, P.k3); rect(g, 0, 0, 1, 64, P.k3);
    rect(g, 60, 0, 2, 64, P.y2);
  },
  floorCarpet(g) { rect(g, 0, 0, 64, 64, P.s2); noise(g, 0, 0, 64, 64, [P.s1, P.s3, P.s2, P.k4], 0.8); },
  floorTile(g) {
    for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) {
      const c = ((x + y) / 16) & 1 ? P.k6 : P.k4; rect(g, x, y, 16, 16, c); noise(g, x, y, 16, 16, [P.k5], 0.2); bevel(g, x, y, 16, 16, P.k8, P.k2);
    }
  },
  floorLift(g) { PAINT.floorPlate(g); hazard(g, 0, 0, 64, 4); hazard(g, 0, 60, 64, 4); },
  ceilTile(g) {
    rect(g, 0, 0, 64, 64, P.k7); noise(g, 0, 0, 64, 64, [P.k6, P.k8, P.k7], 0.6);
    for (const v of [0, 32]) { rect(g, v, 0, 2, 64, P.k3); rect(g, 0, v, 64, 2, P.k3); }
  },
  ceilDark(g) {
    rect(g, 0, 0, 64, 64, P.k2); noise(g, 0, 0, 64, 64, [P.k1, P.k3], 0.4);
    for (const y of [10, 42]) { rect(g, 0, y, 64, 6, P.k4); rect(g, 0, y, 64, 1, P.k6); rect(g, 0, y + 5, 64, 1, P.k1); }
    for (let x = 0; x < 64; x += 16) rect(g, x, 16, 2, 26, P.k3);
  },
  crate(g) {                                  // one repeat = 1 m (a crate face)
    rect(g, 0, 0, 64, 64, P.b5); noise(g, 0, 0, 64, 64, [P.b4, P.b6, P.b5], 0.5);
    for (let y = 0; y < 64; y += 10) rect(g, 0, y, 64, 1, P.b2);
    for (const [x, y, w, h] of [[0, 0, 64, 6], [0, 58, 64, 6], [0, 0, 6, 64], [58, 0, 6, 64]]) { rect(g, x, y, w, h, P.b6); noise(g, x, y, w, h, [P.b5, P.b7], 0.4); }
    g.fillStyle = P.b6; for (let i = 0; i < 52; i++) { g.fillRect(6 + i, 6 + i, 3, 1); }
    bevel(g, 0, 0, 64, 64, P.b7, P.b1);
    text(g, 'ARABICA', 32 - textW('ARABICA') / 2, 46, P.b1);
  },
  crateTop(g) { rect(g, 0, 0, 64, 64, P.b6); noise(g, 0, 0, 64, 64, [P.b5, P.b7], 0.5); for (let x = 0; x < 64; x += 13) rect(g, x, 0, 1, 64, P.b2); bevel(g, 0, 0, 64, 64, P.b7, P.b1); },
  truck(g) {                                  // trailer side, ribbed panels
    rect(g, 0, 0, 64, 64, P.k10); noise(g, 0, 0, 64, 64, [P.k9, P.k11], 0.3);
    for (let x = 0; x < 64; x += 8) { rect(g, x, 0, 1, 64, P.k12); rect(g, x + 1, 0, 1, 64, P.k8); }
    rect(g, 0, 22, 64, 14, P.b3); rect(g, 0, 22, 64, 1, P.b5); rect(g, 0, 35, 64, 1, P.b1);
    text(g, 'BEAN', 6, 26, P.b8); text(g, 'FREIGHT', 26, 26, P.b8);
    rect(g, 0, 60, 64, 4, P.k3);
  },
  truckTop(g) { rect(g, 0, 0, 64, 64, P.k9); for (let y = 0; y < 64; y += 8) rect(g, 0, y, 64, 1, P.k7); noise(g, 0, 0, 64, 64, [P.k8, P.b3], 0.12); },
  dockEdge(g) { rect(g, 0, 0, 64, 64, P.k3); hazard(g, 0, 6, 64, 44, 16); rect(g, 0, 0, 64, 6, P.k6); rect(g, 0, 0, 64, 1, P.k9); noise(g, 0, 50, 64, 14, [P.k2, P.k4], 0.6); },
  stepEdge(g) { rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5], 0.4); rect(g, 0, 0, 64, 10, P.y3); rect(g, 0, 0, 64, 2, P.y4); }
};

export function makeTextures() {
  const out = {};
  const make = (name, fn) => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; seed = 7 + name.length * 131;
    fn(g);
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapNearestFilter; t.generateMipmaps = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 1;
    out[name] = t;
  };
  for (const [k, fn] of Object.entries(PAINT)) make(k, g => fn(g, false));
  make('wallCrack', g => PAINT.wallConcrete(g, true));
  return out;
}
// metres per texture repeat [u, v]; v measured from the bottom of the face for these
export const TEX_SCALE = { crate: [1, 1], crateTop: [1, 1], dockEdge: [2, 1.2], stepEdge: [2, 0.3], door: [2, 0], doorRed: [2, 0], truck: [4, 3.2], truckTop: [4, 4], floorDock: [4, 4] };
export const BOTTOM_ANCHORED = new Set(['crate', 'dockEdge', 'stepEdge', 'truck', 'door', 'doorRed', 'wallExit', 'wallOffice', 'wallSteel', 'wallRack']);
