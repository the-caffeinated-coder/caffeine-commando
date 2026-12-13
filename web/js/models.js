// Code-built 3D models. They are never drawn in the level directly: sprites.js photographs them
// from eight angles into pixel sprites. Each rig has a pose function per animation frame.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Baker, xf } from './bake.js';

const mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); if (p) p.add(o); return o; };
function seg(r0, r1, len, sides = 10) { const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1); g.rotateZ(-Math.PI / 2); g.translate(len / 2, 0, 0); return g; }
const X = new THREE.Vector3(1, 0, 0), V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), NV = new THREE.Vector3();

// ------------------------------------------------------------------ Glitch: chrome beetle, ~0.55 m long
export function glitchRig(M) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const b = new Baker();
  b.add(new THREE.SphereGeometry(0.2, 24, 14), 'c', xf(0, 0, 0, 0, 0.82, 0.48, 1.25));
  b.add(new THREE.SphereGeometry(0.1, 20, 12), 'c', xf(0, 0, 0.3, 0, 1.15, 0.78, 1));
  const mand = new THREE.ConeGeometry(0.018, 0.1, 8); mand.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    b.add(new THREE.SphereGeometry(0.032, 10, 8), 'e', xf(s * 0.055, 0.035, 0.385));
    b.add(mand, 'c', xf(s * 0.045, -0.03, 0.43, -s * 0.35));
    b.add(seg(0.007, 0.003, 0.17, 6), 'c', new THREE.Matrix4().makeTranslation(s * 0.035, 0.06, 0.34).multiply(new THREE.Matrix4().makeRotationY(s > 0 ? -1.2 : Math.PI + 1.2)).multiply(new THREE.Matrix4().makeRotationZ(0.6)));
  }
  b.add(new THREE.BoxGeometry(0.018, 0.016, 0.5), 's', xf(0, 0.13, -0.03));
  const G = b.geometries();
  mesh(G.get('c'), M.chrome, body); mesh(G.get('e'), M.eRed, body); const seam = mesh(G.get('s'), M.eCyan, body);
  const shells = [-1, 1].map(s => {
    const m = mesh(new THREE.SphereGeometry(0.22, 24, 12, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, 0, Math.PI / 2), M.shell, body);
    m.userData.base = { x: s * 0.014, y: 0.01, z: -0.02, rz: -s * 0.07 }; m.scale.set(1, 0.6, 1.36); m.userData.s = s; return m;
  });
  const up = seg(0.02, 0.014, 0.17), lo = seg(0.014, 0.004, 0.21), joint = new THREE.SphereGeometry(0.02, 8, 6);
  const legs = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const hip = new THREE.Group(); hip.position.set(s * 0.12, -0.02, 0.13 - k * 0.13); body.add(hip);
    const lift = new THREE.Group(); hip.add(lift); mesh(up, M.chrome, lift); mesh(joint, M.gunmetal, lift).position.x = 0.17;
    const knee = new THREE.Group(); knee.position.x = 0.17; lift.add(knee); mesh(lo, M.gunmetal, knee);
    legs.push({ hip, lift, knee, s, k, baseYaw: (s > 0 ? 0 : Math.PI) + s * (k - 1) * 0.55 });
  }
  return { root, body, shells, legs, seam };
}
export function poseGlitch(r, anim, f) {
  r.body.position.set(0, 0.17, 0); r.body.rotation.set(0, 0, 0);
  for (const sh of r.shells) { const b = sh.userData.base; sh.position.set(b.x, b.y, b.z); sh.rotation.set(0, 0, b.rz); }
  r.seam.visible = true;
  let amp = 1, ph = f * Math.PI / 2;
  if (anim === 'attack') { amp = 0.3; r.body.rotation.x = f ? 0.4 : 0.15; r.body.position.z = f ? 0.06 : 0.02; }
  for (const L of r.legs) {
    const p = ph + ((L.k + (L.s > 0 ? 0 : 1)) & 1) * Math.PI, lf = Math.max(0, Math.cos(p)) * 0.3 * amp;
    L.hip.rotation.y = L.baseYaw + Math.sin(p) * 0.42 * amp * L.s;
    L.lift.rotation.z = 0.5 + lf; L.knee.rotation.z = -1.9 + lf * 0.5;
  }
  if (anim === 'walk') { r.body.position.y += Math.abs(Math.sin(ph)) * 0.015; r.body.rotation.z = Math.sin(ph) * 0.05; }
  if (anim === 'die') {
    const k = (f + 1) / 4;
    r.body.position.y = 0.17 - 0.12 * k; r.body.rotation.z = 0.5 * k; r.body.rotation.x = -0.2 * k;
    for (const sh of r.shells) { const s = sh.userData.s; sh.position.x += s * 0.16 * k; sh.position.y += 0.05 * Math.sin(Math.PI * k); sh.rotation.z += -s * 1.1 * k; }
    r.seam.visible = f < 2;
    for (const L of r.legs) { L.lift.rotation.z = 0.5 - 0.9 * k; L.knee.rotation.z = -1.9 + 1.5 * k; }
  }
}

// ------------------------------------------------------------------ Web Crawler: spider mech
export const CRAWLER = { L1: 0.64, L2: 0.8 };
const LEG_ANGLES = [0.5, 1.15, 1.85, 2.5];
export function crawlerRig(M) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const prof = [[0, -0.15], [0.2, -0.14], [0.32, -0.07], [0.36, 0.0], [0.33, 0.07], [0.22, 0.14], [0.08, 0.175], [0, 0.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const b = new Baker();
  b.add(new THREE.LatheGeometry(prof, 32), 'g', xf(0, 0, 0, 0, 1, 1, 1.12));
  b.add(new THREE.SphereGeometry(0.4, 28, 16), 'g', xf(0, 0.1, -0.56, 0, 0.82, 0.6, 1.12));
  const plate = new THREE.SphereGeometry(0.3, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2.4);
  b.add(plate, 'p', xf(0, 0.09, 0, 0, 1.0, 0.42, 1.22)); b.add(plate, 'p', xf(0, 0.15, -0.56, 0, 1.12, 0.62, 1.5));
  const ring = new THREE.TorusGeometry(1, 0.035, 8, 40);
  for (const dz of [-0.12, 0.08, 0.26]) { const k = Math.sqrt(Math.max(0, 1 - (dz / 0.45) ** 2)); b.add(ring, 'r', xf(0, 0.1, -0.56 - dz, 0, 0.33 * k + 0.006, 0.245 * k + 0.006, 1)); }
  const fang = new THREE.ConeGeometry(0.028, 0.18, 10); fang.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) { b.add(new THREE.SphereGeometry(0.022, 10, 8), 'r', xf(s * 0.15, 0.09, 0.3)); b.add(fang, 'c', xf(s * 0.08, -0.1, 0.36, -s * 0.25, 1, 1, 1, 0.5)); }
  const hips = [];
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const a = LEG_ANGLES[k] * s, hp = new THREE.Vector3(Math.sin(a) * 0.3, -0.02, Math.cos(a) * 0.33 - (k > 1 ? 0.08 : 0));
    hips.push({ hp, a, s, k }); b.add(new THREE.SphereGeometry(0.06, 12, 8), 'c', xf(hp.x, hp.y, hp.z));
  }
  b.add(new THREE.TorusGeometry(0.09, 0.024, 10, 28), 'c', xf(0, 0.03, 0.37));
  const G = b.geometries();
  mesh(G.get('g'), M.graphite, body); mesh(G.get('p'), M.plate, body); mesh(G.get('r'), M.eRed, body); mesh(G.get('c'), M.chrome, body);
  const eye = mesh(new THREE.SphereGeometry(0.072, 16, 12), M.eRed, body); eye.position.set(0, 0.03, 0.36);
  const up = seg(0.055, 0.038, CRAWLER.L1, 10), lo = seg(0.038, 0.007, CRAWLER.L2, 10), kn = new THREE.SphereGeometry(0.05, 10, 8);
  const stripe = new THREE.BoxGeometry(CRAWLER.L1 * 0.8, 0.016, 0.016).translate(CRAWLER.L1 * 0.45, 0.048, 0);
  const legs = hips.map(({ hp, a, s, k }) => {
    const u = mesh(up, M.graphite, root), st = mesh(stripe, M.eRed, u), l = mesh(lo, M.chrome, root), knee = mesh(kn, M.chrome, root);
    return { hp, a, s, k, u, l, knee, home: new THREE.Vector3(Math.sin(a) * 1.08, 0, Math.cos(a) * 1.0 - (k > 1 ? 0.15 : 0)) };
  });
  return { root, body, legs, eye };
}
function legIK(r, L, foot) {
  const A = CRAWLER.L1, B = CRAWLER.L2;
  r.body.updateMatrixWorld(true);
  const hip = V1.copy(L.hp).applyMatrix4(r.body.matrix);
  const dir = V2.subVectors(foot, hip); const raw = dir.length(); dir.divideScalar(raw || 1);
  const d = Math.min(A + B - 0.002, Math.max(Math.abs(A - B) + 0.02, raw));
  const x = (A * A - B * B + d * d) / (2 * d), h = Math.sqrt(Math.max(0, A * A - x * x));
  NV.set(hip.x - r.body.position.x, 0, hip.z - r.body.position.z).normalize().multiplyScalar(0.45); NV.y = 1;
  NV.addScaledVector(dir, -NV.dot(dir)).normalize();
  const knee = V3.copy(hip).addScaledVector(dir, x).addScaledVector(NV, h);
  L.u.position.copy(hip); L.u.quaternion.setFromUnitVectors(X, new THREE.Vector3().subVectors(knee, hip).normalize());
  L.knee.position.copy(knee);
  const ld = new THREE.Vector3().subVectors(foot, knee), ll = ld.length();
  L.l.position.copy(knee); L.l.quaternion.setFromUnitVectors(X, ld.divideScalar(ll || 1)); L.l.scale.set(ll / B, 1, 1);
}
export function poseCrawler(r, anim, f) {
  let h = 0.62, pitch = 0, roll = 0; r.eye.scale.setScalar(1);
  const feet = r.legs.map(L => L.home.clone());
  if (anim === 'walk') {
    const ph = f / 4 * Math.PI * 2;
    r.legs.forEach((L, i) => { const p = ph + ((L.k + (L.s > 0 ? 0 : 1)) & 1) * Math.PI; feet[i].z += Math.sin(p) * 0.2; feet[i].y = Math.max(0, Math.cos(p)) * 0.2; });
    h += Math.abs(Math.sin(ph * 2)) * 0.02;
  } else if (anim === 'aim') { h = 0.44; pitch = 0.14; r.eye.scale.setScalar(1.35); }
  else if (anim === 'leap') { h = 0.9; r.legs.forEach((L, i) => { feet[i].multiplyScalar(0.55); feet[i].y = h - 0.45; }); pitch = -0.1; }
  else if (anim === 'strike') { pitch = -0.28; r.legs.forEach((L, i) => { if (L.k === 0) feet[i].set(L.home.x * 0.5, 0.85, L.home.z + 0.45); }); }
  else if (anim === 'die') {
    const k = (f + 1) / 4; h = 0.62 - 0.48 * k; roll = 0.25 * k; pitch = 0.1 * k;
    r.legs.forEach((L, i) => { feet[i].multiplyScalar(1 + 0.22 * k); feet[i].y = 0; });
    r.eye.scale.setScalar(Math.max(0.01, 1 - k));
  }
  r.body.position.set(0, h, 0); r.body.rotation.set(pitch, 0, roll, 'YXZ'); r.body.updateMatrix();
  r.legs.forEach((L, i) => legIK(r, L, feet[i]));
}

