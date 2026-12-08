// The arena: a data hall on the night shift. Built entirely in code; colliders go into the World.
// Static pieces are merged per material; only animated parts stay separate.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Baker, xf } from './bake.js';

const HALF = 16, H = 6;
const RACK_W = 0.6, RACK_H = 2.2, RACK_D = 1.1;

export function buildArena(scene, world, { M, T, glow }) {
  const root = new THREE.Group(); scene.add(root);
  const bk = new Baker();
  const dummy = new THREE.Object3D();
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function instanced(geo, mat, list) {        // list of [x,y,z,ry,sx,sy,sz]
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach(([x, y, z, ry = 0, sx = 1, sy = 1, sz = 1], i) => {
      dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); im.setMatrixAt(i, dummy.matrix);
    });
    im.instanceMatrix.needsUpdate = true; root.add(im); return im;
  }
  const plane = new THREE.PlaneGeometry(1, 1);
  const blob = (x, z, sx, sz) => bk.add(plane, M.blob, xf(x, 0.004, z, 0, sx, sz, 1, -Math.PI / 2));

  // ---- shell
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2), M.floor); floor.rotation.x = -Math.PI / 2; root.add(floor);
  bk.add(new THREE.PlaneGeometry(HALF * 2, HALF * 2), M.ceiling, xf(0, H, 0, 0, 1, 1, 1, Math.PI / 2));
  T.wall.repeat.set(16, 3); T.wallBump.repeat.set(16, 3);
  const walls = [[0, -HALF, 0], [0, HALF, Math.PI], [-HALF, 0, Math.PI / 2], [HALF, 0, -Math.PI / 2]];
  for (const [x, z, ry] of walls) { const w = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, H), M.wall); w.position.set(x, H / 2, z); w.rotation.y = ry; root.add(w); }

  const DOOR_W = 2.4, DOOR_H = 3.2, MOD_W = 4.4, MOD_D = 0.35;
  for (const [wx, wz, ry] of walls) {
    const ax = wz !== 0, inX = -Math.sign(wx), inZ = -Math.sign(wz);
    for (const s of [-1, 1]) {
      const a = MOD_W / 2, b = HALF - 0.3, c = (a + b) / 2 * s, len = b - a;
      const at = (d, y) => xf(ax ? c : wx + inX * d, y, ax ? wz + inZ * d : c, ry, len, 1, 1);
      bk.add(box(1, 0.035, 0.03), M.eCyan, at(0.02, 1.0));
      bk.add(box(1, 0.12, 0.05), M.gunmetal, at(0.03, 0.06));
      bk.add(box(1, 0.05, 0.05), M.gunmetal, at(0.03, H - 0.03));
      for (const o of [6.2, 10.2, 14.2]) bk.add(box(0.34, H, 0.2), M.graphite, xf(ax ? o * s : wx + inX * 0.1, H / 2, ax ? wz + inZ * 0.1 : o * s, ry));
    }
  }
  for (const [x, z] of [[-HALF, -HALF], [HALF, -HALF], [-HALF, HALF], [HALF, HALF]]) bk.add(box(0.7, H, 0.7), M.graphite, xf(x, H / 2, z));

  // ---- sliding doors (enemies enter here)
  const doors = [];
  const housingGeo = new RoundedBoxGeometry((MOD_W - DOOR_W) / 2, DOOR_H + 0.4, MOD_D, 2, 0.03);
  const lintelGeo = new RoundedBoxGeometry(DOOR_W, 0.4, MOD_D, 2, 0.03);
  const halfGeo = box(DOOR_W / 2, DOOR_H, 0.08);
  const glowMat = new THREE.MeshBasicMaterial({ color: glow(0xff8a2a, 1.4) });
  const seamGeo = box(0.014, DOOR_H * 0.92, 0.01);
  for (const [wx, wz, ry] of walls) {
    const G = xf(wx, 0, wz, ry);                // door frame: x along the wall, +z into the room
    for (const s of [-1, 1]) bk.add(housingGeo, M.graphite, xf(s * (DOOR_W / 2 + (MOD_W - DOOR_W) / 4), (DOOR_H + 0.4) / 2, MOD_D / 2), G);
    bk.add(lintelGeo, M.graphite, xf(0, DOOR_H + 0.2, MOD_D / 2), G);
    bk.add(plane, glowMat, xf(0, DOOR_H / 2, 0.01, 0, DOOR_W, DOOR_H, 1), G);
    bk.add(box(0.03, DOOR_H, 0.03), M.eAmber, xf(-DOOR_W / 2 + 0.02, DOOR_H / 2, MOD_D + 0.005), G);
    bk.add(box(0.03, DOOR_H, 0.03), M.eAmber, xf(DOOR_W / 2 - 0.02, DOOR_H / 2, MOD_D + 0.005), G);
    bk.add(box(DOOR_W, 0.03, 0.03), M.eAmber, xf(0, DOOR_H + 0.02, MOD_D + 0.005), G);
    bk.add(box(1.2, 0.06, 0.04), M.eAmber, xf(0, DOOR_H + 0.62, 0.05), G);
    bk.add(plane, M.hazard, xf(0, 0.006, MOD_D + 0.45, 0, DOOR_W, 0.5, 1, -Math.PI / 2), G);
    const g = new THREE.Group(); g.position.set(wx, 0, wz); g.rotation.y = ry; root.add(g);
    const mk = (x, sx) => {
      const m = new THREE.Mesh(halfGeo, M.gunmetal); m.position.set(x, DOOR_H / 2, 0.2); g.add(m);
      const s = new THREE.Mesh(seamGeo, M.eAmber); s.position.set(sx, 0, 0.045); m.add(s); return m;
    };
    const L = mk(-DOOR_W / 4, DOOR_W / 4 - 0.012), R = mk(DOOR_W / 4, -DOOR_W / 4 + 0.012);
    const inX = -Math.sign(wx), inZ = -Math.sign(wz);
    doors.push({ L, R, t: 0, open: 0, spawn: { x: wx + inX * 1.1, z: wz + inZ * 1.1 } });
    if (wz) world.addBox(0, wz + inZ * MOD_D / 2, MOD_W, MOD_D, 0, H); else world.addBox(wx + inX * MOD_D / 2, 0, MOD_D, MOD_W, 0, H);
  }

  // ---- server racks
  const rackList = [], rows = [];
  function row(cx, cz, alongX, count, ry) {
    for (let i = 0; i < count; i++) { const o = (i - (count - 1) / 2) * RACK_W; rackList.push([alongX ? cx + o : cx, alongX ? cz : cz + o, ry]); }
    rows.push([cx, cz, alongX, count, ry]);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = sx * 10, cz = sz * 10;
    row(cx, cz - RACK_D / 2, true, 8, Math.PI); row(cx, cz + RACK_D / 2, true, 8, 0);
    world.addBox(cx, cz, 8 * RACK_W, RACK_D * 2, 0, RACK_H);
    blob(cx, cz, 8 * RACK_W + 1.6, RACK_D * 2 + 1.6);
  }
  row(0, -7.5, true, 5, 0); row(0, 7.5, true, 5, Math.PI); row(7.5, 0, false, 5, -Math.PI / 2); row(-7.5, 0, false, 5, Math.PI / 2);
  world.addBox(0, -7.5, 5 * RACK_W, RACK_D, 0, RACK_H); world.addBox(0, 7.5, 5 * RACK_W, RACK_D, 0, RACK_H);
  world.addBox(7.5, 0, RACK_D, 5 * RACK_W, 0, RACK_H); world.addBox(-7.5, 0, RACK_D, 5 * RACK_W, 0, RACK_H);
  for (const [x, z, alongX, n] of rows.slice(-4)) blob(x, z, alongX ? n * RACK_W + 1.4 : RACK_D + 1.4, alongX ? RACK_D + 1.4 : n * RACK_W + 1.4);

  instanced(box(RACK_W - 0.012, RACK_H, RACK_D), [M.rackSide, M.rackSide, M.gunmetal, M.rackSide, M.rackFront, M.rackSide], rackList.map(([x, z, ry]) => [x, RACK_H / 2, z, ry]));
  const trims = [], ledXf = [];
  for (const [x, z, ry] of rackList) {
    const c = Math.cos(ry), s = Math.sin(ry);
    const at = (lx, ly, lz) => [x + lx * c + lz * s, ly, z - lx * s + lz * c, ry];
    trims.push(at(RACK_W / 2 - 0.01, RACK_H / 2, RACK_D / 2 + 0.004));
    for (let k = 0; k < 8; k++) ledXf.push(at(-0.2 + (k & 1) * 0.055, 1.9 - k * 0.2 - (k > 3 ? 0.25 : 0), RACK_D / 2 + 0.006));
  }
  instanced(box(0.02, RACK_H, 0.02), M.chrome, trims);
  const leds = instanced(box(0.034, 0.012, 0.006), M.led, ledXf);
  const ledBase = [], ledOn = new Uint8Array(ledXf.length), col = new THREE.Color();
  const palette = [[0.25, 1, 0.55], [0.25, 1, 0.55], [0.25, 1, 0.55], [0.2, 0.85, 1], [1, 0.62, 0.15]];
  for (let i = 0; i < ledXf.length; i++) {
    const p = palette[(i * 2654435761 >>> 0) % palette.length]; ledBase.push(p); ledOn[i] = Math.random() < 0.7 ? 1 : 0;
    leds.setColorAt(i, col.setRGB(p[0], p[1], p[2]).multiplyScalar(ledOn[i] ? 3 : 0.04));
  }
  leds.instanceColor.needsUpdate = true;
  for (const [cx, cz, alongX, n, ry] of rows) {
    const len = n * RACK_W, c = Math.cos(ry), s = Math.sin(ry), fx = s * (RACK_D / 2 + 0.01), fz = c * (RACK_D / 2 + 0.01), ar = alongX ? 0 : Math.PI / 2;
    bk.add(box(1, 0.022, 0.022), M.eCyan, xf(cx + fx, RACK_H - 0.03, cz + fz, ar, len, 1, 1));
    bk.add(box(1, 0.08, 0.42), M.gunmetal, xf(cx, 3.5, cz, ar, len, 1, 1));
    for (const o of [-len / 2 + 0.3, len / 2 - 0.3]) bk.add(new THREE.CylinderGeometry(0.012, 0.012, 2.5, 6), M.chrome, xf(alongX ? cx + o : cx, 4.75, alongX ? cz : cz + o));
  }

  // ---- the core: octagonal pillar with light strips and pulsing rings
  const coreMat = new THREE.MeshBasicMaterial({ color: glow(0x38e8ff, 3) });
  bk.add(new THREE.CylinderGeometry(1.3, 1.3, H, 8, 1), M.graphite, xf(0, H / 2, 0, Math.PI / 8));
  bk.add(new THREE.CylinderGeometry(1.6, 1.7, 0.3, 8, 1), M.gunmetal, xf(0, 0.15, 0, Math.PI / 8));
  for (let k = 0; k < 8; k++) { const a = Math.PI / 8 + k * Math.PI / 4; bk.add(box(0.05, H - 0.6, 0.05), M.eCyan, xf(Math.cos(a) * 1.31, H / 2, Math.sin(a) * 1.31, -a)); }
  for (let k = 0; k < 4; k++) {                 // readout panels on four faces
    const a = k * Math.PI / 2, r = 1.3 * Math.cos(Math.PI / 8) + 0.012;
    bk.add(plane, M.screen, xf(Math.sin(a) * r, 2.2, Math.cos(a) * r, a, 0.85, 1.7, 1));
  }
  const rb = new Baker();
  for (const y of [1.15, 2.6, 4.4]) rb.add(new THREE.CylinderGeometry(1.34, 1.34, 0.07, 8, 1, true), coreMat, xf(0, y, 0, Math.PI / 8));
  rb.build(root);
  world.addBox(0, 0, 2.6, 2.6, 0, H);
  blob(0, 0, 4.8, 4.8);
  const coreLight = new THREE.PointLight(0x38e8ff, 14, 16, 2); coreLight.position.set(0, 2.6, 0); root.add(coreLight);

  // ---- cooling units: low cover you can see and shoot over; fans are one instanced mesh
  const unitGeo = new RoundedBoxGeometry(1.8, 1.15, 1.0, 3, 0.07), grill = new THREE.CylinderGeometry(0.34, 0.34, 0.02, 32);
  const fb = new Baker(); fb.add(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), M.gunmetal, xf(0, 0.01, 0));
  for (let b = 0; b < 4; b++) fb.add(box(0.6, 0.008, 0.09), M.gunmetal, xf(0, 0, 0, b * Math.PI / 4));
  const fanGeo = fb.geometries().get(M.gunmetal), fanXf = [];
  for (const [x, z] of [[-4.6, -4.6], [4.6, -4.6], [-4.6, 4.6], [4.6, 4.6]]) {
    const ry = Math.atan2(-x, -z), G = xf(x, 0, z, ry);
    bk.add(unitGeo, M.unit, xf(0, 0.575, 0), G);
    for (const fx of [-0.45, 0.45]) {
      bk.add(grill, M.vent, xf(fx, 1.152, 0), G);
      fanXf.push(new THREE.Vector3(fx, 1.16, 0).applyMatrix4(G));
    }
    bk.add(box(0.9, 0.035, 0.01), M.eCyanSoft, xf(0, 0.85, 0.505), G);
    world.addBox(x, z, 1.95, 1.95, 0, 1.15);
    blob(x, z, 2.7, 2.7);
  }
  const fans = new THREE.InstancedMesh(fanGeo, M.gunmetal, fanXf.length); root.add(fans);

  // ---- ceiling light fixtures
  for (const x of [-10.5, -3.5, 3.5, 10.5]) for (const z of [-12, -4, 4, 12]) {
    bk.add(box(3.0, 0.08, 0.42), M.gunmetal, xf(x, H - 0.04, z));
    bk.add(box(2.8, 0.02, 0.26), M.eLamp, xf(x, H - 0.085, z));
  }
  const baked = bk.build(root);
  for (const m of baked) if (m.material === M.blob) m.renderOrder = 1;

  // ---- lights: soft fill, a cool key from the fixtures, the core, two door accents
  root.add(new THREE.HemisphereLight(0x33476a, 0x06080c, 1.0));
  const key = new THREE.DirectionalLight(0xc8dcff, 0.9); key.position.set(4, 10, 3); root.add(key);
  for (const z of [-HALF + 1.5, HALF - 1.5]) { const l = new THREE.PointLight(0xff9a3c, 3, 7, 2); l.position.set(0, 3.0, z); root.add(l); }

  // ---- per-frame animation
  let ledT = 0, fanA = 0;
  function update(t, dt) {
    ledT += dt;
    if (ledT > 0.05) {
      ledT = 0;
      for (let k = 0; k < 24; k++) {
        const i = Math.random() * ledOn.length | 0; ledOn[i] ^= 1; const p = ledBase[i];
        leds.setColorAt(i, col.setRGB(p[0], p[1], p[2]).multiplyScalar(ledOn[i] ? 3 : 0.04));
      }
      leds.instanceColor.needsUpdate = true;
    }
    const pulse = 0.75 + 0.25 * Math.sin(t * 2.2);
    coreMat.color.setRGB(0.22, 0.91, 1).multiplyScalar(2.2 + 1.6 * pulse);
    coreLight.intensity = 11 + 4 * pulse;
    fanA += dt * 14;
    fanXf.forEach((p, i) => { dummy.position.copy(p); dummy.rotation.set(0, fanA + i, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); fans.setMatrixAt(i, dummy.matrix); });
    fans.instanceMatrix.needsUpdate = true;
    for (const d of doors) {
      if (d.t > 0) { d.t -= dt; d.open = Math.min(1, d.open + dt * 5); } else d.open = Math.max(0, d.open - dt * 3);
      const o = d.open * (DOOR_W / 2 - 0.05);
      d.L.position.x = -DOOR_W / 4 - o; d.R.position.x = DOOR_W / 4 + o;
    }
  }
  return { update, doors, half: HALF, height: H };
}
