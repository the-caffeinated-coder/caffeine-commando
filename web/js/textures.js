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
  M: '101111111101101', P: '110101110100100', U: '101101101101111', V: '101101101101010', W: '101101111111101',
  0: '111101101101111', 1: '010110010010111', 2: '110001010100111', 3: '110001010001110', 4: '101101111001001',
  5: '111100110001110', 6: '011100110101010', 7: '111001010010010', 8: '010101010101010', 9: '010101011001110',
  '-': '000000111000000', ' ': '000000000000000'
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

// a splash with droplets around it, and a drip running down from a point (Level 5)
function splat(g, x, y, r, cols) {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j * 1.2); if (d <= r - rnd() * 1.2) { g.fillStyle = d > r - 1.5 ? cols[0] : cols[1]; g.fillRect(x + i, y + j, 1, 1); } }
  for (let k = 0; k < r * 3; k++) { const a = rnd() * Math.PI * 2, d = r + 1 + rnd() * r * 1.6; g.fillStyle = pick(cols); g.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1); }
}
function drip(g, x, y, len, col) { g.fillStyle = col; g.fillRect(x, y, 1, len); g.fillRect(x, y + len, 1, 1); }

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
  stepEdge(g) { rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5], 0.4); rect(g, 0, 0, 64, 10, P.y3); rect(g, 0, 0, 64, 2, P.y4); },

  // ---- Level 2: Server Hall
  wallPanel(g) {                              // data-hall wall panels with a vent band and kick plate
    rect(g, 0, 0, 64, 64, P.k7); noise(g, 0, 0, 64, 64, [P.k6, P.k8], 0.3);
    for (const x of [0, 32]) { bevel(g, x, 0, 32, 46, P.k9, P.k4); rivets(g, [[x + 3, 3], [x + 27, 3]], P.k10, P.k4); }
    rect(g, 0, 30, 64, 8, P.k3); for (let x = 2; x < 64; x += 4) rect(g, x, 31, 2, 6, P.k1);
    rect(g, 0, 46, 64, 18, P.k4); noise(g, 0, 46, 64, 18, [P.k3, P.k5], 0.35); bevel(g, 0, 46, 64, 18, P.k6, P.k2);
    rect(g, 0, 61, 64, 3, P.k2);
  },
  rackFront(g) {                              // one rack per metre: 1U servers, drive bays and status LEDs
    rect(g, 0, 0, 64, 64, P.k1);
    for (const x of [0, 32]) {
      rect(g, x, 0, 32, 64, P.k3); bevel(g, x, 0, 32, 64, P.k6, P.k0);
      rect(g, x + 2, 2, 28, 3, P.k2); text(g, 'SRV', x + 3, 0, P.k6);
      let y = 6;
      while (y < 60) {
        const u = rnd() < 0.2 ? 8 : rnd() < 0.4 ? 5 : 3;
        rect(g, x + 2, y, 28, u - 1, P.k2); bevel(g, x + 2, y, 28, u - 1, P.k5, P.k0);
        if (u === 8) { for (let i = 0; i < 6; i++) rect(g, x + 4 + i * 4, y + 2, 3, 3, P.k5); }
        else noise(g, x + 14, y + 1, 14, u - 3, [P.k0, P.k4, P.k1], 0.6);
        for (let i = 0; i < 3; i++) if (rnd() < 0.8) rect(g, x + 4 + i * 3, y + 1, 1, 1, pick([P.g4, P.g4, P.g5, P.c3, P.y4, P.k5]));
        if (rnd() < 0.08) rect(g, x + 26, y + 1, 2, 1, P.r4);
        y += u;
      }
      rect(g, x + 2, 60, 28, 4, P.k0);
    }
  },
  rackTop(g) {                                // top of a rack row: vented lid with cable bundles
    rect(g, 0, 0, 64, 64, P.k3);
    for (let y = 2; y < 64; y += 4) for (let x = 2; x < 64; x += 4) rect(g, x, y, 2, 1, P.k1);
    for (const [x, c] of [[12, P.y2], [14, P.c1], [44, P.y2]]) { rect(g, x, 0, 3, 64, c); rect(g, x, 0, 1, 64, P.k1); }
    bevel(g, 0, 0, 32, 64, P.k6, P.k1); bevel(g, 32, 0, 32, 64, P.k6, P.k1);
  },
  floorRaised(g) {                            // 0.5 m raised-floor tiles, every third one perforated
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 4; tx++) {
      const x = tx * 16, y = ty * 16;
      rect(g, x, y, 16, 16, P.k6); noise(g, x, y, 16, 16, [P.k5, P.k7], 0.25); bevel(g, x, y, 16, 16, P.k8, P.k3);
      if ((tx + ty * 2) % 3 === 0) for (let j = 3; j < 14; j += 2) for (let i = 3; i < 14; i += 2) rect(g, x + i, y + j, 1, 1, P.k2);
      if (tx === 3 && ty === 1) { rect(g, x + 5, y + 5, 6, 6, P.k4); rect(g, x + 6, y + 6, 4, 4, P.k3); }
    }
  },
  ceilGrid(g) {                               // dark ceiling with one cable tray per repeat (4 m)
    rect(g, 0, 0, 64, 64, P.k1); noise(g, 0, 0, 64, 64, [P.k2, P.k0], 0.4);
    for (const x of [0, 16, 32, 48]) rect(g, x, 0, 1, 64, P.k3);
    const y = 26; rect(g, 0, y, 64, 9, P.k2); rect(g, 0, y, 64, 1, P.y2); rect(g, 0, y + 8, 64, 1, P.y2);
    for (let x = 2; x < 64; x += 8) rect(g, x, y + 1, 1, 7, P.y1);
    noise(g, 0, y + 2, 64, 5, [P.k0, P.c1, P.k3, P.y1], 0.55);
  },
  serverBox(g) {                              // cardboard shipping box, one per 0.4 m
    rect(g, 0, 0, 64, 64, P.b6); noise(g, 0, 0, 64, 64, [P.b5, P.b7], 0.4);
    rect(g, 0, 26, 64, 10, P.b8); rect(g, 0, 26, 64, 1, P.b5); rect(g, 0, 35, 64, 1, P.b5);
    text(g, 'SRV', 6, 6, P.b2, 2); g.fillStyle = P.b2; for (let i = 0; i < 6; i++) { g.fillRect(50 - i, 8 + i, 1 + i * 2, 1); } g.fillRect(49, 14, 3, 8);
    bevel(g, 0, 0, 64, 64, P.b7, P.b2);
  },
  boxTop(g) { rect(g, 0, 0, 64, 64, P.b6); noise(g, 0, 0, 64, 64, [P.b5, P.b7], 0.4); rect(g, 28, 0, 8, 64, P.b8); rect(g, 0, 28, 64, 8, P.b8); bevel(g, 0, 0, 64, 64, P.b7, P.b3); },
  battery(g) {                                // UPS battery cabinet face, 1 m wide, 1.8 m tall
    rect(g, 0, 0, 64, 64, P.k2); noise(g, 0, 0, 64, 64, [P.k1, P.k3], 0.3); bevel(g, 0, 0, 64, 64, P.k5, P.k0);
    rect(g, 31, 0, 2, 64, P.k0);
    rect(g, 6, 6, 20, 12, P.k0); rect(g, 8, 8, 16, 4, P.g2); text(g, '98', 10, 8, P.g5); rect(g, 8, 14, 3, 2, P.g4); rect(g, 13, 14, 3, 2, P.y4); rect(g, 18, 14, 3, 2, P.k4);
    text(g, 'UPS', 38, 7, P.y3, 2);
    for (let y = 26; y < 58; y += 3) { rect(g, 6, y, 20, 1, P.k0); rect(g, 38, y, 20, 1, P.k0); }
    hazard(g, 0, 60, 64, 4);
  },
  cabTop(g) { rect(g, 0, 0, 64, 64, P.k2); noise(g, 0, 0, 64, 64, [P.k1, P.k3], 0.3); for (let x = 4; x < 64; x += 8) rect(g, x, 8, 4, 48, P.k1); bevel(g, 0, 0, 64, 64, P.k4, P.k0); },
  wallTape(g) {                               // tape-library shelving full of cartridges
    rect(g, 0, 0, 64, 64, P.k2);
    for (let y = 0; y < 64; y += 16) {
      rect(g, 0, y + 14, 64, 2, P.k6); rect(g, 0, y + 14, 64, 1, P.k9);
      for (let x = 1; x < 64; x += 4) {
        if (rnd() < 0.1) continue;
        rect(g, x, y + 3, 3, 11, P.k1); rect(g, x, y + 4, 3, 3, pick([P.y3, P.r3, P.c2, P.g3, P.w0, P.k9]));
      }
    }
    for (const x of [0, 63]) rect(g, x, 0, 1, 64, P.k5);
  },
  wallScreen(g) {                             // the NOC's wall display (one repeat = 2 m x the 3.4 m wall)
    rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5], 0.3);
    rect(g, 0, 3, 64, 40, P.k0); rect(g, 0, 3, 64, 1, P.k6); rect(g, 0, 42, 64, 1, P.k2);
    for (let y = 7; y < 40; y += 5) for (let x = 3; x < 64; x += 6) rect(g, x, y, 1, 1, P.g1);
    const nodes = []; for (let i = 0; i < 6; i++) nodes.push([4 + rnd() * 56 | 0, 8 + rnd() * 24 | 0]);
    g.fillStyle = P.g3;
    for (let i = 1; i < nodes.length; i++) { const [x0, y0] = nodes[i - 1], [x1, y1] = nodes[i]; for (let t = 0; t <= 1; t += 0.02) g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1); }
    nodes.forEach(([x, y], i) => { rect(g, x - 1, y - 1, 3, 3, i === 3 ? P.r4 : i === 5 ? P.y4 : P.g4); });
    rect(g, 2, 35, 60, 7, P.k1); text(g, 'NOC 24-7', 4, 36, P.g4); text(g, '99', 52, 36, P.y4);
    rect(g, 0, 46, 64, 18, P.k3); bevel(g, 0, 46, 64, 18, P.k6, P.k1); rect(g, 0, 61, 64, 3, P.k2);
  },
  doorBlue(g) {
    PAINT.door(g);
    rect(g, 0, 36, 64, 8, P.c2); rect(g, 0, 36, 64, 1, P.c3); rect(g, 0, 43, 64, 1, P.c1);
    rect(g, 26, 12, 12, 16, P.k1); rect(g, 28, 14, 8, 6, P.c3); rect(g, 30, 22, 4, 4, P.c1);
  },
  desk(g) {                                   // NOC / security desk front, 0.9 m tall
    rect(g, 0, 0, 64, 64, P.k6); noise(g, 0, 0, 64, 64, [P.k5, P.k7], 0.3);
    rect(g, 0, 0, 64, 6, P.k9); rect(g, 0, 5, 64, 1, P.k4);
    for (const x of [0, 32]) { bevel(g, x + 2, 9, 28, 50, P.k7, P.k4); rect(g, x + 22, 14, 6, 40, P.k3); rect(g, x + 23, 16, 1, 1, P.g4); }
    rect(g, 0, 60, 64, 4, P.k2);
  },
  deskTop(g) {                                // seen from standing height: keyboards, papers, a mug ring
    rect(g, 0, 0, 64, 64, P.k8); noise(g, 0, 0, 64, 64, [P.k7, P.k9], 0.25);
    for (const x of [6, 38]) { rect(g, x, 34, 20, 7, P.k2); for (let i = 0; i < 9; i++) rect(g, x + 1 + i * 2, 35, 1, 1, P.k5); rect(g, x + 24, 36, 3, 5, P.k3); }
    rect(g, 30, 8, 9, 12, P.w0); rect(g, 31, 10, 7, 1, P.k8); rect(g, 31, 13, 6, 1, P.k8);
    for (let a = 0; a < 6.28; a += 0.4) rect(g, 52 + Math.cos(a) * 4 | 0, 12 + Math.sin(a) * 4 | 0, 1, 1, P.b3);
    bevel(g, 0, 0, 64, 64, P.k10, P.k5);
  },

  // ---- Level 3: Cooling Plant
  wallPlant(g) {                              // painted block wall of the plant rooms
    rect(g, 0, 0, 64, 64, P.t3); noise(g, 0, 0, 64, 64, [P.t2, P.k8, P.t3], 0.35);
    for (let r = 0; r < 8; r++) {
      const y = r * 8, off = (r & 1) * 8;
      rect(g, 0, y, 64, 1, P.t1); rect(g, 0, y + 1, 64, 1, P.k8);
      for (let x = off; x < 80; x += 16) rect(g, x % 64, y, 1, 8, P.t1);
    }
    rect(g, 0, 60, 64, 4, P.k3); rect(g, 0, 60, 64, 1, P.k6);
  },
  wallFacade(g) {                             // precast concrete panels on the outside of the plant
    rect(g, 0, 0, 64, 64, P.k6); noise(g, 0, 0, 64, 64, [P.k5, P.k7, P.k6], 0.5);
    for (let i = 0; i < 9; i++) { const x = rnd() * 64 | 0, y = rnd() * 30 | 0, n = 10 + (rnd() * 26 | 0); for (let j = 0; j < n; j++) if (rnd() < 0.7) rect(g, x, y + j, 1, 1, P.k5); }
    for (const x of [0, 32]) { rect(g, x, 0, 1, 64, P.k3); rect(g, x + 1, 0, 1, 64, P.k8); }
    rect(g, 0, 0, 64, 1, P.k3); rect(g, 0, 1, 64, 1, P.k8);
    rect(g, 0, 58, 64, 6, P.k4); noise(g, 0, 58, 64, 6, [P.k3, P.b2], 0.4);
  },
  wallLocker(g) {                             // lockers, 2 m tall, with plain wall above (one repeat = 2 m x 3.2 m)
    rect(g, 0, 0, 64, 24, P.k9); noise(g, 0, 0, 64, 24, [P.k8, P.k10], 0.3);
    for (const y of [0, 8, 16]) rect(g, 0, y, 64, 1, P.k7);
    rect(g, 0, 23, 64, 1, P.k4);
    for (let x = 0; x < 64; x += 16) {
      rect(g, x, 24, 16, 40, P.s3); noise(g, x, 24, 16, 40, [P.s2, P.s4], 0.15); bevel(g, x, 24, 16, 37, P.s4, P.s1);
      for (let i = 0; i < 4; i++) rect(g, x + 4, 27 + i * 2, 8, 1, P.s1);
      rect(g, x + 12, 42, 2, 5, P.k10); rect(g, x + 5, 36, 6, 3, P.k11); rect(g, x + 6, 37, 4, 1, P.k5);
    }
    rect(g, 0, 61, 64, 3, P.k2);
  },
  wallPipes(g) {                              // the pipe gallery: supply and return lines on brackets
    rect(g, 0, 0, 64, 64, P.k3); noise(g, 0, 0, 64, 64, [P.k2, P.k4], 0.35);
    const pipe = (y, h, c0, c1, c2) => { rect(g, 0, y, 64, h, c1); rect(g, 0, y, 64, 1, c2); rect(g, 0, y + 1, 64, 1, c2); rect(g, 0, y + h - 2, 64, 2, c0); };
    pipe(6, 11, P.c1, P.c2, P.c3); pipe(22, 9, P.b2, P.b4, P.b6); pipe(36, 5, P.k4, P.k7, P.k9); pipe(44, 4, P.y1, P.y2, P.y3);
    for (const x of [6, 38]) { rect(g, x, 3, 4, 50, P.k5); rect(g, x, 3, 1, 50, P.k8); }
    rect(g, 16, 9, 18, 5, P.w0); text(g, 'CHW-S', 16, 9, P.c1);
    rect(g, 46, 24, 18, 5, P.w0); text(g, 'CHW-R', 46, 24, P.b2);
    for (const x of [24, 56]) { rect(g, x, 5, 2, 13, P.k6); rect(g, x, 21, 2, 11, P.k6); }
    rect(g, 0, 56, 64, 8, P.k2); rect(g, 0, 56, 64, 1, P.k5);
  },
  wallTile(g) {                               // white wall tile with a teal band (water treatment)
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
      rect(g, x, y, 8, 8, y === 32 ? P.t3 : pick([P.k11, P.k12, P.k11])); rect(g, x, y, 8, 1, P.k9); rect(g, x, y, 1, 8, P.k9);
    }
    noise(g, 0, 0, 64, 64, [P.k10], 0.05);
    rect(g, 0, 58, 64, 6, P.k6); rect(g, 0, 58, 64, 1, P.k9);
  },
  doorYellow(g) {
    PAINT.door(g);
    rect(g, 0, 36, 64, 8, P.y3); rect(g, 0, 36, 64, 1, P.y4); rect(g, 0, 43, 64, 1, P.y1);
    rect(g, 26, 12, 12, 16, P.k1); rect(g, 28, 14, 8, 6, P.y4); rect(g, 30, 22, 4, 4, P.y1);
  },
  floorSealed(g) {                            // sealed concrete slab, a joint on two edges
    rect(g, 0, 0, 64, 64, P.k5); noise(g, 0, 0, 64, 64, [P.k4, P.t1, P.k5, P.k6], 0.6);
    for (let i = 0; i < 4; i++) { const x = rnd() * 52 | 0, y = rnd() * 52 | 0; noise(g, x, y, 12, 8, [P.b2, P.k3], 0.35); }
    rect(g, 0, 0, 64, 1, P.k3); rect(g, 0, 0, 1, 64, P.k3); rect(g, 0, 1, 64, 1, P.k6);
  },
  grate(g) {                                  // steel grating over a dark void
    rect(g, 0, 0, 64, 64, P.k1);
    for (let y = 0; y < 64; y += 4) { rect(g, 0, y, 64, 1, P.k6); rect(g, 0, y + 1, 64, 1, P.k4); }
    for (let x = 0; x < 64; x += 8) rect(g, x, 0, 1, 64, P.k7);
    bevel(g, 0, 0, 64, 64, P.k8, P.k2);
  },
  truss(g) {                                  // catwalk and stair sides: kick plate, truss, base plate (one repeat = 2 m x 2.8 m)
    rect(g, 0, 0, 64, 64, P.k1);
    for (const x0 of [0, 32]) {
      g.fillStyle = P.k5;
      for (let i = 0; i < 48; i++) { const t = i / 47; g.fillRect(x0 + 3 + (t * 26 | 0), 7 + i, 2, 1); g.fillRect(x0 + 29 - (t * 26 | 0), 7 + i, 2, 1); }
      rect(g, x0, 6, 3, 52, P.k6); rect(g, x0, 6, 1, 52, P.k9);
    }
    rect(g, 0, 0, 64, 6, P.k6); rect(g, 0, 0, 64, 1, P.k9); hazard(g, 0, 2, 64, 3, 8);
    rect(g, 0, 56, 64, 8, P.k5); bevel(g, 0, 56, 64, 8, P.k8, P.k2);
  },
  ceilTruss(g) {                              // the hall's roof deck: corrugated sheet and a steel beam (4 m repeat)
    for (let x = 0; x < 64; x += 4) { rect(g, x, 0, 2, 64, P.k3); rect(g, x + 2, 0, 2, 64, P.k2); }
    noise(g, 0, 0, 64, 64, [P.k1, P.k4], 0.12);
    rect(g, 0, 28, 64, 8, P.k5); rect(g, 0, 28, 64, 1, P.k8); rect(g, 0, 35, 64, 1, P.k1);
    for (let x = 2; x < 64; x += 16) rect(g, x, 30, 2, 4, P.y2);
  },
  chiller(g) {                                // chiller side: panels, a control screen, two gauges, skid (one repeat = 2 m x 2.6 m)
    rect(g, 0, 0, 64, 64, P.s3); noise(g, 0, 0, 64, 64, [P.s2, P.s4], 0.2);
    for (const x of [0, 32]) { bevel(g, x, 0, 32, 56, P.s4, P.s1); rivets(g, [[x + 3, 3], [x + 27, 3], [x + 3, 51], [x + 27, 51]], P.k10, P.s1); }
    rect(g, 6, 12, 20, 12, P.k1); bevel(g, 6, 12, 20, 12, P.k6, P.k0); rect(g, 8, 14, 16, 4, P.g2); text(g, '44', 9, 14, P.g5); rect(g, 8, 20, 3, 2, P.g4); rect(g, 13, 20, 3, 2, P.y4);
    text(g, 'CH', 9, 30, P.s1, 2);
    for (const cx of [42, 54]) {
      rect(g, cx - 4, 10, 9, 9, P.k2); rect(g, cx - 3, 11, 7, 7, P.w0); rect(g, cx, 12, 1, 3, P.r4); rect(g, cx + 1, 14, 2, 1, P.r4);
    }
    for (let y = 26; y < 52; y += 3) rect(g, 38, y, 22, 1, P.s1);
    rect(g, 0, 56, 64, 8, P.k2); hazard(g, 0, 58, 64, 3, 8); rect(g, 0, 56, 64, 1, P.k5);
  },
  chillerTop(g) {                             // seen from the catwalk: one fan per 2 m
    rect(g, 0, 0, 64, 64, P.s2); noise(g, 0, 0, 64, 64, [P.s1, P.s3], 0.25); bevel(g, 0, 0, 64, 64, P.s4, P.s1);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
      const dx = i - 32, dy = j - 32, d = Math.hypot(dx, dy);
      if (d < 22) { const a = Math.atan2(dy, dx); g.fillStyle = d < 5 ? P.k7 : (Math.sin(a * 5 + d * 0.12) > 0.3 ? P.k6 : P.k1); g.fillRect(i, j, 1, 1); }
      else if (d < 25) { g.fillStyle = P.k5; g.fillRect(i, j, 1, 1); }
    }
    for (let k = -20; k <= 20; k += 5) { rect(g, 32 + k, 10, 1, 44, P.k4); }
  },
  pipeRack(g) {                               // a run of pipes on supports, seen from the side (one repeat = 2 m x 1.1 m)
    rect(g, 0, 0, 64, 64, P.k1);
    const band = (y, h, c0, c1, c2) => { rect(g, 0, y, 64, h, c1); rect(g, 0, y, 64, 2, c2); rect(g, 0, y + h - 3, 64, 3, c0); };
    band(4, 16, P.c1, P.c2, P.c3); band(24, 14, P.b2, P.b4, P.b6); band(42, 10, P.k4, P.k7, P.k9);
    for (const x of [4, 36]) { rect(g, x, 0, 5, 64, P.k5); rect(g, x, 0, 1, 64, P.k8); }
    rect(g, 0, 56, 64, 8, P.k4);
  },
  pipeTop(g) {                                // the same pipes from above
    rect(g, 0, 0, 64, 64, P.k1);
    for (const [y, h, c0, c1, c2] of [[2, 14, P.c1, P.c2, P.c3], [20, 12, P.b2, P.b4, P.b6], [36, 10, P.k4, P.k7, P.k9], [50, 10, P.c1, P.c2, P.c3]]) {
      rect(g, 0, y, 64, h, c1); rect(g, 0, y + (h >> 1) - 1, 64, 2, c2); rect(g, 0, y, 64, 1, c0); rect(g, 0, y + h - 1, 64, 1, c0);
    }
    for (const x of [4, 36]) rect(g, x, 0, 5, 64, P.k5);
  },
  coolant(g) {                                // hot glycol: glows, ripples across the flow (it flows along u), scrolls
    rect(g, 0, 0, 64, 64, P.g3); noise(g, 0, 0, 64, 64, [P.g2, P.g3], 0.18);
    for (let i = 0; i < 34; i++) { const x = rnd() * 64 | 0, y = rnd() * 58 | 0, h = 3 + (rnd() * 5 | 0); rect(g, x, y, 1, h, P.g4); if (rnd() < 0.35) rect(g, x, y + 1, 1, h - 2, P.g5); }
    for (let i = 0; i < 6; i++) { const x = rnd() * 62 | 0, y = rnd() * 62 | 0; rect(g, x, y, 2, 1, P.g2); }
  },
  water(g) {                                  // the towers' cold-water basin
    rect(g, 0, 0, 64, 64, P.c1); noise(g, 0, 0, 64, 64, [P.s1, P.k2, P.c1, P.t1], 0.45);
    for (let i = 0; i < 22; i++) { const x = rnd() * 64 | 0, y = rnd() * 58 | 0; rect(g, x, y, 1, 2 + (rnd() * 5 | 0), rnd() < 0.3 ? P.b6 : P.c2); }
  },
  pump(g) {                                   // pump side: motor with fins, coupling guard, red volute (one repeat = 1 m x 1.2 m)
    rect(g, 0, 0, 64, 64, P.k2);
    rect(g, 2, 8, 30, 46, P.k6); for (let y = 10; y < 52; y += 3) rect(g, 2, y, 30, 1, P.k4); bevel(g, 2, 8, 30, 46, P.k8, P.k3);
    rect(g, 32, 20, 8, 24, P.y3); for (let y = 21; y < 44; y += 3) rect(g, 32, y, 8, 1, P.y1);
    rect(g, 40, 10, 22, 42, P.r3); rect(g, 40, 10, 22, 2, P.r5); rect(g, 40, 50, 22, 2, P.r1); rect(g, 47, 4, 8, 6, P.k7);
    rect(g, 46, 24, 10, 10, P.r2); rect(g, 48, 26, 6, 6, P.k8);
    rect(g, 0, 56, 64, 8, P.k3); rect(g, 0, 56, 64, 1, P.k6);
  },
  pumpTop(g) {
    rect(g, 0, 0, 64, 64, P.k3); noise(g, 0, 0, 64, 64, [P.k2, P.k4], 0.3);
    rect(g, 4, 8, 26, 48, P.k6); for (let x = 6; x < 30; x += 3) rect(g, x, 8, 1, 48, P.k4);
    for (let j = 0; j < 64; j++) for (let i = 34; i < 64; i++) { const d = Math.hypot(i - 48, j - 32); if (d < 13) { g.fillStyle = d < 4 ? P.k8 : d < 11 ? P.r3 : P.r1; g.fillRect(i, j, 1, 1); } }
  },
  floorYard(g) {                              // old asphalt and gravel
    rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5, P.k4, P.k3, P.b2], 0.75);
    for (let i = 0; i < 30; i++) rect(g, rnd() * 64 | 0, rnd() * 64 | 0, 1, 1, P.k7);
    let x = 8, y = 0; g.fillStyle = P.k2; for (let i = 0; i < 70; i++) { g.fillRect(x & 63, y & 63, 1, 1); y++; x += rnd() < 0.5 ? -1 : 1; }
  },
  skyNight(g) {                               // night sky: drawn at full brightness, no fog (8 m repeat)
    rect(g, 0, 0, 64, 64, P.s1); noise(g, 0, 0, 64, 64, [P.k1, P.k2, P.s1], 0.7);
    for (let i = 0; i < 26; i++) rect(g, rnd() * 64 | 0, rnd() * 64 | 0, 1, 1, pick([P.k8, P.k10, P.w0, P.k9, P.c3]));
    for (let i = 0; i < 3; i++) { const x = rnd() * 60 | 0, y = rnd() * 60 | 0; rect(g, x, y, 1, 1, P.w1); rect(g, x - 1, y, 3, 1, P.k9); rect(g, x, y - 1, 1, 3, P.k9); rect(g, x, y, 1, 1, P.w1); }
  },
  towerTop(g) { rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5], 0.4); bevel(g, 0, 0, 64, 64, P.k7, P.k2); },
  louver(g) {                                 // cooling-tower louvers: slanted slats in a frame
    rect(g, 0, 0, 64, 64, P.k2);
    for (let y = 0; y < 64; y += 6) { rect(g, 0, y, 64, 3, P.k7); rect(g, 0, y, 64, 1, P.k9); rect(g, 0, y + 3, 64, 1, P.k4); }
    for (const x of [0, 32]) { rect(g, x, 0, 3, 64, P.k6); rect(g, x, 0, 1, 64, P.k9); }
    noise(g, 0, 0, 64, 64, [P.t1, P.k5], 0.06);
  },
  tank(g) {                                   // treatment tank: fibreglass shell, ladder, label, sight gauge (one repeat = 2 m x 2.4 m)
    rect(g, 0, 0, 64, 64, P.k11); noise(g, 0, 0, 64, 64, [P.k12, P.k10], 0.12);
    for (const x of [0, 32]) { rect(g, x, 0, 1, 64, P.k8); }
    rect(g, 0, 18, 64, 9, P.y3); rect(g, 0, 18, 64, 1, P.y4); rect(g, 0, 26, 64, 1, P.y1); text(g, 'GLYCOL', 4, 20, P.k1); text(g, 'TANK', 38, 20, P.k1);
    rect(g, 44, 32, 3, 22, P.k6); rect(g, 45, 34, 1, 18, P.g3);
    for (const x of [22, 29]) rect(g, x, 0, 2, 64, P.k6);
    for (let y = 2; y < 64; y += 6) rect(g, 22, y, 9, 1, P.k7);
    rect(g, 0, 60, 64, 4, P.k6);
  },
  tankTop(g) {
    rect(g, 0, 0, 64, 64, P.k10); noise(g, 0, 0, 64, 64, [P.k9, P.k11], 0.3);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) { const d = Math.hypot(i - 32, j - 32); if (d < 12 && d > 9) { g.fillStyle = P.k6; g.fillRect(i, j, 1, 1); } else if (d <= 9) { g.fillStyle = P.k8; g.fillRect(i, j, 1, 1); } }
    rect(g, 28, 30, 8, 3, P.k5);
  },
  benchTop(g) { rect(g, 0, 0, 64, 64, P.b5); for (let y = 0; y < 64; y += 8) { rect(g, 0, y, 64, 1, P.b2); rect(g, 0, y + 1, 64, 1, P.b7); } noise(g, 0, 0, 64, 64, [P.b4, P.b6], 0.25); },
  bench(g) {                                  // locker-room bench, 0.45 m: plank and steel legs
    rect(g, 0, 0, 64, 64, P.k1);
    rect(g, 0, 0, 64, 18, P.b5); rect(g, 0, 0, 64, 2, P.b7); rect(g, 0, 17, 64, 1, P.b2); noise(g, 0, 2, 64, 15, [P.b4, P.b6], 0.25);
    for (const x of [4, 56]) { rect(g, x, 18, 4, 46, P.k6); rect(g, x, 18, 1, 46, P.k9); }
  },

  // ---- Level 4: Network Core
  wallCage(g) {                               // a carrier cage: chain-link over racks in the dark (one repeat = 2 m x 3.6 m)
    rect(g, 0, 0, 64, 64, P.k0);
    for (const x of [4, 36]) {                  // the carrier's racks behind the mesh
      rect(g, x, 14, 22, 46, P.k2); bevel(g, x, 14, 22, 46, P.k4, P.k0);
      for (let y = 17; y < 58; y += 4) { rect(g, x + 2, y, 18, 3, P.k1); for (let i = 0; i < 3; i++) if (rnd() < 0.7) rect(g, x + 3 + i * 2, y + 1, 1, 1, pick([P.g4, P.g4, P.c3, P.y4])); }
    }
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) if (((i + j) % 6 === 0 || (i - j + 64) % 6 === 0) && j > 2) { g.fillStyle = (i + j) % 12 === 0 ? P.k9 : P.k7; g.fillRect(i, j, 1, 1); }
    for (const x of [0, 31, 32, 63]) rect(g, x, 0, 1, 64, P.k8);
    rect(g, 0, 0, 64, 3, P.k6); rect(g, 0, 0, 64, 1, P.k9); rect(g, 0, 61, 64, 3, P.k5);
    rect(g, 22, 30, 20, 9, P.y3); rect(g, 22, 30, 20, 1, P.y4); text(g, 'CAGE', 24, 32, P.k1); rect(g, 40, 33, 1, 2, P.k1);
  },
  wallCore(g) {                               // the core: a column of fibre, light running up it, steel bands
    rect(g, 0, 0, 64, 64, P.c1);
    for (let x = 0; x < 64; x += 2) { const c = pick([P.c1, P.c2, P.c2, P.s2, P.c1]); rect(g, x, 0, 1, 64, c); rect(g, x + 1, 0, 1, 64, P.k1); }
    for (let i = 0; i < 26; i++) { const x = (rnd() * 32 | 0) * 2, y = rnd() * 56 | 0, h = 3 + (rnd() * 6 | 0); rect(g, x, y, 1, h, P.c3); rect(g, x, y + 1, 1, Math.max(1, h - 3), P.w1); }
    for (const y of [0, 32]) { rect(g, 0, y, 64, 5, P.k8); rect(g, 0, y, 64, 1, P.k11); rect(g, 0, y + 4, 64, 1, P.k4); for (let x = 3; x < 64; x += 10) rect(g, x, y + 2, 1, 1, P.k3); }
  },
  floorCore(g) {                              // polished dark tile with cyan traces
    for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 32) { rect(g, x, y, 32, 32, P.k2); noise(g, x, y, 32, 32, [P.k1, P.k3], 0.25); bevel(g, x, y, 32, 32, P.k4, P.k0); }
    g.fillStyle = P.c2;
    for (const [x0, y0, dx, dy, n] of [[4, 8, 1, 0, 18], [21, 8, 1, 1, 10], [31, 18, 1, 0, 26], [10, 40, 0, 1, 18], [10, 40, 1, 0, 30], [40, 40, 1, -1, 12], [50, 50, 0, 1, 10], [44, 4, 0, 1, 14]])
      for (let i = 0; i < n; i++) g.fillRect(x0 + dx * i, y0 + dy * i, 1, 1);
    for (const [x, y] of [[4, 8], [31, 18], [56, 18], [10, 57], [39, 40], [44, 4], [50, 59]]) { rect(g, x - 1, y - 1, 3, 3, P.c1); rect(g, x, y, 1, 1, P.c3); }
  },
  daisEdge(g) {                               // a step edge with a cyan light strip (0.4 m)
    rect(g, 0, 0, 64, 64, P.k2); noise(g, 0, 0, 64, 64, [P.k1, P.k3], 0.3);
    rect(g, 0, 0, 64, 8, P.k6); rect(g, 0, 0, 64, 2, P.k9); rect(g, 0, 22, 64, 8, P.c2); rect(g, 0, 24, 64, 4, P.c3); rect(g, 0, 60, 64, 4, P.k0);
  },
  wallPatch(g) {                              // patch panels on the wall, cords looping down (one repeat = 2 m x 3.6 m)
    rect(g, 0, 0, 64, 64, P.k3); noise(g, 0, 0, 64, 64, [P.k2, P.k4], 0.3);
    for (const x of [2, 34]) {
      rect(g, x, 4, 28, 40, P.k1); bevel(g, x, 4, 28, 40, P.k5, P.k0);
      for (let y = 6; y < 42; y += 4) { rect(g, x + 2, y, 24, 3, P.k5); for (let i = 0; i < 12; i++) rect(g, x + 2 + i * 2, y + 1, 1, 1, P.k0); }
      for (let i = 0; i < 7; i++) {             // patch cords in loops
        const c = pick([P.c3, P.y3, P.c2, P.g4, P.r4, P.w0]), cx = x + 3 + (rnd() * 22 | 0), y0 = 7 + (rnd() * 8 | 0) * 4, drop = 6 + (rnd() * 12 | 0);
        g.fillStyle = c; for (let t = 0; t <= drop; t++) g.fillRect(cx + Math.round(Math.sin(t / drop * Math.PI) * 3), y0 + t, 1, 1);
      }
    }
    rect(g, 0, 48, 64, 16, P.k4); bevel(g, 0, 48, 64, 16, P.k6, P.k2); text(g, 'PATCH', 22, 53, P.y3); rect(g, 0, 61, 64, 3, P.k1);
  },
  patchFront(g) {                             // a 2.2 m patch frame: panels, cords and a cable manager
    rect(g, 0, 0, 64, 64, P.k1);
    for (const x of [0, 32]) {
      rect(g, x + 1, 0, 30, 64, P.k3); bevel(g, x + 1, 0, 30, 64, P.k6, P.k0);
      for (let y = 4; y < 58; y += 5) { rect(g, x + 3, y, 26, 3, P.k5); for (let i = 0; i < 12; i++) rect(g, x + 4 + i * 2, y + 1, 1, 1, rnd() < 0.6 ? pick([P.c3, P.y3, P.c2, P.w0]) : P.k0); }
      rect(g, x + 13, 2, 6, 58, P.k2); for (let y = 4; y < 58; y += 3) rect(g, x + 13, y, 6, 1, P.k5);
    }
    rect(g, 0, 60, 64, 4, P.k0);
  },
  patchTop(g) {                               // the top of a patch frame: cable bundles in a tray
    rect(g, 0, 0, 64, 64, P.k2);
    for (const [y, h, c] of [[6, 8, P.c2], [16, 6, P.y2], [24, 10, P.k4], [36, 6, P.c3], [44, 8, P.y3], [54, 6, P.k5]]) { rect(g, 0, y, 64, h, c); rect(g, 0, y, 64, 1, P.k1); noise(g, 0, y + 1, 64, h - 1, [P.k1], 0.15); }
    for (const x of [0, 32]) rect(g, x, 0, 2, 64, P.k6);
  },
  firewall(g) {                               // an energised floor grid: it cycles on and off
    rect(g, 0, 0, 64, 64, P.r1); noise(g, 0, 0, 64, 64, [P.r2, P.k1], 0.3);
    for (let y = 0; y < 64; y += 8) { rect(g, 0, y, 64, 2, P.r4); rect(g, 0, y, 64, 1, P.r5); }
    for (let x = 0; x < 64; x += 8) { rect(g, x, 0, 2, 64, P.r3); rect(g, x, 0, 1, 64, P.r5); }
    for (let i = 0; i < 18; i++) { const x = (rnd() * 8 | 0) * 8, y = (rnd() * 8 | 0) * 8; rect(g, x, y, 2, 2, P.y4); }
    hazard(g, 0, 0, 64, 3); hazard(g, 0, 61, 64, 3);
  },
  routerPad(g) {                              // a router pad: step on it and you're routed somewhere else (one repeat = 1 m)
    rect(g, 0, 0, 64, 64, P.k1);
    for (let j = 0; j < 64; j++) for (let i = 0; i < 64; i++) {
      const d = Math.max(Math.abs(i - 31.5), Math.abs(j - 31.5));
      if (d > 27 && d < 31) { g.fillStyle = P.c2; g.fillRect(i, j, 1, 1); }
      else if (d > 19 && d < 22) { g.fillStyle = P.c3; g.fillRect(i, j, 1, 1); }
      else if (d < 9) { g.fillStyle = d < 5 ? P.w1 : P.c3; g.fillRect(i, j, 1, 1); }
    }
    for (const [x, y, dx, dy] of [[32, 12, 0, 1], [32, 52, 0, -1], [12, 32, 1, 0], [52, 32, -1, 0]]) for (let i = 0; i < 5; i++) for (let k = -i; k <= i; k++) rect(g, x + dx * i + dy * k, y + dy * i + dx * k, 1, 1, P.c3);
  },
  wallFiber(g) {                              // the cable vault: yellow fibre ducts and splice cases on black (one repeat = 2 m x 3.8 m)
    rect(g, 0, 0, 64, 64, P.k1); noise(g, 0, 0, 64, 64, [P.k0, P.k2], 0.4);
    for (const y of [10, 28]) { rect(g, 0, y, 64, 4, P.y2); rect(g, 0, y, 64, 1, P.y3); rect(g, 0, y + 3, 64, 1, P.y1); for (let x = 4; x < 64; x += 16) rect(g, x, y + 1, 5, 2, P.y1); }
    for (const x of [10, 44]) { rect(g, x, 14, 1, 14, P.y1); rect(g, x, 32, 1, 14, P.y1); }
    for (const x of [16, 48]) { rect(g, x, 38, 12, 10, P.k5); bevel(g, x, 38, 12, 10, P.k8, P.k2); rect(g, x + 2, 40, 3, 1, P.g4); }
    rect(g, 0, 56, 64, 8, P.k3); rect(g, 0, 56, 64, 1, P.k6);
  },
  tray(g) {                                   // a cable tray, 1 m: ladder sides, cables sagging through (one repeat = 2 m x 1 m)
    rect(g, 0, 0, 64, 64, P.k1);
    rect(g, 0, 8, 64, 6, P.k7); rect(g, 0, 8, 64, 1, P.k10); rect(g, 0, 50, 64, 6, P.k6);
    for (let x = 4; x < 64; x += 10) rect(g, x, 14, 2, 36, P.k5);
    for (const [y, c] of [[18, P.y3], [23, P.k4], [28, P.c2], [34, P.y2], [40, P.k5]]) { g.fillStyle = c; for (let x = 0; x < 64; x++) g.fillRect(x, y + Math.round(Math.sin(x / 64 * Math.PI * 2) * 2), 1, 3); }
    rect(g, 0, 56, 64, 8, P.k3);
  },
  trayTop(g) {
    rect(g, 0, 0, 64, 64, P.k1);
    for (let y = 2; y < 64; y += 10) rect(g, 0, y, 64, 2, P.k6);
    for (const [x, w, c] of [[6, 6, P.y3], [14, 8, P.k4], [24, 5, P.c2], [31, 7, P.y3], [40, 6, P.k5], [48, 8, P.y2]]) { rect(g, x, 0, w, 64, c); rect(g, x, 0, 1, 64, P.k1); }
    for (const x of [0, 62]) rect(g, x, 0, 2, 64, P.k8);
  },
  switchFront(g) {                            // a stack of 48-port switches, LEDs, blue patch cords (one repeat = 2 m x 2.4 m)
    rect(g, 0, 0, 64, 64, P.k1);
    for (const x of [0, 32]) {
      rect(g, x + 1, 0, 30, 64, P.k3); bevel(g, x + 1, 0, 30, 64, P.k6, P.k0);
      for (let y = 3; y < 56; y += 4) {
        rect(g, x + 3, y, 26, 3, P.k5); bevel(g, x + 3, y, 26, 3, P.k7, P.k2);
        for (let i = 0; i < 12; i++) rect(g, x + 4 + i * 2, y + 1, 1, 1, rnd() < 0.55 ? pick([P.g4, P.g4, P.g5, P.y4]) : P.k0);
      }
      for (let i = 0; i < 6; i++) { const cx = x + 4 + (rnd() * 24 | 0), y0 = 5 + (rnd() * 12 | 0) * 4; g.fillStyle = P.c2; for (let t = 0; t < 10; t++) g.fillRect(cx + (t > 5 ? 1 : 0), y0 + t, 1, 1); }
    }
    rect(g, 0, 58, 64, 6, P.k0); for (let x = 2; x < 64; x += 4) rect(g, x, 60, 2, 2, P.k3);
  },
  // ---- Level 5: Cold Storage. Textures with a ...Gore twin are painted on the same base (the seed is reset),
  // and GORE ON swaps them in. With gore off the red in the gutter and the puddles is coolant.
  wallShaft(g) {                              // the lift shaft going past: concrete, a guide rail, a floor sill every 2 m (it scrolls on the ride down)
    rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5, P.k4, P.k2], 0.55);
    for (const x of [8, 9, 54]) rect(g, x, 0, 1, 64, P.k1);
    rect(g, 27, 0, 10, 64, P.k6); rect(g, 27, 0, 1, 64, P.k9); rect(g, 36, 0, 1, 64, P.k2); rect(g, 31, 0, 2, 64, P.k10);
    for (const y of [6, 38]) { rect(g, 24, y, 16, 5, P.k5); bevel(g, 24, y, 16, 5, P.k8, P.k1); rivets(g, [[25, y + 2], [37, y + 2]]); }
    rect(g, 0, 54, 64, 8, P.k3); hazard(g, 0, 55, 64, 3); rect(g, 0, 58, 64, 4, P.k2); rect(g, 0, 54, 64, 1, P.k7);
    for (let i = 0; i < 5; i++) rect(g, rnd() * 60 | 0, 8 + (rnd() * 40 | 0), 3, 1, P.b2);
  },
  liftGate(g) {                               // a folding scissor gate over the dark (stretched to the door's height)
    rect(g, 0, 0, 64, 64, P.k0);
    for (let j = 4; j < 60; j++) for (let i = 0; i < 64; i++) { const a = (i + j) % 16, b = (i - j + 64) % 16; if (a === 0 || b === 0) { g.fillStyle = a === 0 && b === 0 ? P.k11 : P.k8; g.fillRect(i, j, 1, 1); } }
    for (let x = 0; x < 64; x += 8) rect(g, x, 4, 1, 56, P.k6);
    rect(g, 0, 0, 64, 4, P.k6); rect(g, 0, 0, 64, 1, P.k9); rect(g, 0, 60, 64, 4, P.k5); rect(g, 0, 60, 64, 1, P.k8);
    rect(g, 28, 30, 8, 5, P.y3); rect(g, 28, 30, 8, 1, P.y4);
  },
  wallTileK(g, gore) {                        // abattoir tile, a steel rail, red quarry tile below, chains on hooks (one repeat = 2 m x 4.2 m)
    rect(g, 0, 0, 64, 44, P.k11); noise(g, 0, 0, 64, 44, [P.k12, P.k10, P.w0, P.k11], 0.5);
    for (let y = 0; y < 44; y += 6) rect(g, 0, y, 64, 1, P.k8);
    for (let r = 0; r < 8; r++) for (let x = (r & 1) * 4; x < 64; x += 8) rect(g, x, r * 6, 1, 6, P.k8);
    for (let i = 0; i < 6; i++) { const x = rnd() * 64 | 0, y = 6 + (rnd() * 26 | 0), h = 3 + (rnd() * 7 | 0); rect(g, x, y, 1, h, pick([P.k9, P.k8, P.b7])); }
    rect(g, 0, 37, 64, 5, P.k7); bevel(g, 0, 37, 64, 5, P.k10, P.k3); rivets(g, [[6, 39], [26, 39], [46, 39]]);
    rect(g, 0, 42, 64, 22, P.r2); noise(g, 0, 42, 64, 22, [P.r1, P.r3, P.b3], 0.35);
    for (let y = 42; y < 64; y += 7) rect(g, 0, y, 64, 1, P.k2);
    for (let r = 0; r < 4; r++) for (let x = (r & 1) * 8; x < 64; x += 16) rect(g, x, 42 + r * 7, 1, 7, P.k2);
    rect(g, 0, 62, 64, 2, P.k1);
    for (const x of [12, 50]) {                // chains from the top, an S hook at the end
      const n = 12 + (x & 7);
      for (let y = 0; y < n; y++) rect(g, x + (y & 1), y, 1, 1, y & 1 ? P.k5 : P.k9);
      rect(g, x, n, 3, 1, P.k10); rect(g, x + 2, n + 1, 1, 3, P.k10); rect(g, x, n + 4, 2, 1, P.k10); rect(g, x, n + 3, 1, 1, P.k10);
    }
    if (gore) {
      for (let i = 0; i < 5; i++) splat(g, 4 + rnd() * 56 | 0, 14 + rnd() * 40 | 0, 2 + rnd() * 3 | 0, [P.r3, P.r2, P.r4]);
      for (let i = 0; i < 10; i++) { const x = rnd() * 64 | 0, y = 18 + (rnd() * 24 | 0); drip(g, x, y, 4 + (rnd() * 18 | 0), P.r2); }
      for (let i = 0; i < 3; i++) { const x = rnd() * 56 | 0; for (let k = 0; k < 4; k++) rect(g, x + k * 2, 44 + (k & 1), 1, 10 + k, P.r1); }
    } else for (let i = 0; i < 2; i++) { const x = rnd() * 64 | 0; rect(g, x, 31 + (rnd() * 4 | 0), 1, 5 + (rnd() * 4 | 0), P.k8); }
  },
  wallSign(g, gore) {                         // the receiving bay's COLD STORAGE sign, over the same tile
    PAINT.wallTileK(g, gore);
    rect(g, 12, 9, 40, 19, P.k1); bevel(g, 12, 9, 40, 19, P.y3, P.y1);
    text(g, 'COLD', 32 - (textW('COLD') >> 1), 12, P.k12); text(g, 'STORAGE', 32 - (textW('STORAGE') >> 1), 19, P.y4);
    rect(g, 14, 27, 36, 2, P.k3); hazard(g, 16, 29, 32, 2);
  },
  floorKill(g, gore) {                        // the kill floor: grey epoxy squares, a drain; red coolant puddles, or blood
    for (let y = 0; y < 64; y += 16) for (let x = 0; x < 64; x += 16) { rect(g, x, y, 16, 16, ((x + y) / 16) & 1 ? P.k5 : P.k4); noise(g, x, y, 16, 16, [P.k3, P.k6, P.k4], 0.35); rect(g, x, y, 16, 1, P.k2); rect(g, x, y, 1, 16, P.k2); }
    rect(g, 40, 40, 12, 12, P.k1); bevel(g, 40, 40, 12, 12, P.k7, P.k0); for (let i = 42; i < 51; i += 2) rect(g, 42, i, 8, 1, P.k5);
    if (gore) {
      for (let i = 0; i < 4; i++) splat(g, 6 + rnd() * 52 | 0, 6 + rnd() * 52 | 0, 3 + rnd() * 4 | 0, [P.r2, P.r1, P.r3]);
      for (let k = 0; k < 3; k++) { const y = 10 + k * 3; for (let x = 4; x < 40; x++) if (rnd() < 0.8) rect(g, x, y + ((x >> 3) & 1), 1, 1, k === 1 ? P.r1 : P.r2); }   // drag marks
      for (let i = 0; i < 6; i++) rect(g, 44 + (rnd() * 6 | 0), 38 + (rnd() * 4 | 0), 2, 3, P.r1);
    } else {
      for (const [x, y, w, h] of [[8, 28, 12, 6], [26, 50, 9, 5]]) { rect(g, x + 1, y, w - 2, h, P.r3); rect(g, x, y + 1, w, h - 2, P.r3); rect(g, x + 2, y + 1, w - 5, 1, P.r4); rect(g, x + 3, y + 1, 2, 1, P.r5); }
      noise(g, 0, 0, 64, 64, [P.k7], 0.02);
    }
  },
  gutter(g, gore) {                           // the channel across the kill floor; it flows along u. Red coolant, or blood
    if (gore) {
      rect(g, 0, 0, 64, 64, P.r1); noise(g, 0, 0, 64, 64, [P.r2, P.k1, P.r1], 0.35);
      for (let i = 0; i < 26; i++) { const x = rnd() * 64 | 0, y = rnd() * 58 | 0, h = 3 + (rnd() * 5 | 0); rect(g, x, y, 1, h, P.r2); if (rnd() < 0.3) rect(g, x, y + 1, 1, h - 2, P.r3); }
      for (let i = 0; i < 7; i++) rect(g, rnd() * 60 | 0, rnd() * 60 | 0, 3, 2, P.k0);
    } else {
      rect(g, 0, 0, 64, 64, P.r3); noise(g, 0, 0, 64, 64, [P.r2, P.r3], 0.2);
      for (let i = 0; i < 34; i++) { const x = rnd() * 64 | 0, y = rnd() * 58 | 0, h = 3 + (rnd() * 5 | 0); rect(g, x, y, 1, h, P.r4); if (rnd() < 0.35) rect(g, x, y + 1, 1, h - 2, P.r5); }
      for (let i = 0; i < 8; i++) rect(g, rnd() * 62 | 0, rnd() * 62 | 0, 1, 1, P.w0);
    }
  },
  gutterSide(g) {                             // the gutter's steel lip (0.25 m)
    rect(g, 0, 0, 64, 64, P.k3); noise(g, 0, 0, 64, 64, [P.k2, P.k4], 0.4);
    rect(g, 0, 0, 64, 14, P.k8); rect(g, 0, 0, 64, 3, P.k11); rect(g, 0, 13, 64, 1, P.k2);
    for (let i = 0; i < 6; i++) rect(g, rnd() * 62 | 0, 14, 1, 10 + (rnd() * 30 | 0), P.b3);
  },
  ceilRail(g) {                               // overhead meat rails: one steel rail across each 2 m, trolleys on it
    rect(g, 0, 0, 64, 64, P.k1); noise(g, 0, 0, 64, 64, [P.k0, P.k2], 0.4);
    rect(g, 0, 27, 64, 10, P.k6); rect(g, 0, 27, 64, 1, P.k10); rect(g, 0, 31, 64, 2, P.k9); rect(g, 0, 36, 64, 1, P.k2);
    for (const x of [6, 38]) { rect(g, x, 25, 8, 14, P.k4); bevel(g, x, 25, 8, 14, P.k8, P.k1); rect(g, x + 3, 29, 2, 6, P.k10); }
    for (const x of [0, 32]) { rect(g, x, 0, 3, 27, P.k3); rect(g, x, 37, 3, 27, P.k3); }
  },
  tableTop(g, gore) {                         // stainless butcher's table, brushed, a drain hole
    rect(g, 0, 0, 64, 64, P.k9); for (let y = 0; y < 64; y++) if (rnd() < 0.5) rect(g, 0, y, 64, 1, pick([P.k10, P.k8, P.k9]));
    bevel(g, 0, 0, 64, 64, P.k12, P.k6); rect(g, 30, 30, 4, 4, P.k2); rect(g, 31, 31, 2, 2, P.k0);
    if (gore) { for (let i = 0; i < 3; i++) splat(g, 8 + rnd() * 48 | 0, 8 + rnd() * 48 | 0, 2 + rnd() * 4 | 0, [P.r2, P.r3, P.r1]); }
    else { rect(g, 10, 12, 9, 3, P.r4); rect(g, 11, 13, 3, 1, P.r5); }
  },
  tableSide(g) {                              // the table's side: a stainless apron, legs, a shelf in the dark (0.9 m)
    rect(g, 0, 0, 64, 64, P.k0);
    rect(g, 0, 0, 64, 12, P.k9); rect(g, 0, 0, 64, 2, P.k12); rect(g, 0, 11, 64, 1, P.k5);
    for (const x of [3, 58]) { rect(g, x, 12, 4, 52, P.k7); rect(g, x, 12, 1, 52, P.k10); }
    rect(g, 0, 44, 64, 4, P.k6); rect(g, 0, 44, 64, 1, P.k9);
  },
  wallFrost(g) {                              // cold-room insulated panels, frost on the seams, icicles (one repeat = 2 m x 3.4 m)
    rect(g, 0, 0, 64, 64, P.k10); noise(g, 0, 0, 64, 64, [P.k9, P.k11, P.s4], 0.18);
    for (const x of [0, 32]) { rect(g, x, 0, 2, 64, P.k7); rect(g, x + 2, 0, 1, 64, P.k12); }
    for (let i = 0; i < 90; i++) { const x = rnd() * 64 | 0, y = rnd() < 0.5 ? rnd() * 8 | 0 : 52 + (rnd() * 10 | 0); rect(g, x, y, 1, 1, pick([P.w1, P.k12, P.k12])); }
    for (let i = 0; i < 8; i++) { const x = 2 + (rnd() * 60 | 0), h = 2 + (rnd() * 6 | 0); rect(g, x, 0, 1, h, P.w1); rect(g, x, h, 1, 1, P.c3); }
    rect(g, 44, 22, 10, 14, P.k12); bevel(g, 44, 22, 10, 14, P.w1, P.k7); rect(g, 48, 24, 2, 9, P.k6); rect(g, 48, 30, 2, 3, P.r4); text(g, '-18', 43, 37, P.c2);
    rect(g, 0, 60, 64, 4, P.k6); rect(g, 0, 60, 64, 1, P.k9);
  },
  floorFrost(g, gore) {                       // a checker plate floor gone white with frost
    rect(g, 0, 0, 64, 64, P.k6); for (let y = 0; y < 64; y += 4) for (let x = (y & 4) ? 2 : 0; x < 64; x += 4) rect(g, x, y, 2, 1, P.k8);
    noise(g, 0, 0, 64, 64, [P.k11, P.k12, P.s4], 0.12); bevel(g, 0, 0, 64, 64, P.k9, P.k4);
    if (gore) for (let i = 0; i < 9; i++) { const x = rnd() * 60 | 0, y = rnd() * 60 | 0; rect(g, x, y, 2, 2, P.r2); if (rnd() < 0.5) rect(g, x + 2, y + 1, 1, 1, P.r3); }
  },
  ceilFrost(g) { rect(g, 0, 0, 64, 64, P.k8); noise(g, 0, 0, 64, 64, [P.k7, P.k9, P.s4], 0.2); for (const v of [0, 32]) { rect(g, 0, v, 64, 2, P.k5); rect(g, v, 0, 2, 64, P.k5); } noise(g, 0, 0, 64, 64, [P.k12], 0.06); },
  floorCrypt(g, gore) {                       // big stone flags with a steel grate strip; old stains
    for (let y = 0; y < 64; y += 32) for (let x = 0; x < 64; x += 32) { rect(g, x, y, 32, 32, pick([P.k3, P.k4, P.k3])); noise(g, x, y, 32, 32, [P.k2, P.k4, P.k5, P.k3], 0.5); rect(g, x, y, 32, 1, P.k1); rect(g, x, y, 1, 32, P.k1); }
    for (let i = 0; i < 6; i++) { const x = rnd() * 60 | 0, y = rnd() * 60 | 0; rect(g, x, y, 4, 1, P.k1); rect(g, x + 1, y + 1, 3, 1, P.k2); }
    rect(g, 0, 29, 64, 6, P.k1); for (let x = 1; x < 64; x += 3) rect(g, x, 30, 2, 4, P.k5); rect(g, 0, 29, 64, 1, P.k7);
    if (gore) for (let i = 0; i < 3; i++) splat(g, 4 + rnd() * 56 | 0, 4 + rnd() * 56 | 0, 3 + rnd() * 3 | 0, [P.r1, P.r2]);
  },
  ceilCrypt(g) {                              // the arena's vault: black, a steel rib each way (4 m repeat)
    rect(g, 0, 0, 64, 64, P.k0); noise(g, 0, 0, 64, 64, [P.k1, P.k2], 0.35);
    rect(g, 0, 30, 64, 4, P.k4); rect(g, 30, 0, 4, 64, P.k4); rect(g, 0, 30, 64, 1, P.k6); rect(g, 30, 0, 1, 64, P.k6); rect(g, 28, 28, 8, 8, P.k5); rivets(g, [[29, 29], [33, 29], [29, 33], [33, 33]]);
  },
  wallCrypt(g) {                              // stone blocks, a steel rib, a dead monitor with one red line on it, cables like vines (one repeat = 2 m x 2.5 m)
    for (let r = 0; r < 6; r++) {
      const y = r * 11, off = (r & 1) * 10;
      for (let x = -off; x < 64; x += 20) { const c = pick([P.k4, P.k3, P.k5, P.k4]); rect(g, x + 1, y + 1, 19, 10, c); noise(g, x + 1, y + 1, 19, 10, [P.k3, P.k5, P.k2], 0.35); rect(g, x + 1, y + 1, 19, 1, P.k6); }
      rect(g, 0, y, 64, 1, P.k1);
      for (let x = -off; x < 64; x += 20) rect(g, x, y, 1, 11, P.k1);
    }
    rect(g, 28, 0, 7, 64, P.k6); rect(g, 28, 0, 1, 64, P.k9); rect(g, 34, 0, 1, 64, P.k2);
    for (let y = 4; y < 64; y += 10) rivets(g, [[30, y], [32, y + 4]]);
    rect(g, 6, 22, 16, 13, P.k7); bevel(g, 6, 22, 16, 13, P.k9, P.k3); rect(g, 8, 24, 12, 9, P.k0);
    rect(g, 9, 28, 10, 1, P.r3); rect(g, 12, 28, 4, 1, P.r5); rect(g, 13, 27, 2, 3, P.r4);
    for (const x of [44, 52, 57]) { let cx = x; for (let y = 0; y < 26 + (x & 7) * 2; y++) { rect(g, cx, y, 2, 1, P.k1); if (rnd() < 0.25) cx += rnd() < 0.5 ? -1 : 1; } }
  },
  pillarCrypt(g) {                            // a heavy pillar: stone, steel corner plates, a riveted band
    rect(g, 0, 0, 64, 64, P.k4); noise(g, 0, 0, 64, 64, [P.k3, P.k5, P.k4, P.k2], 0.55);
    for (let y = 0; y < 64; y += 16) rect(g, 6, y, 52, 1, P.k2);
    for (const x of [0, 54]) { rect(g, x, 0, 10, 64, P.k6); rect(g, x, 0, 1, 64, P.k9); rect(g, x + 9, 0, 1, 64, P.k2); for (let y = 3; y < 64; y += 8) rivets(g, [[x + 4, y]]); }
    rect(g, 0, 40, 64, 8, P.k7); bevel(g, 0, 40, 64, 8, P.k10, P.k2); for (let x = 4; x < 64; x += 8) rivets(g, [[x, 43]]);
  },
  stepCrypt(g) {                              // a stone step edge (0.35 m)
    rect(g, 0, 0, 64, 64, P.k3); noise(g, 0, 0, 64, 64, [P.k2, P.k4], 0.5); rect(g, 0, 0, 64, 10, P.k6); rect(g, 0, 0, 64, 2, P.k9); rect(g, 0, 10, 64, 4, P.r2); rect(g, 0, 11, 64, 1, P.r3);
  },
  floorDais(g, gore) {                        // the Code Breaker's dais: one huge butcher's block, end grain
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) { rect(g, x, y, 8, 8, pick([P.b4, P.b3, P.b5, P.b4])); rect(g, x, y, 8, 1, P.b2); rect(g, x, y, 1, 8, P.b2); rect(g, x + 3, y + 3, 2, 2, P.b2); }
    noise(g, 0, 0, 64, 64, [P.b2, P.k3], 0.12);
    for (let i = 0; i < 7; i++) { const x = rnd() * 56 | 0, y = rnd() * 60 | 0; rect(g, x, y, 6 + (rnd() * 6 | 0), 1, P.k2); }      // cleaver marks
    if (gore) for (let i = 0; i < 4; i++) splat(g, 4 + rnd() * 56 | 0, 4 + rnd() * 56 | 0, 2 + rnd() * 4 | 0, [P.r1, P.r2, P.r3]);
  },
  daisSide(g, gore) {                         // the dais edge: block, a steel band, a red strip of light (0.4 m)
    rect(g, 0, 0, 64, 64, P.b3); for (let x = 0; x < 64; x += 8) rect(g, x, 0, 1, 64, P.b2); noise(g, 0, 0, 64, 64, [P.b2, P.b4], 0.3);
    rect(g, 0, 0, 64, 6, P.k7); rect(g, 0, 0, 64, 1, P.k10); rect(g, 0, 50, 64, 6, P.r3); rect(g, 0, 52, 64, 2, P.r5); rect(g, 0, 60, 64, 4, P.k0);
    if (gore) for (let i = 0; i < 7; i++) drip(g, rnd() * 64 | 0, 6, 8 + (rnd() * 30 | 0), P.r2);
  },
  gateCrypt(g) {                              // the arena gate: iron bars, two cross bars, points at the bottom (stretched to its height)
    rect(g, 0, 0, 64, 64, P.k0);
    for (let x = 2; x < 64; x += 8) { rect(g, x, 0, 4, 58, P.k6); rect(g, x, 0, 1, 58, P.k9); rect(g, x + 3, 0, 1, 58, P.k2); for (let k = 0; k < 4; k++) rect(g, x + k, 58 + (k === 0 || k === 3 ? 0 : 3), 1, k === 0 || k === 3 ? 3 : 3, P.k7); }
    for (const y of [10, 36]) { rect(g, 0, y, 64, 5, P.k5); bevel(g, 0, y, 64, 5, P.k8, P.k1); for (let x = 4; x < 64; x += 8) rivets(g, [[x, y + 2]]); }
  }

};