// ------------------------------------------------------------------ Pop-up: an error dialog on a telescoping mast
// It hides under a floor hatch, rises, flashes its title bar red and fires an error bolt.
export function popupRig(M) {
  const root = new THREE.Group();
  const b = new Baker();
  b.add(new THREE.CylinderGeometry(0.3, 0.32, 0.05, 20), 'g', xf(0, 0.025, 0));
  b.add(new THREE.CylinderGeometry(0.06, 0.07, 0.42, 12), 'g', xf(0, 0.25, 0));
  b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12), 'c', xf(0, 0.62, 0));
  b.add(new THREE.CylinderGeometry(0.034, 0.034, 0.3, 12), 'c', xf(0, 0.9, 0));
  for (const y of [0.46, 0.8]) b.add(new THREE.TorusGeometry(0.052, 0.012, 6, 16), 'o', xf(0, y, 0, 0, 1, 1, 1, Math.PI / 2));
  const G = b.geometries();
  mesh(G.get('g'), M.gunmetal, root); mesh(G.get('c'), M.chrome, root); mesh(G.get('o'), M.copper, root);
  const head = new THREE.Group(); head.position.set(0, 1.0, 0); head.scale.setScalar(1.15); root.add(head);
  const panel = new THREE.Group(); head.add(panel);
  const hb = new Baker();
  hb.add(new RoundedBoxGeometry(0.88, 0.62, 0.08, 2, 0.02), 'd', xf(0, 0.33, 0));
  for (let i = 0; i < 3; i++) hb.add(new THREE.BoxGeometry(i === 2 ? 0.22 : 0.34, 0.022, 0.012), 'k', xf(0.11 - (i === 2 ? 0.06 : 0), 0.4 - i * 0.065, 0.045));
  hb.add(new RoundedBoxGeometry(0.22, 0.085, 0.03, 2, 0.01), 'p', xf(0.2, 0.12, 0.045));
  hb.add(new THREE.BoxGeometry(0.8, 0.5, 0.012), 'k', xf(0, 0.31, -0.045));
  for (let i = 0; i < 5; i++) hb.add(new THREE.BoxGeometry(0.6, 0.02, 0.01), 'd', xf(0, 0.18 + i * 0.07, -0.053));
  const HG = hb.geometries();
  mesh(HG.get('d'), M.dialog, panel); mesh(HG.get('k'), M.graphite, panel); mesh(HG.get('p'), M.plastic, panel);
  const title = mesh(new THREE.BoxGeometry(0.84, 0.095, 0.02), M.eTitle, panel); title.position.set(0, 0.585, 0.04);
  const close = mesh(new THREE.BoxGeometry(0.08, 0.065, 0.026), M.eRed, panel); close.position.set(0.37, 0.585, 0.05);
  const icon = new THREE.Group(); icon.position.set(-0.25, 0.33, 0.045); panel.add(icon);
  mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 3), M.eAmber, icon).rotation.set(Math.PI / 2, Math.PI, 0);   // warning triangle, point up
  mesh(new THREE.BoxGeometry(0.022, 0.08, 0.02), M.graphite, icon).position.set(0, 0.012, 0.012);
  mesh(new THREE.BoxGeometry(0.022, 0.022, 0.02), M.graphite, icon).position.set(0, -0.055, 0.012);
  const flash = flashStar(M); flash.position.set(-0.25, 0.33, 0.12); flash.scale.setScalar(2.2); panel.add(flash);
  return { root, head, panel, title, icon, flash, M };
}
export function posePopup(r, anim, f) {
  r.head.position.set(0, 1.0, 0); r.head.rotation.set(0, 0, 0); r.panel.position.set(0, 0, 0);
  r.title.material = r.M.eTitle; r.icon.scale.setScalar(1); r.flash.visible = false; r.title.visible = true;
  if (anim === 'aim') { r.title.material = r.M.eRed; r.head.rotation.x = -0.1; r.icon.scale.setScalar(1.2); }
  else if (anim === 'fire') { r.title.material = r.M.eRed; r.flash.visible = true; r.flash.rotation.z = 0.4; r.panel.position.z = -0.04; r.head.rotation.x = -0.16; }
  else if (anim === 'die') {
    const k = (f + 1) / 4;
    r.head.position.y = 1.0 - 0.55 * k * k; r.head.rotation.set(0.7 * k, 0, 0.5 * k);
    r.title.material = f < 1 ? r.M.eRed : r.M.graphite; r.title.visible = f < 3;
    r.icon.scale.setScalar(Math.max(0.01, 1 - k * 0.8));
  }
}

