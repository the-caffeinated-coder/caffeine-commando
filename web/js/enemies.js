// Enemy behaviour and procedural animation: Glitch (swarmer) and Web Crawler (leaping spider mech).
import * as THREE from 'three';
import { buildGlitch, buildCrawler, CRAWLER, glitchLegGeometry, crawlerLegGeometry } from './models.js';

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3(), V5 = new THREE.Vector3();
const NV = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), UP = new THREE.Vector3(0, 1, 0);
const steer = { x: 0, z: 0 };
const MX = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), SC = new THREE.Vector3(), QI = new THREE.Quaternion();
const MAX_G = 24, MAX_C = 6;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const angLerp = (a, b, k) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };

export const TYPES = {
  glitch:  { hp: 2,  r: 0.28, pad: 0.35, speed: 3.6 },
  crawler: { hp: 14, r: 0.6,  pad: 0.7,  speed: 2.8 }
};

function raySphere(o, d, cx, cy, cz, r) {
  const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz;
  const b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c;
  if (h < 0) return -1;
  return -b - Math.sqrt(h);
}

export class Enemies {
  constructor({ scene, camera, world, M, T, fx, sound }) {
    Object.assign(this, { scene, camera, world, M, T, fx, sound });
    this.list = []; this.pool = { glitch: [], crawler: [] };
    this.onHurt = () => {}; this.onKill = () => {}; this.onShake = () => {};
    // every leg of every bug is drawn by a handful of instanced meshes
    const inst = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); return m; };
    const gl = glitchLegGeometry(), cl = crawlerLegGeometry();
    this.legI = { gUp: inst(gl.up, M.chrome, MAX_G * 6), gLo: inst(gl.lo, M.gunmetal, MAX_G * 6),
                  cUp: inst(cl.up, M.graphite, MAX_C * 8), cLo: inst(cl.lo, M.chrome, MAX_C * 8), cKn: inst(cl.knee, M.chrome, MAX_C * 8),
                  cSt: inst(cl.stripe, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3030).multiplyScalar(2) }), MAX_C * 8) };
  }

  spawn(type, x, z) {
    let e = this.pool[type].pop();
    if (!e) {
      e = { type, m: type === 'glitch' ? buildGlitch(this.M) : buildCrawler(this.M, this.T) };
      e.m.body.rotation.order = 'YXZ';
      this.scene.add(e.m.root);
    }
    Object.assign(e, { x, z, vx: 0, vz: 0, yaw: Math.atan2(-x, -z), hp: TYPES[type].hp, alive: true, flash: 0, age: 0,
      seed: Math.random() * 100, phase: Math.random() * 6, atkCd: 0.5, state: 'stalk', st: 0, leapCd: 1.2 + Math.random() * 2,
      glitchT: 0.5 + Math.random() * 2, flick: 0, lunge: 0, h: 0.62, stuck: 0 });
    e.m.root.visible = true;
    if (type === 'glitch') { e.m.root.position.set(x, 0, z); e.m.root.rotation.y = e.yaw; }
    if (type === 'crawler') { e.m.body.position.set(x, e.h, z); e.m.body.rotation.set(0, e.yaw, 0); this._plantFeet(e); }
    this.list.push(e);
    return e;
  }
  clear() { for (const e of this.list) { e.alive = false; e.m.root.visible = false; this.pool[e.type].push(e); } this.list = []; this._syncLegs(); }
  get count() { return this.list.length; }
  countOf(type) { let n = 0; for (const e of this.list) if (e.type === type) n++; return n; }
  center(e, out) { return out.set(e.x, e.type === 'glitch' ? 0.2 : e.h + 0.02, e.z); }

  update(dt, t, tgt) {
    this.world.updateFlow(tgt.x, tgt.z, TYPES.glitch.pad);
    this.world.updateFlow(tgt.x, tgt.z, TYPES.crawler.pad);
    if (!this.frozen) for (const e of this.list) e.type === 'glitch' ? this._glitch(e, dt, tgt) : this._crawler(e, dt, tgt);
    this._syncLegs();
  }
  _syncLegs() {
    const I = this.legI; let g = 0, c = 0;
    for (const e of this.list) {
      if (e.type === 'glitch') {
        if (g >= MAX_G * 6) continue;
        e.m.root.updateMatrixWorld(true);
        for (const L of e.m.legs) { I.gUp.setMatrixAt(g, L.lift.matrixWorld); I.gLo.setMatrixAt(g, L.knee.matrixWorld); g++; }
      } else {
        if (c >= MAX_C * 8) continue;
        for (const L of e.m.legs) {
          I.cUp.setMatrixAt(c, MX.compose(L.upP, L.upQ, ONE)); I.cSt.setMatrixAt(c, MX);
          I.cLo.setMatrixAt(c, MX.compose(L.loP, L.loQ, SC.set(L.loS, 1, 1)));
          I.cKn.setMatrixAt(c, MX.compose(L.knP, QI, ONE)); c++;
        }
      }
    }
    I.gUp.count = I.gLo.count = g; I.cUp.count = I.cLo.count = I.cKn.count = I.cSt.count = c;
    for (const k in I) I[k].instanceMatrix.needsUpdate = true;
  }

  _separate(e, s, k = 2) {
    for (const o of this.list) {
      if (o === e) continue;
      const ox = e.x - o.x, oz = e.z - o.z, d = Math.hypot(ox, oz), min = e.r + o.r + 0.12;
      if (d > 1e-4 && d < min) { const f = (min - d) / min * k; s.x += ox / d * f; s.z += oz / d * f; }
    }
  }

  // ---------------------------------------------------------------- Glitch
  _glitch(e, dt, tgt) {
    const P = TYPES.glitch, m = e.m; e.r = P.r;
    e.age += dt; e.flash = Math.max(0, e.flash - dt); e.lunge = Math.max(0, e.lunge - dt);
    const dx = tgt.x - e.x, dz = tgt.z - e.z, d = Math.hypot(dx, dz);
    if (d > 0.74 || tgt.harmless) {
      this.world.steer(e.x, e.z, tgt.x, tgt.z, P.pad, steer);
      const w = Math.sin(e.age * 6 + e.seed) * 0.5, s = { x: steer.x - steer.z * w, z: steer.z + steer.x * w };
      this._separate(e, s);
      const l = Math.hypot(s.x, s.z) || 1, sp = P.speed * (0.7 + 0.55 * Math.abs(Math.sin(e.age * 3.3 + e.seed)));
      const k = Math.min(1, dt * 9);
      e.vx += (s.x / l * sp - e.vx) * k; e.vz += (s.z / l * sp - e.vz) * k;
    } else {
      const k = Math.max(0, 1 - dt * 12); e.vx *= k; e.vz *= k;
      e.atkCd -= dt;
      if (e.atkCd <= 0) { e.atkCd = 0.65; e.lunge = 0.16; this.onHurt(7, e); }
    }
    e.x += e.vx * dt; e.z += e.vz * dt; this.world.resolve(e, P.r);
    const sp = Math.hypot(e.vx, e.vz);
    if (sp > 0.2 || d < 1.5) e.yaw = angLerp(e.yaw, d < 1.5 ? Math.atan2(dx, dz) : Math.atan2(e.vx, e.vz), Math.min(1, dt * 12));

    e.phase += dt * (5 + sp * 6);
    m.root.position.set(e.x, 0, e.z); m.root.rotation.y = e.yaw;
    const amp = Math.min(1, sp / 2 + 0.2);
    for (const L of m.legs) {
      const ph = e.phase + ((L.k + (L.s > 0 ? 0 : 1)) & 1) * Math.PI;
      const lf = Math.max(0, Math.cos(ph)) * 0.32 * amp;
      L.hip.rotation.y = L.baseYaw + Math.sin(ph) * 0.42 * amp * L.s;
      L.lift.rotation.z = 0.5 + lf; L.knee.rotation.z = -1.9 + lf * 0.5;
    }
    m.body.position.y = 0.17 + Math.abs(Math.sin(e.phase)) * 0.014 * Math.min(1, sp);
    m.body.rotation.z = Math.sin(e.phase) * 0.05 * Math.min(1, sp / 2);
    m.body.rotation.x = e.lunge > 0 ? 0.3 : 0;
    // RGB-split flicker every so often
    e.glitchT -= dt;
    if (e.glitchT <= 0) { e.glitchT = 0.7 + Math.random() * 2.2; e.flick = 0.07 + Math.random() * 0.09; }
    const on = e.flick > 0; e.flick -= dt;
    m.ghosts[0].visible = m.ghosts[1].visible = on;
    if (on) { m.ghosts[0].position.set(0.03 + Math.random() * 0.03, 0.01, 0); m.ghosts[1].position.set(-0.03 - Math.random() * 0.03, -0.01, 0); m.body.position.x = (Math.random() - 0.5) * 0.04; }
    else m.body.position.x = 0;
    m.seamMat.color.setRGB(0.22, 0.91, 1).multiplyScalar(on ? 1 + Math.random() * 5 : 2.5);
    m.shellMat.emissive.setRGB(1, 1, 1); m.shellMat.emissiveIntensity = e.flash > 0 ? 2.2 : 0;
  }

  // ---------------------------------------------------------------- Web Crawler
  _plantFeet(e) {
    const cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
    for (const L of e.m.legs) { L.foot.set(e.x + L.home.x * cy + L.home.z * sy, 0, e.z - L.home.x * sy + L.home.z * cy); L.step = false; }
  }
  _crawler(e, dt, tgt) {
    const P = TYPES.crawler, m = e.m; e.r = P.r;
    e.age += dt; e.flash = Math.max(0, e.flash - dt); e.st -= dt;
    const dx = tgt.x - e.x, dz = tgt.z - e.z, d = Math.hypot(dx, dz);
    let tH = 0.62, face = Math.atan2(dx, dz), lock = false, laser = true;
    const damp = k => { const f = Math.max(0, 1 - dt * k); e.vx *= f; e.vz *= f; };
    switch (e.state) {
      case 'stalk': {
        e.leapCd -= dt; e.atkCd -= dt;
        if (!tgt.harmless && d < 1.8 && e.atkCd <= 0) { e.state = 'strike'; e.st = 0.45; e.hitDone = false; break; }
        if (!tgt.harmless && e.leapCd <= 0 && d > 3.2 && d < 11 && this.world.clear2D(e.x, e.z, tgt.x, tgt.z, 0.5)) { e.state = 'aim'; e.st = 0.75; this.sound.charge(e.x, e.z); break; }
        if (d > 2.4 || tgt.harmless) {
          this.world.steer(e.x, e.z, tgt.x, tgt.z, P.pad, steer);
          const s = { x: steer.x, z: steer.z }; this._separate(e, s, 1.5);
          const l = Math.hypot(s.x, s.z) || 1, k = Math.min(1, dt * 4);
          e.vx += (s.x / l * P.speed - e.vx) * k; e.vz += (s.z / l * P.speed - e.vz) * k;
          if (d > 4 || tgt.harmless) face = Math.atan2(e.vx, e.vz);
        } else damp(6);
        break;
      }
      case 'aim':
        damp(12); tH = 0.44; lock = true;
        if (e.st <= 0) {
          let lx = tgt.x + (tgt.vx || 0) * 0.22, lz = tgt.z + (tgt.vz || 0) * 0.22;
          if (!this.world.free(lx, lz, P.r)) { lx = tgt.x; lz = tgt.z; }
          if (!this.world.free(lx, lz, P.r * 0.8) || !this.world.clear2D(e.x, e.z, lx, lz, 0.45)) { e.state = 'stalk'; e.leapCd = 0.8; break; }
          Object.assign(e, { fx0: e.x, fz0: e.z, fx1: lx, fz1: lz, dist: Math.hypot(lx - e.x, lz - e.z), state: 'leap' });
          e.dur = clamp(e.dist / 11, 0.42, 0.8); e.st = e.dur;
        }
        break;
      case 'leap': {
        const u = 1 - Math.max(0, e.st) / e.dur;
        e.x = lerp(e.fx0, e.fx1, u); e.z = lerp(e.fz0, e.fz1, u); e.vx = e.vz = 0;
        e.h = 0.62 + Math.sin(Math.PI * u) * (0.8 + e.dist * 0.08);
        face = Math.atan2(e.fx1 - e.fx0, e.fz1 - e.fz0); laser = false;
        if (e.st <= 0) {
          this.world.resolve(e, P.r); e.h = 0.42;
          this.fx.ring(e, 3.4); this.fx.sparks(V1.set(e.x, 0.05, e.z), UP, 36, 0xff5a30, 5, 0.55);
          this.sound.land(e.x, e.z);
          const pd = Math.hypot(tgt.x - e.x, tgt.z - e.z);
          if (!tgt.harmless && pd < 2.0) this.onHurt(24, e);
          this.onShake(Math.max(0, 0.55 - pd * 0.04));
          e.state = 'recover'; e.st = 0.8; this._plantFeet(e);
        }
        break;
      }
      case 'recover':
        damp(10); laser = false;
        if (e.st <= 0) { e.state = 'stalk'; e.leapCd = 2.2 + Math.random() * 2.4; }
        break;
      case 'strike':
        damp(10);
        if (!e.hitDone && e.st < 0.2) { e.hitDone = true; if (d < 2.1 && !tgt.harmless) this.onHurt(12, e); }
        if (e.st <= 0) { e.state = 'stalk'; e.atkCd = 0.9; }
        break;
    }
    if (e.state !== 'leap') {
      const ox = e.x, oz = e.z;
      e.x += e.vx * dt; e.z += e.vz * dt; this.world.resolve(e, P.r);
      const moved = Math.hypot(e.x - ox, e.z - oz), want = Math.hypot(e.vx, e.vz) * dt;
      e.stuck = want > 0.01 && moved < want * 0.3 ? e.stuck + dt : 0;
      if (e.stuck > 0.4) { const t = e.vx; e.vx = -e.vz; e.vz = t; e.stuck = 0; }        // sidestep out of a snag
      const spd = Math.hypot(e.vx, e.vz);
      e.h += (tH + Math.sin(e.age * 8) * 0.014 * Math.min(1, spd) - e.h) * Math.min(1, dt * 8);
    }
    e.yaw = angLerp(e.yaw, face, Math.min(1, dt * (lock ? 10 : 5)));

    const b = m.body, cy = Math.cos(e.yaw), sy = Math.sin(e.yaw);
    b.position.set(e.x, e.h, e.z);
    b.rotation.set(e.state === 'strike' ? -0.3 * Math.sin(Math.PI * clamp(1 - e.st / 0.45, 0, 1)) : e.state === 'aim' ? 0.12 : 0, e.yaw, 0);
    b.updateMatrixWorld(true);

    for (const L of m.legs) {
      const lx = L.home.x * cy + L.home.z * sy, lz = -L.home.x * sy + L.home.z * cy;
      if (e.state === 'leap') {
        const k = Math.min(1, dt * 16);
        L.foot.x += (e.x + lx * 0.6 - L.foot.x) * k; L.foot.z += (e.z + lz * 0.6 - L.foot.z) * k; L.foot.y += (e.h - 0.45 - L.foot.y) * k; L.step = false;
      } else if (e.state === 'strike' && L.k === 0) {
        const u = clamp(1 - e.st / 0.45, 0, 1);
        L.foot.set(e.x + sy * 1.0 + cy * 0.28 * L.s, 0.05 + Math.sin(Math.PI * u) * 0.9, e.z + cy * 1.0 - sy * 0.28 * L.s);
      } else if (L.step) {
        L.t += dt / 0.15; const u = Math.min(1, L.t);
        L.foot.lerpVectors(L.from, L.to, u); L.foot.y = Math.sin(Math.PI * u) * 0.22;
        if (u >= 1) { L.step = false; L.foot.y = 0; }
      } else {
        if (L.foot.y > 0) L.foot.y = Math.max(0, L.foot.y - dt * 5);
        const hx = e.x + lx + e.vx * 0.2, hz = e.z + lz + e.vz * 0.2;
        const ddx = L.foot.x - hx, ddz = L.foot.z - hz;
        if (ddx * ddx + ddz * ddz > 0.15 && !m.legs[L.nb[0]].step && !m.legs[L.nb[1]].step) {
          L.step = true; L.t = 0; L.from.copy(L.foot); L.to.set(hx, 0, hz);
          if (Math.random() < 0.3) this.sound.step(e.x, e.z);
        }
      }
      V1.copy(L.hipLocal).applyMatrix4(b.matrixWorld);
      this._ik(L, V1, L.foot, e);
    }

    // eye laser: lazy scan while stalking, hard lock on you before a leap
    const ep = m.eyePivot;
    m.laser.visible = m.dot.visible = laser;
    if (laser) {
      if (lock) ep.lookAt(tgt.x, 1.2, tgt.z);
      else ep.rotation.set(0.3 + Math.sin(e.age * 0.9) * 0.08, Math.sin(e.age * 1.7 + e.seed) * 0.6, 0);
      ep.updateMatrixWorld(true);
      ep.getWorldPosition(V2); ep.getWorldDirection(V3);
      let len = this.world.ray(V2.x, V2.y, V2.z, V3.x, V3.y, V3.z, 16);
      if (lock) len = Math.min(len, Math.hypot(tgt.x - V2.x, tgt.z - V2.z));
      m.laser.scale.z = len; m.laserMat.opacity = lock ? 0.85 + Math.random() * 0.15 : 0.3;
      m.dot.position.copy(V2).addScaledVector(V3, len - 0.02); m.dot.quaternion.copy(this.camera.quaternion);
      m.dot.scale.setScalar(lock ? 1.6 : 0.7);
    }
    m.eyeMat.color.setRGB(1, 0.16, 0.16).multiplyScalar(lock ? 5 + Math.sin(e.age * 40) * 2.5 : 3);
    m.plateMat.emissive.setRGB(1, 0.5, 0.45); m.plateMat.emissiveIntensity = e.flash > 0 ? 2.5 : 0;
  }

  _ik(L, hip, foot, e) {
    const a = CRAWLER.L1, b = CRAWLER.L2;
    const dir = V4.subVectors(foot, hip); const raw = dir.length(); dir.divideScalar(raw || 1);
    const d = clamp(raw, Math.abs(a - b) + 0.02, a + b - 0.002);
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    NV.set(hip.x - e.x, 0, hip.z - e.z).normalize().multiplyScalar(0.45); NV.y = 1;
    NV.addScaledVector(dir, -NV.dot(dir)).normalize();
    const knee = V5.copy(hip).addScaledVector(dir, x).addScaledVector(NV, h);
    L.upP.copy(hip); L.upQ.setFromUnitVectors(X, V3.subVectors(knee, hip).normalize());
    L.knP.copy(knee);
    V3.subVectors(foot, knee); const ll = V3.length();
    L.loP.copy(knee); L.loQ.setFromUnitVectors(X, V3.divideScalar(ll || 1)); L.loS = ll / b;
  }

  // ---------------------------------------------------------------- combat
  hitTest(o, dir, maxT) {
    let best = maxT, hit = null;
    for (const e of this.list) {
      if (e.type === 'glitch') { const t = raySphere(o, dir, e.x, 0.2, e.z, 0.32); if (t > 0 && t < best) { best = t; hit = e; } }
      else {
        let t = raySphere(o, dir, e.x, e.h, e.z, 0.55); if (t > 0 && t < best) { best = t; hit = e; }
        t = raySphere(o, dir, e.x - Math.sin(e.yaw) * 0.56, e.h + 0.08, e.z - Math.cos(e.yaw) * 0.56, 0.42); if (t > 0 && t < best) { best = t; hit = e; }
      }
    }
    return hit ? { e: hit, t: best } : null;
  }
  damage(e, amt, dir) {
    e.hp -= amt; e.flash = 0.07;
    if (e.type === 'glitch') { e.vx += dir.x * 2.2; e.vz += dir.z * 2.2; }
    if (e.hp <= 0) { this.kill(e); return true; }
    this.sound.hit(e.x, e.z);
    return false;
  }
  kill(e) {
    if (!e.alive) return;
    e.alive = false; e.m.root.visible = false;
    this.list.splice(this.list.indexOf(e), 1); this.pool[e.type].push(e); this._syncLegs();
    const c = this.center(e, V1);
    if (e.type === 'glitch') {
      this.fx.burst(c, 12, [0xdfe5ee, 0x1a2230, 0x38e8ff], 0.8);
      this.fx.sparks(c, UP, 26, 0x38e8ff, 4, 0.45); this.fx.sparks(c, UP, 10, 0xffffff, 3, 0.3);
      this.sound.glitchDie(e.x, e.z);
    } else {
      this.fx.burst(c, 34, [0x2a2f38, 0xdfe5ee, 0x5a1016, 0xff3030], 1.7);
      this.fx.sparks(c, UP, 60, 0xff5030, 6, 0.6); this.fx.sparks(c, UP, 20, 0xffd0a0, 4, 0.4);
      this.fx.ring(e, 2.6, 0xff6030); this.onShake(0.35);
      this.sound.crawlerDie(e.x, e.z);
    }
    this.onKill(e);
  }
}