// textures with a gore twin (main.js swaps them in when GORE is on)
export const GORE = ['wallTileK', 'wallSign', 'floorKill', 'gutter', 'tableTop', 'floorFrost', 'floorCrypt', 'floorDais', 'daisSide'];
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
  for (const k of GORE) make(k + 'Gore', g => { seed = 7 + k.length * 131; PAINT[k](g, true); });
  return out;
}
// metres per texture repeat [u, v]; v measured from the bottom of the face for these
export const TEX_SCALE = { crate: [1, 1], crateTop: [1, 1], dockEdge: [2, 1.2], stepEdge: [2, 0.3], door: [2, 0], doorRed: [2, 0], truck: [4, 3.2], truckTop: [4, 4], floorDock: [4, 4],
  rackFront: [2, 1.6], serverBox: [1, 0.4], boxTop: [1, 1], battery: [1, 1.8], cabTop: [1, 1], desk: [2, 0.9], deskTop: [2, 2], doorBlue: [2, 0], wallScreen: [2, 3.4], ceilGrid: [4, 4],
  wallLocker: [2, 3.2], doorYellow: [2, 0], truss: [2, 2.8], ceilTruss: [4, 4], chiller: [2, 2.6], pipeRack: [2, 1.1], pump: [1, 1.2], pumpTop: [2, 2],
  skyNight: [8, 8], tank: [2, 2.4], bench: [2, 0.45], floorYard: [3, 3],
  wallCage: [2, 3.6], daisEdge: [2, 0.4], wallPatch: [2, 3.6], patchFront: [2, 2.2], routerPad: [1, 1], wallFiber: [2, 3.8], tray: [2, 1], switchFront: [2, 2.4], wallCore: [2, 4],
  liftGate: [2, 0], gateCrypt: [2, 0], wallTileK: [2, 4.2], wallSign: [2, 4.2], gutterSide: [2, 0.25], tableSide: [2, 0.9], wallFrost: [2, 3.4], ceilCrypt: [4, 4],
  wallCrypt: [2, 2.5], pillarCrypt: [2, 2.5], stepCrypt: [2, 0.35], daisSide: [2, 0.4] };
export const BOTTOM_ANCHORED = new Set(['crate', 'dockEdge', 'stepEdge', 'truck', 'door', 'doorRed', 'wallExit', 'wallOffice', 'wallSteel', 'wallRack',
  'wallPanel', 'rackFront', 'serverBox', 'battery', 'desk', 'doorBlue', 'wallScreen', 'wallTape',
  'wallPlant', 'wallFacade', 'wallLocker', 'wallPipes', 'wallTile', 'doorYellow', 'truss', 'chiller', 'pipeRack', 'pump', 'tank', 'bench',
  'wallCage', 'daisEdge', 'wallPatch', 'patchFront', 'wallFiber', 'tray', 'switchFront',
  'liftGate', 'gateCrypt', 'wallTileK', 'wallSign', 'gutterSide', 'tableSide', 'wallFrost', 'stepCrypt', 'daisSide']);