// ------------------------------------------------------------------ Memory Leak: a heap of ooze with RAM sticks in it
// The game scales the sprite as it grows; this is its size at the middle of that range (~0.85 m across).
const lerp = (a, b, t) => a + (b - a) * t;
export function leakRig(M) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const puddle = mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.03, 28), M.oozeDark, root); puddle.position.y = 0.015;
  const b = new Baker();
  b.add(new THREE.SphereGeometry(0.42, 28, 18), 'o', xf(0, 0.3, 0, 0, 1.0, 0.78, 1.05));
  for (const [x, y, z, r] of [[0.3, 0.14, 0.18, 0.17], [-0.32, 0.13, 0.1, 0.19], [0.18, 0.12, -0.3, 0.16], [-0.2, 0.12, -0.28, 0.15], [0.0, 0.6, -0.05, 0.2]])
    b.add(new THREE.SphereGeometry(r, 16, 10), 'o', xf(x, y, z));
  mesh(b.geometries().get('o'), M.ooze, body);
  const stick = () => {
    const s = new THREE.Group(); mesh(new THREE.BoxGeometry(0.46, 0.13, 0.02), M.pcb, s);
    for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(0.075, 0.07, 0.012), M.graphite, s).position.set(-0.16 + i * 0.105, 0.012, sd * 0.016);
    mesh(new THREE.BoxGeometry(0.42, 0.024, 0.024), M.gold, s).position.y = -0.065; return s;
  };
  const sticks = [[-0.17, 0.74, 0.06, 0.25, 0.25, 0.95], [0.21, 0.76, -0.06, -0.2, 0.9, -0.8], [0.0, 0.84, -0.17, 0.45, -0.4, 0.15], [0.34, 0.46, 0.25, -0.1, -0.7, -1.2], [-0.37, 0.43, -0.1, 0.2, 1.3, 1.05]]
    .map(([x, y, z, rx, ry, rz]) => { const s = stick(); s.userData.base = { x, y, z, rx, ry, rz }; root.add(s); return s; });
  const eyes = [-1, 1].map(sd => { const e = mesh(new THREE.SphereGeometry(0.055, 12, 10), M.eYellow, body); e.position.set(sd * 0.12, 0.44, 0.36); return e; });
  const mouth = mesh(new THREE.SphereGeometry(0.1, 14, 10), M.rubber, body); mouth.position.set(0, 0.27, 0.37);
  const glob = mesh(new THREE.SphereGeometry(0.09, 12, 10), M.ooze, body); glob.position.set(0, 0.3, 0.5);
  return { root, body, puddle, sticks, eyes, mouth, glob };
}
export function poseLeak(r, anim, f) {
  let sy = 1, sxz = 1, lean = 0, fwd = 0, pud = 1, die = 0;
  r.mouth.scale.set(1.4, 0.35, 0.5); r.glob.visible = false;
  if (anim === 'walk') { const q = Math.sin(f * Math.PI / 2); sxz = 1 + 0.07 * q; sy = 1 - 0.09 * q; fwd = 0.03 * Math.cos(f * Math.PI / 2); pud = 1 + 0.05 * q; }
  else if (anim === 'attack' && f === 0) { sxz = 0.88; sy = 1.22; lean = -0.18; r.mouth.scale.set(1.5, 1.1, 0.6); }
  else if (anim === 'attack') { sxz = 1.2; sy = 0.72; lean = 0.22; fwd = 0.12; pud = 1.12; r.mouth.scale.set(1.6, 0.5, 0.6); }
  else if (anim === 'spit') { sxz = 0.95; sy = 1.08; lean = -0.08; r.mouth.scale.set(1.3, 1.3, 0.6); r.glob.visible = true; }
  else if (anim === 'die') { die = (f + 1) / 4; sxz = 1 + 0.4 * die; sy = Math.max(0.08, 1 - 0.9 * die); pud = 1 + 0.3 * die; }
  r.body.position.set(0, 0, fwd); r.body.rotation.set(lean, 0, 0); r.body.scale.set(sxz, sy, sxz); r.puddle.scale.set(pud, 1, pud);
  for (const e of r.eyes) e.scale.setScalar(Math.max(0.01, 1 - die));
  r.sticks.forEach((s, i) => {                  // the sticks ride the heap, then slump into the puddle
    const b = s.userData.base;
    s.position.set(b.x * sxz * (1 + 0.4 * die), lerp(b.y * sy, 0.05 + i * 0.012, die), b.z * sxz * (1 + 0.4 * die) + fwd);
    s.rotation.set(lerp(b.rx + lean, Math.PI / 2, die), b.ry, b.rz * (1 - die));
  });
}

// ------------------------------------------------------------------ Race Condition: a hovering stopwatch drone, one of a pair
// The twins are the same model with a different glow: cyan for one, amber for the other.
export function raceRig(M, glow) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const b = new Baker();
  b.add(new THREE.TorusGeometry(0.25, 0.05, 12, 36), 'c', xf(0, 0, 0.02));                                   // the bezel
  b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 32), 'g', xf(0, 0, -0.05, 0, 1, 1, 1, Math.PI / 2));   // the case
  b.add(new THREE.CylinderGeometry(0.032, 0.032, 0.08, 12), 'c', xf(0, 0.31, -0.02));                       // crown
  b.add(new THREE.CylinderGeometry(0.062, 0.062, 0.05, 18), 'c', xf(0, 0.37, -0.02));
  for (const sd of [-1, 1]) b.add(new THREE.CylinderGeometry(0.024, 0.024, 0.07, 10), 'c', xf(sd * 0.2, 0.22, -0.02, 0, 1, 1, 1, 0, -sd * 0.75));
  b.add(new THREE.ConeGeometry(0.1, 0.15, 18), 'g', xf(0, -0.3, -0.05, 0, 1, 1, 1, Math.PI));             // thruster
  for (const sd of [-1, 1]) b.add(new RoundedBoxGeometry(0.17, 0.035, 0.1, 2, 0.012), 'g', xf(sd * 0.33, -0.06, -0.05, 0, 1, 1, 1, 0, sd * 0.45));
  const G = b.geometries();
  mesh(G.get('c'), M.chrome, body); mesh(G.get('g'), M.gunmetal, body);
  const dial = mesh(new THREE.CircleGeometry(0.205, 32), glow, body); dial.position.z = 0.03;
  const tb = new Baker();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; tb.add(new THREE.BoxGeometry(0.016, i % 3 ? 0.03 : 0.055, 0.01), 'k', xf(Math.sin(a) * 0.165, Math.cos(a) * 0.165, 0.036, 0, 1, 1, 1, 0, -a)); }
  mesh(tb.geometries().get('k'), M.graphite, body);
  const hand = new THREE.Group(); hand.position.z = 0.045; body.add(hand);
  mesh(new THREE.BoxGeometry(0.026, 0.17, 0.012).translate(0, 0.07, 0), M.graphite, hand);
  mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 12), M.graphite, hand).rotation.x = Math.PI / 2;
  const flame = mesh(new THREE.ConeGeometry(0.065, 0.2, 12), glow, body); flame.position.set(0, -0.47, -0.05); flame.rotation.x = Math.PI;
  return { root, body, hand, dial, flame, glow, M };
}
export function poseRace(r, anim, f) {
  r.body.position.set(0, 0.95, 0); r.body.rotation.set(0, 0, 0, 'XYZ'); r.body.scale.setScalar(1);
  r.dial.material = r.glow; r.flame.visible = true; r.flame.scale.set(1, 1, 1); r.hand.rotation.z = -0.6;
  if (anim === 'fly') { r.body.position.y += f ? 0.04 : -0.02; r.body.rotation.z = f ? 0.09 : -0.09; r.hand.rotation.z = f ? -2.2 : -0.6; r.flame.scale.set(1, f ? 1.35 : 0.8, 1); }
  else if (anim === 'aim') { r.dial.material = r.M.ePaper; r.body.rotation.x = -0.18; r.hand.rotation.z = 0; r.flame.scale.set(1.2, 1.5, 1.2); }
  else if (anim === 'down') {                   // lying on the floor, dial up, blinking red while it waits for its twin
    r.body.position.set(0, 0.2, 0); r.body.rotation.set(-1.32, 0, f ? 0.28 : 0.22); r.flame.visible = false;
    r.dial.material = f ? r.M.eRed : r.glow; r.hand.rotation.z = f ? 2.4 : 0.3;
  } else if (anim === 'die') {
    const k = (f + 1) / 4;
    r.body.position.y = 0.95 - 0.78 * k * k; r.body.rotation.set(-1.1 * k, 0.5 * k, 1.0 * k); r.flame.visible = false;
    r.dial.material = f < 2 ? r.M.eRed : r.M.graphite; r.body.scale.setScalar(1 - 0.2 * k); r.hand.rotation.z = 1 + f;
  }
}

// ------------------------------------------------------------------ first-person weapons (camera at origin looking -z)
function flashStar(M) {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const p = mesh(new THREE.PlaneGeometry(0.16, 0.035), M.flash, g); p.rotation.z = i * Math.PI / 4; }
  mesh(new THREE.CircleGeometry(0.045, 12), M.flash, g);
  g.visible = false; return g;
}
export function singleShotModel(M) {
  const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun);
  gun.position.set(0.06, -0.075, -0.3); gun.rotation.set(0.2, 0.12, 0);
  mesh(new RoundedBoxGeometry(0.05, 0.05, 0.2, 2, 0.012), M.gunmetal, gun).position.set(0, 0, -0.1);
  const slide = mesh(new RoundedBoxGeometry(0.048, 0.034, 0.22, 2, 0.01), M.chrome, gun); slide.position.set(0, 0.04, -0.105);
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.05, 0.026, 0.006), M.graphite, slide).position.set(0, 0, 0.06 + i * 0.014);
  const muzzle = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.03, 16), M.copper, gun); muzzle.rotation.x = Math.PI / 2; muzzle.position.set(0, 0.04, -0.225);
  const grip = mesh(new RoundedBoxGeometry(0.044, 0.12, 0.055, 2, 0.012), M.rubber, gun); grip.position.set(0, -0.065, -0.015); grip.rotation.x = 0.28;
  const vial = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 12), M.glass, gun); vial.rotation.x = Math.PI / 2; vial.position.set(0.028, 0.0, -0.12);
  const brew = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.06, 10), M.coffee, gun); brew.rotation.x = Math.PI / 2; brew.position.set(0.028, 0.0, -0.12);
  mesh(new THREE.BoxGeometry(0.006, 0.008, 0.008), M.eCopper, gun).position.set(0, 0.062, -0.2);
  mesh(new THREE.BoxGeometry(0.004, 0.006, 0.14), M.copper, gun).position.set(-0.026, 0.01, -0.1);
  const flash = flashStar(M); flash.position.set(0, 0.04, -0.27); gun.add(flash);
  return { root, gun, slide, flash };
}
export function poseSingleShot(m, frame) {
  m.flash.visible = frame === 'fire'; m.flash.rotation.z = 0.3;
  m.slide.position.z = frame === 'fire' ? -0.08 : -0.105;
  m.gun.position.set(0.06, frame === 'fire' ? -0.068 : -0.075, frame === 'fire' ? -0.285 : -0.3); m.gun.rotation.x = frame === 'fire' ? 0.3 : 0.2;
}
export function frenchPressModel(M, firstPerson = true) {
  const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun);
  gun.position.set(0.01, -0.125, -0.2); gun.rotation.set(0.55, 0.03, 0); gun.scale.setScalar(1.1);
  mesh(new RoundedBoxGeometry(0.075, 0.085, 0.2, 2, 0.015), M.gunmetal, gun).position.set(0, 0, -0.06);
  const barrel = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.46, 16), M.chrome, gun); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.025, -0.37);
  for (const z of [-0.25, -0.5]) { const b = mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.018, 16), M.copper, gun); b.rotation.x = Math.PI / 2; b.position.set(0, 0.025, z); }
  // the press: glass chamber of coffee under the barrel, slid back to pump
  const press = new THREE.Group(); press.position.set(0, -0.025, -0.34); gun.add(press);
  const glass = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 18), M.glass, press); glass.rotation.x = Math.PI / 2;
  const brew = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.17, 16), M.coffee, press); brew.rotation.x = Math.PI / 2;
  for (const z of [-0.1, 0.1]) { const c = mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.014, 18), M.copper, press); c.rotation.x = Math.PI / 2; c.position.z = z; }
  const grip = mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.07, 18), M.rubber, press); grip.rotation.x = Math.PI / 2; grip.position.z = 0.02;
  // plunger knob on top, rises with the pump
  const plunger = new THREE.Group(); plunger.position.set(0, 0.06, -0.08); gun.add(plunger);
  mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 8), M.chrome, plunger).position.y = 0.0;
  mesh(new THREE.SphereGeometry(0.012, 12, 10), M.copper, plunger).position.y = 0.032;
  const stock = mesh(new RoundedBoxGeometry(0.06, 0.07, 0.2, 2, 0.015), M.wood, gun); stock.position.set(0, -0.04, 0.08); stock.rotation.x = -0.25; stock.visible = !firstPerson;
  mesh(new THREE.BoxGeometry(0.005, 0.01, 0.16), M.eCopper, gun).position.set(-0.039, 0.0, -0.06);
  const flash = flashStar(M); flash.position.set(0, 0.025, -0.62); flash.scale.setScalar(1.6); gun.add(flash);
  return { root, gun, press, plunger, flash };
}
export function poseFrenchPress(m, frame) {
  m.flash.visible = frame === 'fire'; m.flash.rotation.z = 0.2;
  const pump = frame === 'pump1' ? 0.09 : frame === 'pump2' ? 0.045 : 0;
  m.press.position.z = -0.34 + pump; m.plunger.position.y = 0.06 + pump * 0.6;
  m.gun.position.set(0.01, frame === 'fire' ? -0.118 : -0.125 - pump * 0.12, frame === 'fire' ? -0.19 : -0.2); m.gun.rotation.x = frame === 'fire' ? 0.65 : 0.55;
}
// The Grinder: a burr grinder turned rotary cannon. Beans in an open hopper, six barrels, a hand crank.
export function grinderModel(M, firstPerson = true) {
  const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun);
  gun.position.set(0.03, -0.135, -0.24); gun.rotation.set(0.45, 0.05, 0);
  mesh(new RoundedBoxGeometry(0.09, 0.08, 0.2, 2, 0.016), M.gunmetal, gun).position.set(0, 0, -0.05);
  mesh(new THREE.BoxGeometry(0.006, 0.012, 0.15), M.eCopper, gun).position.set(-0.046, 0.005, -0.05);
  const burr = mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.08, 18), M.chrome, gun); burr.rotation.x = Math.PI / 2; burr.position.set(0, 0.004, -0.19);
  const spin = new THREE.Group(); spin.position.set(0, 0.004, -0.23); gun.add(spin);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, br = mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.2, 10), i % 2 ? M.chrome : M.steel, spin);
    br.rotation.x = Math.PI / 2; br.position.set(Math.cos(a) * 0.027, Math.sin(a) * 0.027, -0.1);
  }
  for (const z of [-0.02, -0.15]) { const ring = mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.016, 18), M.copper, spin); ring.rotation.x = Math.PI / 2; ring.position.z = z; }
  const hub = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 10), M.graphite, spin); hub.rotation.x = Math.PI / 2; hub.position.z = -0.1;
  // open copper hopper heaped with beans, on the left of the body
  const hopper = new THREE.Group(); hopper.position.set(-0.042, 0.04, -0.04); hopper.scale.setScalar(0.72); gun.add(hopper);
  mesh(new THREE.CylinderGeometry(0.034, 0.022, 0.045, 16, 1, true), M.copper, hopper);
  mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.004, 16), M.bean, hopper).position.y = 0.012;
  mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.03, 10), M.chrome, hopper).position.y = -0.035;
  for (let i = 0; i < 9; i++) { const bn = mesh(new THREE.SphereGeometry(0.011, 8, 6), M.bean, hopper); bn.scale.set(1, 0.65, 1.35); bn.rotation.y = i; bn.position.set(Math.cos(i * 2.4) * 0.017 * (i % 3 ? 1 : 0.3), 0.02 + (i % 3) * 0.006, Math.sin(i * 2.4) * 0.017 * (i % 3 ? 1 : 0.3)); }
  const crank = new THREE.Group(); crank.position.set(0.05, 0.015, -0.04); gun.add(crank);
  mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 12), M.copper, crank).rotation.z = Math.PI / 2;
  mesh(new THREE.BoxGeometry(0.008, 0.008, 0.06), M.chrome, crank).position.set(0.008, 0, 0.03);
  mesh(new THREE.SphereGeometry(0.012, 10, 8), M.wood, crank).position.set(0.018, 0, 0.06);
  const stock = mesh(new RoundedBoxGeometry(0.06, 0.07, 0.2, 2, 0.015), M.wood, gun); stock.position.set(0, -0.03, 0.14); stock.rotation.x = -0.15; stock.visible = !firstPerson;
  const flash = flashStar(M); flash.position.set(0, 0.004, -0.46); flash.scale.setScalar(1.3); gun.add(flash);
  return { root, gun, spin, crank, flash };
}
export function poseGrinder(m, frame) {
  const fire = frame === 'fire';
  m.flash.visible = fire; m.flash.rotation.z = 0.5;
  m.spin.rotation.z = fire ? Math.PI / 6 : 0;
  m.crank.rotation.x = fire ? -1.3 : frame === 'spin' ? -2.6 : 0;
  m.gun.position.set(0.03, fire ? -0.13 : -0.135, fire ? -0.23 : -0.24); m.gun.rotation.x = fire ? 0.49 : 0.45;
}

// Dark Roast: an espresso boiler turned pod launcher. A wide chrome barrel, a pressure gauge, a rack of pods,
// and a portafilter for a fore grip.
export function darkRoastModel(M, firstPerson = true) {
  const root = new THREE.Group(), gun = new THREE.Group(); root.add(gun);
  gun.position.set(0.02, -0.14, -0.24); gun.rotation.set(0.42, 0.04, 0);
  mesh(new RoundedBoxGeometry(0.11, 0.09, 0.2, 2, 0.02), M.gunmetal, gun).position.set(0, 0, -0.04);
  const barrel = mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.3, 20), M.chrome, gun); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.012, -0.27);
  for (const z of [-0.17, -0.31, -0.41]) { const r = mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.022, 20), M.copper, gun); r.rotation.x = Math.PI / 2; r.position.set(0, 0.012, z); }
  const gauge = new THREE.Group(); gauge.position.set(-0.04, 0.058, -0.11); gauge.rotation.x = -1.05; gun.add(gauge);   // on top, tipped back toward you
  mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.016, 18), M.copper, gauge).rotation.x = Math.PI / 2;
  const face = mesh(new THREE.CircleGeometry(0.022, 18), M.cream, gauge); face.position.z = 0.0085;
  const needle = mesh(new THREE.BoxGeometry(0.004, 0.02, 0.003).translate(0, 0.008, 0), M.eRed, gauge); needle.position.z = 0.011;
  const mag = new THREE.Group(); mag.position.set(0.066, -0.006, -0.06); gun.add(mag);
  for (let i = 0; i < 3; i++) {
    const pod = mesh(new THREE.CylinderGeometry(0.017, 0.023, 0.03, 12), M.copper, mag); pod.rotation.z = -Math.PI / 2; pod.position.set(0, 0, -0.045 + i * 0.045);
    mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 12), M.foil, pod).position.y = -0.017;
  }
  const pf = new THREE.Group(); pf.position.set(0, -0.052, -0.2); gun.add(pf);
  mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.03, 18), M.chrome, pf);
  const handle = mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.12, 10), M.wood, pf); handle.rotation.z = 1.25; handle.position.set(0.055, -0.022, 0);
  mesh(new THREE.CylinderGeometry(0.008, 0.011, 0.03, 10), M.copper, gun).position.set(0.03, 0.058, -0.1);
  mesh(new THREE.BoxGeometry(0.006, 0.012, 0.15), M.eCopper, gun).position.set(-0.057, -0.022, -0.04);
  const stock = mesh(new RoundedBoxGeometry(0.06, 0.07, 0.2, 2, 0.015), M.wood, gun); stock.position.set(0, -0.03, 0.14); stock.rotation.x = -0.15; stock.visible = !firstPerson;
  const flash = flashStar(M); flash.position.set(0, 0.012, -0.45); flash.scale.setScalar(1.7); gun.add(flash);
  return { root, gun, needle, mag, flash };
}
export function poseDarkRoast(m, frame) {
  const fire = frame === 'fire', load = frame === 'load';
  m.flash.visible = fire; m.flash.rotation.z = 0.35;
  m.needle.rotation.z = fire ? -1.4 : load ? -0.4 : 0.9;
  m.mag.position.set(0.066, load ? -0.016 : -0.006, load ? -0.03 : -0.06);
  m.gun.position.set(0.02, fire ? -0.128 : load ? -0.152 : -0.14, fire ? -0.222 : -0.24); m.gun.rotation.x = fire ? 0.52 : load ? 0.36 : 0.42;
}

// ------------------------------------------------------------------ pickups and decoration (world scale, feet at y = 0)
export function pickupModels(M) {
  const out = {};
  {   // h: small coffee cup
    const g = new THREE.Group();
    const prof = [[0, 0], [0.045, 0], [0.06, 0.16], [0, 0.16]].map(([x, y]) => new THREE.Vector2(x, y));
    mesh(new THREE.LatheGeometry(prof, 20), M.paper, g);
    const band = mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.05, 20, 1, true), M.cupRed, g); band.position.y = 0.08;
    const lid = mesh(new THREE.CylinderGeometry(0.064, 0.062, 0.02, 20), M.plastic, g); lid.position.y = 0.17;
    out.h = { g, size: 0.36 };
  }
  {   // H: travel mug
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.26, 20), M.steel, g).position.y = 0.13;
    mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 20), M.copper, g).position.y = 0.12;
    mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.04, 20), M.rubber, g).position.y = 0.28;
    out.H = { g, size: 0.44 };
  }
  {   // b: bag of beans
    const g = new THREE.Group();
    const bag = mesh(new THREE.SphereGeometry(0.12, 16, 12), M.burlap, g); bag.scale.set(1, 1.15, 0.75); bag.position.y = 0.13;
    mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.05, 12), M.burlap, g).position.y = 0.27;
    mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 14), M.copper, g).position.y = 0.26;
    out.b = { g, size: 0.44 };
  }
  {   // B: crate of beans
    const g = new THREE.Group();
    mesh(new RoundedBoxGeometry(0.4, 0.22, 0.28, 2, 0.02), M.wood, g).position.y = 0.11;
    for (let i = 0; i < 18; i++) { const bn = mesh(new THREE.SphereGeometry(0.03, 8, 6), M.bean, g); bn.scale.set(1, 0.6, 1.3); bn.position.set(-0.15 + (i % 6) * 0.06, 0.23, -0.08 + (i / 6 | 0) * 0.08); }
    out.B = { g, size: 0.6 };
  }
  {   // r: red access badge
    const g = new THREE.Group();
    const card = mesh(new RoundedBoxGeometry(0.16, 0.22, 0.012, 2, 0.01), M.plastic, g); card.position.y = 0.16;
    mesh(new THREE.BoxGeometry(0.162, 0.06, 0.014), M.eRed, card).position.y = 0.05;
    mesh(new THREE.BoxGeometry(0.06, 0.05, 0.014), M.graphite, card).position.set(-0.03, -0.04, 0);
    mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12), M.chrome, g).position.y = 0.29;
    out.r = { g, size: 0.42 };
  }
  {   // F: French Press lying on the floor
    const fp = frenchPressModel(M, false); fp.gun.position.set(0.32, 0.07, 0); fp.gun.rotation.set(0, Math.PI / 2, 0); fp.gun.scale.setScalar(1.5);
    out.F = { g: fp.root, size: 1.25 };
  }
  {   // m: coffee machine (decoration, solid)
    const g = new THREE.Group();
    mesh(new RoundedBoxGeometry(0.7, 1.6, 0.6, 2, 0.04), M.steel, g).position.y = 0.8;
    const panel = mesh(new THREE.BoxGeometry(0.5, 0.5, 0.02), M.graphite, g); panel.position.set(0, 1.2, 0.3);
    mesh(new THREE.BoxGeometry(0.36, 0.14, 0.01), M.eAmber, panel).position.set(0, 0.12, 0.012);
    for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.06, 0.04, 0.01), [M.eGreen, M.eRed, M.eCyan][i], panel).position.set(-0.12 + i * 0.12, -0.1, 0.012);
    const bay = mesh(new THREE.BoxGeometry(0.34, 0.34, 0.08), M.rubber, g); bay.position.set(0, 0.6, 0.27);
    mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.08, 10), M.copper, g).position.set(0, 0.72, 0.28);
    mesh(new THREE.BoxGeometry(0.72, 0.06, 0.62), M.copper, g).position.y = 1.58;
    out.m = { g, size: 1.9 };
  }
  {   // u: blue access badge
    const g = new THREE.Group();
    const card = mesh(new RoundedBoxGeometry(0.16, 0.22, 0.012, 2, 0.01), M.plastic, g); card.position.y = 0.16;
    mesh(new THREE.BoxGeometry(0.162, 0.06, 0.014), M.eCyan, card).position.y = 0.05;
    mesh(new THREE.BoxGeometry(0.06, 0.05, 0.014), M.graphite, card).position.set(-0.03, -0.04, 0);
    mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12), M.chrome, g).position.y = 0.29;
    out.u = { g, size: 0.42 };
  }
  {   // n: foil pouch of grounds
    const g = new THREE.Group();
    const bag = mesh(new RoundedBoxGeometry(0.2, 0.26, 0.08, 3, 0.03), M.foil, g); bag.position.y = 0.13;
    mesh(new THREE.BoxGeometry(0.202, 0.1, 0.082), M.cream, bag).position.y = -0.02;
    const bean = mesh(new THREE.SphereGeometry(0.03, 10, 8), M.bean, bag); bean.scale.set(0.75, 1, 0.35); bean.position.set(0, -0.02, 0.042);
    mesh(new THREE.BoxGeometry(0.2, 0.025, 0.05), M.foil, g).position.y = 0.27;
    out.n = { g, size: 0.44 };
  }
  {   // N: tin of grounds, lid off, heaped
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 22), M.steel, g).position.y = 0.12;
    mesh(new THREE.CylinderGeometry(0.112, 0.112, 0.11, 22, 1, true), M.cupRed, g).position.y = 0.12;
    const heap = mesh(new THREE.SphereGeometry(0.105, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.grounds, g); heap.scale.y = 0.45; heap.position.y = 0.235;
    const lid = mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.02, 22), M.copper, g); lid.position.set(0.17, 0.04, 0.05); lid.rotation.set(0.2, 0, 1.2);
    out.N = { g, size: 0.6 };
  }
  {   // Z: The Grinder lying on the floor
    const gr = grinderModel(M, false); gr.gun.position.set(0.34, 0.12, 0); gr.gun.rotation.set(0, Math.PI / 2, 0); gr.gun.scale.setScalar(2.1);
    out.Z = { g: gr.root, size: 1.35 };
  }
  {   // y: yellow access badge
    const g = new THREE.Group();
    const card = mesh(new RoundedBoxGeometry(0.16, 0.22, 0.012, 2, 0.01), M.plastic, g); card.position.y = 0.16;
    mesh(new THREE.BoxGeometry(0.162, 0.06, 0.014), M.eYellow, card).position.y = 0.05;
    mesh(new THREE.BoxGeometry(0.06, 0.05, 0.014), M.graphite, card).position.set(-0.03, -0.04, 0);
    mesh(new THREE.TorusGeometry(0.02, 0.005, 6, 12), M.chrome, g).position.y = 0.29;
    out.y = { g, size: 0.42 };
  }
  {   // d: chemical drum (decoration, solid)
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.88, 22), M.drum, g).position.y = 0.44;
    for (const y of [0.24, 0.64]) { const h = mesh(new THREE.TorusGeometry(0.292, 0.016, 6, 26), M.steel, g); h.rotation.x = Math.PI / 2; h.position.y = y; }
    mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 22), M.steel, g).position.y = 0.89;
    const tag = mesh(new THREE.BoxGeometry(0.2, 0.2, 0.01), M.cream, g); tag.position.set(0, 0.46, 0.288);
    const dia = mesh(new THREE.BoxGeometry(0.11, 0.11, 0.012), M.graphite, tag); dia.rotation.z = Math.PI / 4;
    out.d = { g, size: 1.2 };
  }
  {   // D: the Dark Roast lying on the floor
    const dr = darkRoastModel(M, false); dr.gun.position.set(0.3, 0.12, 0); dr.gun.rotation.set(0, Math.PI / 2, 0); dr.gun.scale.setScalar(2.0);
    out.D = { g: dr.root, size: 1.35 };
  }
  const pod = (g, x, y, z, rx = 0, rz = 0) => {
    const p = new THREE.Group(); p.position.set(x, y, z); p.rotation.set(rx, 0, rz); g.add(p);
    mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.075, 16), M.copper, p).position.y = 0.0375;
    mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.008, 16), M.foil, p).position.y = 0.004;
    mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.006, 16), M.cupRed, p).position.y = 0.078;
  };
  {   // e: three pods
    const g = new THREE.Group();
    pod(g, -0.07, 0, 0.03); pod(g, 0.07, 0, 0.04); pod(g, 0.0, 0, -0.07); pod(g, 0.0, 0.085, 0.0, 0.0, 0.25);
    out.e = { g, size: 0.42 };
  }
  {   // E: a sleeve of pods: an open box, pods standing in it
    const g = new THREE.Group();
    mesh(new RoundedBoxGeometry(0.4, 0.13, 0.22, 2, 0.012), M.cream, g).position.y = 0.065;
    mesh(new THREE.BoxGeometry(0.402, 0.04, 0.222), M.cupRed, g).position.y = 0.07;
    for (let i = 0; i < 5; i++) pod(g, -0.15 + i * 0.075, 0.12, i % 2 ? 0.045 : -0.045);
    out.E = { g, size: 0.6 };
  }
  {   // M: desk monitor (decoration)
    const g = new THREE.Group();
    mesh(new RoundedBoxGeometry(0.22, 0.02, 0.16, 2, 0.008), M.graphite, g).position.y = 0.01;
    mesh(new THREE.BoxGeometry(0.04, 0.16, 0.03), M.graphite, g).position.set(0, 0.1, -0.03);
    const scr = mesh(new RoundedBoxGeometry(0.56, 0.36, 0.04, 2, 0.012), M.graphite, g); scr.position.set(0, 0.34, 0);
    mesh(new THREE.PlaneGeometry(0.5, 0.3), M.eScreen, scr).position.z = 0.021;
    for (let i = 0; i < 4; i++) mesh(new THREE.PlaneGeometry(0.2 + (i % 2) * 0.12, 0.02), M.ePaper, scr).position.set(-0.1 + (i % 2) * 0.06, 0.09 - i * 0.05, 0.023);
    out.M = { g, size: 0.8 };
  }
  return out;
}

// ------------------------------------------------------------------ Level 5: hooks, and what hangs on them (decorations)
// Each is drawn from the floor up to 4.6 m, so the chain runs into any ceiling; the sprite is drawn with depth,
// so the part above the ceiling is hidden. k / j are the GORE OFF versions; kGore / jGore the GORE ON ones.
function chain(g, M, top, bottom, x = 0, z = 0) {
  const link = new THREE.TorusGeometry(0.032, 0.009, 5, 10);
  for (let y = top, i = 0; y > bottom; y -= 0.055, i++) { const l = mesh(link, M.steel, g); l.position.set(x, y, z); l.rotation.set(0, i & 1 ? Math.PI / 2 : 0, Math.PI / 2); l.scale.set(1, 1.35, 1); }
}
function sHook(g, M, y, x = 0, z = 0) {          // an S hook: its top at y, its belly 0.24 m below
  const arc = new THREE.TorusGeometry(0.06, 0.013, 6, 14, Math.PI);
  const a = mesh(arc, M.chrome, g); a.position.set(x, y - 0.06, z); a.rotation.set(0, Math.PI / 2, 0);
  const b = mesh(arc, M.chrome, g); b.position.set(x, y - 0.18, z); b.rotation.set(0, Math.PI / 2, Math.PI);
  const tip = mesh(new THREE.ConeGeometry(0.014, 0.06, 6), M.chrome, g); tip.position.set(x, y - 0.2, z + 0.06);
}
function cable(g, mat, x0, y0, z0, x1, y1, z1, r = 0.012) {
  const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), d = b.clone().sub(a), L = d.length();
  const c = mesh(new THREE.CylinderGeometry(r, r, L, 6), mat, g); c.position.copy(a).add(b).multiplyScalar(0.5);
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return c;
}
// a half-height server rack hung on a hook by its top rail, servers pulled half out, cables spilling from the bottom
function hangingRack(M, gore) {
  const g = new THREE.Group(), top = 2.3, h = 1.15, w = 0.56, d = 0.44;
  chain(g, M, 4.5, top + 0.28); sHook(g, M, top + 0.3);
  const rack = new THREE.Group(); rack.position.y = top; rack.rotation.set(0.06, 0.25, -0.05); g.add(rack);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(new THREE.BoxGeometry(0.04, h, 0.04), M.graphite, rack).position.set(x * w / 2, -h / 2, z * d / 2);
  for (const y of [0, -h]) for (const z of [-1, 1]) mesh(new THREE.BoxGeometry(w, 0.04, 0.04), M.gunmetal, rack).position.set(0, y, z * d / 2);
  mesh(new THREE.BoxGeometry(0.05, 0.05, d + 0.04), M.chrome, rack).position.set(0, 0.02, 0);
  for (let i = 0; i < 6; i++) {
    if (i === 3) continue;                                   // one slot gutted
    const u = mesh(new THREE.BoxGeometry(w - 0.08, 0.085, d - 0.04), i % 2 ? M.gunmetal : M.steel, rack);
    u.position.set(0, -0.1 - i * 0.17, (i === 1 ? 0.16 : i === 4 ? 0.1 : 0) + 0.01); u.rotation.z = i === 4 ? 0.12 : 0;
    const led = mesh(new THREE.BoxGeometry(0.03, 0.02, 0.01), gore ? M.eRed : [M.eGreen, M.eAmber, M.eCyan][i % 3], u); led.position.set(-0.15, 0, (d - 0.04) / 2 + 0.006);
  }
  const cols = gore ? [M.cableRed, M.blood, M.cableRed, M.meat] : [M.cableBlue, M.drum, M.graphite, M.cupRed, M.cableBlue];
  for (let i = 0; i < 9; i++) {                              // cables hanging out of the bottom (and out of the gutted slot)
    const x = -0.22 + i * 0.055, y0 = top - (i % 3 === 0 ? 0.6 : h), len = 0.45 + ((i * 37) % 7) * 0.12;
    cable(g, cols[i % cols.length], x, y0, 0.05 + (i % 2) * 0.1, x + ((i * 13) % 5 - 2) * 0.04, y0 - len, 0.12 + (i % 3) * 0.05, 0.011 + (i % 2) * 0.006);
  }
  const drive = mesh(new THREE.BoxGeometry(0.1, 0.03, 0.14), M.chrome, g); drive.position.set(0.12, top - h - 0.62, 0.18); drive.rotation.set(0.4, 0.3, 1.2);
  cable(g, M.graphite, 0.12, top - h, 0.15, 0.12, top - h - 0.6, 0.18);
  if (gore) {
    mesh(new THREE.BoxGeometry(w + 0.02, 0.1, d + 0.02), M.blood, rack).position.set(0, -h + 0.04, 0);
    for (let i = 0; i < 6; i++) { const dr = mesh(new THREE.SphereGeometry(0.025, 6, 5), M.blood, g); dr.scale.set(1, 2.4, 1); dr.position.set(-0.2 + i * 0.08, top - h - 0.25 - (i % 3) * 0.3, 0.1 + (i % 2) * 0.08); }
  }
  return { g, size: 4.8 };
}
// GORE OFF: a gutted tower server hung by its handle; GORE ON: a side of beef
function hangingTower(M) {
  const g = new THREE.Group(), top = 2.25;
  chain(g, M, 4.5, top + 0.28); sHook(g, M, top + 0.3);
  const t = new THREE.Group(); t.position.y = top; t.rotation.set(0, 1.0, 0.08); g.add(t);      // the open side towards the camera
  mesh(new THREE.BoxGeometry(0.08, 0.04, 0.2), M.chrome, t).position.set(0, -0.02, 0);
  const cs = mesh(new THREE.BoxGeometry(0.28, 0.75, 0.56), M.gunmetal, t); cs.position.y = -0.42;
  mesh(new THREE.BoxGeometry(0.02, 0.66, 0.5), M.pcb, t).position.set(-0.145, -0.42, 0);     // the board, side panel gone
  for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.03, 0.2, 0.025), M.gold, t).position.set(-0.165, -0.3, -0.12 + i * 0.05);
  mesh(new THREE.BoxGeometry(0.04, 0.1, 0.1), M.chrome, t).position.set(-0.17, -0.48, 0.12);
  const fan = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 12), M.rubber, t); fan.rotation.z = Math.PI / 2; fan.position.set(-0.17, -0.66, -0.1);
  const psu = mesh(new THREE.BoxGeometry(0.15, 0.09, 0.14), M.steel, g); psu.position.set(0.05, top - 1.35, 0.05); psu.rotation.set(0.3, 0.6, 0.2);
  for (const [x, c] of [[-0.02, M.drum], [0.02, M.graphite], [0.06, M.cupRed]]) cable(g, c, x, top - 0.8, 0.04, x + 0.03, top - 1.3, 0.05);
  for (let i = 0; i < 3; i++) { const rb = mesh(new THREE.BoxGeometry(0.06, 0.5, 0.004), M.plastic, g); rb.position.set(-0.08 + i * 0.05, top - 1.05, -0.12); rb.rotation.z = (i - 1) * 0.15; }
  return { g, size: 4.8 };
}
function hangingSide(M) {
  const g = new THREE.Group(), top = 2.35;
  chain(g, M, 4.5, top + 0.28); sHook(g, M, top + 0.3);
  const prof = [[0.0, 0], [0.05, 0.02], [0.08, 0.2], [0.2, 0.45], [0.3, 0.8], [0.31, 1.1], [0.26, 1.4], [0.16, 1.62], [0.0, 1.7]].map(([x, y]) => new THREE.Vector2(x, y));
  const side = new THREE.Group(); side.position.y = top - 0.05; side.rotation.set(Math.PI, 0.3, 0.04); g.add(side);
  const body = mesh(new THREE.LatheGeometry(prof, 18), M.meat, side); body.scale.set(1, 1, 0.42);
  for (const [y, s] of [[0.55, 0.24], [0.95, 0.3], [1.3, 0.26]]) { const f = mesh(new THREE.TorusGeometry(s, 0.03, 5, 18, Math.PI), M.fat, side); f.position.set(0, y, 0); f.rotation.set(Math.PI / 2, 0, 0); f.scale.set(1, 0.42, 1); }
  for (let i = 0; i < 6; i++) { const rib = mesh(new THREE.BoxGeometry(0.42 - Math.abs(i - 2.5) * 0.05, 0.025, 0.02), M.fat, side); rib.position.set(0, 0.6 + i * 0.12, -0.12); }
  const bone = mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8), M.fat, side); bone.position.y = -0.05;
  for (let i = 0; i < 4; i++) { const dr = mesh(new THREE.SphereGeometry(0.022, 6, 5), M.blood, g); dr.scale.set(1, 2.6, 1); dr.position.set(-0.08 + i * 0.06, top - 1.85 - (i % 2) * 0.22, 0.02); }
  return { g, size: 4.8 };
}
export function hangingModels(M) {
  const i = new THREE.Group(); chain(i, M, 4.5, 2.3); sHook(i, M, 2.32);
  return { k: hangingRack(M, false), kGore: hangingRack(M, true), j: hangingTower(M), jGore: hangingSide(M), i: { g: i, size: 4.8 } };
}

// ------------------------------------------------------------------ the Code Breaker: Level 5's boss
// A butcher about 3 m tall with a cracked CRT for a head, one red eye on the screen, a cleaver for a right hand
// and a hook on a chain in his left. The apron's stains are grime with GORE OFF and blood with GORE ON.
export const BOSS = { HIP: 1.28, THIGH: 0.56, SHIN: 0.56 };
export function bossRig(M, gore) {
  const root = new THREE.Group(), hips = new THREE.Group(); hips.position.y = BOSS.HIP; root.add(hips);
  const stain = gore ? M.blood : M.grime;
  mesh(new RoundedBoxGeometry(0.66, 0.34, 0.44, 2, 0.08), M.rubber, hips).position.y = -0.04;
  const legs = [-1, 1].map(s => {
    const thigh = new THREE.Group(); thigh.position.set(s * 0.2, -0.1, 0); hips.add(thigh);
    mesh(new THREE.CylinderGeometry(0.18, 0.15, BOSS.THIGH, 12), M.rubber, thigh).position.y = -BOSS.THIGH / 2;
    const shin = new THREE.Group(); shin.position.y = -BOSS.THIGH; thigh.add(shin);
    mesh(new THREE.SphereGeometry(0.15, 10, 8), M.rubber, shin);
    mesh(new THREE.CylinderGeometry(0.15, 0.12, BOSS.SHIN, 12), M.rubber, shin).position.y = -BOSS.SHIN / 2;
    const boot = mesh(new RoundedBoxGeometry(0.3, 0.2, 0.46, 2, 0.06), M.graphite, shin); boot.position.set(0, -BOSS.SHIN - 0.02, 0.08);
    return { thigh, shin, s };
  });
  const torso = new THREE.Group(); torso.position.y = 0.05; hips.add(torso);
  const chest = mesh(new THREE.SphereGeometry(0.5, 20, 14), M.rubber, torso); chest.scale.set(1.3, 1.22, 0.86); chest.position.y = 0.56;
  mesh(new THREE.SphereGeometry(0.22, 12, 10), M.flesh, torso).position.set(0, 1.0, 0.18);                  // a bull neck
  const apron = new THREE.Group(); apron.position.set(0, 0.62, 0.4); apron.rotation.x = -0.06; torso.add(apron);
  mesh(new THREE.BoxGeometry(0.72, 1.3, 0.04), M.apron, apron).position.y = -0.26;
  for (const s of [-1, 1]) { const st = mesh(new THREE.BoxGeometry(0.07, 0.62, 0.03), M.apron, torso); st.position.set(s * 0.3, 0.95, 0.2); st.rotation.set(-0.5, 0, s * 0.15); }
  for (const [x, y, sx, sy] of [[-0.16, -0.05, 0.14, 0.2], [0.18, -0.45, 0.11, 0.26], [0.0, -0.72, 0.2, 0.14], [-0.22, -0.58, 0.07, 0.18], [0.14, 0.18, 0.08, 0.09]]) {
    const p = mesh(new THREE.SphereGeometry(1, 8, 6), stain, apron); p.scale.set(sx, sy, 0.012); p.position.set(x, y, 0.024);
  }
  for (let i = 0; i < 9; i++) {                                // a chain round the waist
    const a = -Math.PI * 0.85 + i * 0.21, l = mesh(new THREE.TorusGeometry(0.05, 0.014, 5, 10), M.steel, torso);
    l.position.set(Math.sin(a) * 0.56, 0.12 - Math.cos(a * 1.3) * 0.04, Math.cos(a) * 0.42); l.rotation.set(0, a + (i & 1 ? Math.PI / 2 : 0), Math.PI / 2);
  }
  // the head: a CRT on the bull neck, tipped forward
  const neck = new THREE.Group(); neck.position.set(0, 1.12, 0.12); torso.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.38, 0.06); neck.add(head);
  mesh(new RoundedBoxGeometry(0.8, 0.66, 0.6, 2, 0.05), M.crt, head);
  const tube = mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.42, 4), M.crt, head); tube.rotation.set(Math.PI / 2, Math.PI / 4, 0); tube.position.z = -0.48;
  mesh(new THREE.BoxGeometry(0.68, 0.54, 0.02), M.graphite, head).position.z = 0.3;
  const scr = mesh(new THREE.SphereGeometry(1.1, 18, 12, -0.27, 0.54, Math.PI / 2 - 0.23, 0.46), M.screen, head); scr.position.z = -0.775;
  const face = new THREE.Group(); face.position.z = 0.33; head.add(face);
  for (const [x0, y0, x1, y1] of [[-0.27, 0.2, -0.1, 0.02], [-0.1, 0.02, -0.15, -0.15], [-0.1, 0.02, 0.07, -0.05], [0.07, -0.05, 0.25, -0.2], [0.07, -0.05, 0.12, 0.15]]) {
    const L = Math.hypot(x1 - x0, y1 - y0), c = mesh(new THREE.BoxGeometry(L, 0.016, 0.006), M.ePaper, face);
    c.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); c.rotation.z = Math.atan2(y1 - y0, x1 - x0);
  }
  const eye = new THREE.Group(); eye.position.set(0.11, 0.06, 0.01); face.add(eye);
  mesh(new THREE.CircleGeometry(0.115, 16), M.eRed, eye);
  mesh(new THREE.CircleGeometry(0.045, 12), M.flash, eye).position.z = 0.002;
  const line = mesh(new THREE.BoxGeometry(0.56, 0.026, 0.006), M.eWhite, face), dot = mesh(new THREE.CircleGeometry(0.035, 10), M.eWhite, face);
  for (let i = 0; i < 7; i++) {                               // cables out of the back, hanging like hair
    const x = -0.27 + i * 0.09; cable(head, i % 3 ? M.rubber : M.graphite, x, 0.14, -0.5, x * 1.3, -0.6 - (i % 3) * 0.14, -0.7, 0.024);
  }
  // arms: the left holds a hook on a short chain, the right ends in a cleaver
  const arm = (s, hand) => {
    const sh = new THREE.Group(); sh.position.set(s * 0.74, 0.95, 0.02); torso.add(sh);
    mesh(new THREE.SphereGeometry(0.25, 12, 10), M.flesh, sh);
    mesh(new THREE.CylinderGeometry(0.21, 0.16, 0.58, 10), M.flesh, sh).position.y = -0.29;
    const el = new THREE.Group(); el.position.y = -0.58; sh.add(el);
    mesh(new THREE.SphereGeometry(0.16, 10, 8), M.flesh, el);
    mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.5, 10), M.rubber, el).position.y = -0.25;
    const hd = new THREE.Group(); hd.position.y = -0.52; el.add(hd); hand(hd);
    return { sh, el, hd, s };
  };
  const L = arm(1, hd => {
    mesh(new THREE.SphereGeometry(0.16, 10, 8), M.rubber, hd);
    chain(hd, M, -0.06, -0.36); const hk = new THREE.Group(); hk.scale.setScalar(1.8); hk.position.y = -0.36; hd.add(hk); sHook(hk, M, 0);
  });
  const R = arm(-1, hd => {
    mesh(new THREE.SphereGeometry(0.16, 10, 8), M.rubber, hd);
    mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), M.wood, hd).position.y = -0.1;
    const blade = new THREE.Group(); blade.position.y = -0.2; hd.add(blade);         // the flat of the blade faces forward, its edge outward
    mesh(new THREE.BoxGeometry(0.5, 0.84, 0.04), M.steel, blade).position.set(-0.1, -0.42, 0.06);
    mesh(new THREE.BoxGeometry(0.06, 0.84, 0.036), M.chrome, blade).position.set(-0.37, -0.42, 0.06);
    mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.05, 10), M.rubber, blade).rotateX(Math.PI / 2).position.set(0.07, -0.7, 0.06);
    if (gore) mesh(new THREE.BoxGeometry(0.07, 0.36, 0.044), M.blood, blade).position.set(-0.34, -0.6, 0.06);
  });
  return { root, hips, torso, legs, neck, head, eye, line, dot, L, R };
}
// frames: idle, walk 0-3, windup, swing, throwWind, throw, slamWind, slam, roar, die 0-3 (front only)
export function poseBoss(r, anim, f) {
  r.hips.position.set(0, BOSS.HIP, 0); r.hips.rotation.set(0, 0, 0);
  r.torso.rotation.set(0.18, 0, 0); r.neck.rotation.set(0.12, 0, 0);
  for (const l of r.legs) { l.thigh.rotation.set(0, 0, l.s * 0.04); l.shin.rotation.set(0, 0, 0); }
  for (const a of [r.L, r.R]) { a.sh.rotation.set(0, 0, a.s * 0.18); a.el.rotation.set(-0.25, 0, 0); a.hd.rotation.set(0, 0, 0); }
  r.eye.visible = true; r.eye.scale.setScalar(1); r.line.visible = false; r.dot.visible = false;
  const knees = (k, lean = 0) => {                    // crouch by k metres, keeping the feet down
    const c = Math.acos(Math.max(-1, Math.min(1, 1 - k / BOSS.THIGH)));
    r.hips.position.y = BOSS.HIP - k * 1.4; for (const l of r.legs) { l.thigh.rotation.x = -c - lean; l.shin.rotation.x = c * 2; }
  };
  if (anim === 'walk') {
    const ph = f / 4 * Math.PI * 2;
    r.legs.forEach(l => { const p = ph + (l.s > 0 ? 0 : Math.PI); l.thigh.rotation.x = Math.sin(p) * 0.42; l.shin.rotation.x = Math.max(0, -Math.cos(p)) * 0.7; });
    r.hips.position.y = BOSS.HIP - Math.abs(Math.sin(ph)) * 0.05; r.torso.rotation.y = Math.sin(ph) * 0.1;
    r.L.sh.rotation.x = -Math.sin(ph) * 0.35; r.R.sh.rotation.x = Math.sin(ph) * 0.3;
  } else if (anim === 'windup') {
    r.torso.rotation.set(0.0, 0.4, 0); r.R.sh.rotation.set(2.75, 0, -0.35); r.R.el.rotation.x = -0.9; r.L.sh.rotation.set(-0.6, 0, 0.3); r.eye.scale.setScalar(1.4); knees(0.06);
  } else if (anim === 'swing') {
    r.torso.rotation.set(0.42, -0.45, 0); r.R.sh.rotation.set(-1.05, 0, 0.25); r.R.el.rotation.x = -0.1; r.L.sh.rotation.set(0.4, 0, 0.3); knees(0.14, 0.15);
  } else if (anim === 'throwWind') {
    r.torso.rotation.set(0.08, -0.35, 0); r.L.sh.rotation.set(1.7, 0, 0.3); r.L.el.rotation.x = -0.6; r.R.sh.rotation.set(-0.4, 0, -0.25);
  } else if (anim === 'throw') {
    r.torso.rotation.set(0.32, 0.35, 0); r.L.sh.rotation.set(-1.45, 0, 0.1); r.L.el.rotation.x = -0.05; r.R.sh.rotation.set(0.5, 0, -0.3); knees(0.08);
  } else if (anim === 'slamWind') {
    r.torso.rotation.set(-0.12, 0, 0); r.neck.rotation.x = -0.25; r.L.sh.rotation.set(-2.85, 0, 0.25); r.R.sh.rotation.set(-2.85, 0, -0.25); r.L.el.rotation.x = -0.5; r.R.el.rotation.x = -0.5; r.eye.scale.setScalar(1.5);
  } else if (anim === 'slam') {
    knees(0.42, 0.2); r.torso.rotation.set(0.75, 0, 0); r.L.sh.rotation.set(-0.95, 0, 0.15); r.R.sh.rotation.set(-0.95, 0, -0.15); r.L.el.rotation.x = 0; r.R.el.rotation.x = 0;
  } else if (anim === 'roar') {
    r.torso.rotation.set(-0.16, 0, 0); r.neck.rotation.x = -0.45; r.L.sh.rotation.set(-0.3, 0, 1.25); r.R.sh.rotation.set(-0.3, 0, -1.25); r.L.el.rotation.x = -0.7; r.R.el.rotation.x = -0.7; r.eye.scale.setScalar(1.6);
  } else if (anim === 'die') {
    if (f === 0) { r.torso.rotation.set(-0.3, 0.2, 0.1); r.neck.rotation.set(-0.3, 0, 0.3); r.L.sh.rotation.set(0.2, 0, 0.7); r.R.sh.rotation.set(0.3, 0, -0.8); r.eye.scale.setScalar(1.8); knees(0.05); }
    else if (f === 1) {                                     // on his knees; the picture collapses to a line
      r.hips.position.y = 0.78; for (const l of r.legs) { l.thigh.rotation.x = -0.15; l.shin.rotation.x = 1.6; }
      r.torso.rotation.set(0.45, 0, 0); r.neck.rotation.set(0.35, 0, 0.15); r.L.sh.rotation.set(0.05, 0, 0.12); r.R.sh.rotation.set(0.05, 0, -0.12);
      r.eye.visible = false; r.line.visible = true;
    } else {                                                 // toppling over sideways, then down: a dot, then nothing
      r.hips.position.y = f === 2 ? 0.62 : 0.34; r.hips.rotation.z = f === 2 ? -0.75 : -1.45;
      for (const l of r.legs) { l.thigh.rotation.x = -0.3; l.shin.rotation.x = 0.5; }
      r.torso.rotation.set(0.15, 0, 0); r.L.sh.rotation.set(0, 0, 0.9); r.R.sh.rotation.set(-0.4, 0, -0.5);
      r.eye.visible = false; r.dot.visible = f === 2;
    }
  }
}
