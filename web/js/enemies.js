// Enemies as 8-angle billboard sprites. They wait where the level puts them until they see or hear you.
import * as THREE from 'three';
import { spriteMesh, setFrame } from './sprites.js';

const TYPES = {
  glitch:  { hp: 3,  r: 0.3,  height: 0.5, speed: 3.5, eye: 0.3, hitY: 0.22, hitR: 0.34 },
  crawler: { hp: 24, r: 0.55, height: 1.0, speed: 2.7, eye: 0.7, hitY: 0.62, hitR: 0.66 }
};
const steer = { x: 0, z: 0, door: null };
const V1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const lerp = (a, b, t) => a + (b - a) * t;
const angLerp = (a, b, k) => { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };
function raySphere(o, d, cx, cy, cz, r) {
  const ox = o.x - cx, oy = o.y - cy, oz = o.z - cz, b = ox * d.x + oy * d.y + oz * d.z, c = ox * ox + oy * oy + oz * oz - r * r, h = b * b - c;
  return h < 0 ? -1 : -b - Math.sqrt(h);
}

export class Enemies {
  constructor({ scene, camera, level, sheets, fx, sound }) {
    Object.assign(this, { scene, camera, level, sheets, fx, sound });
    this.list = []; this.total = 0; this.kills = 0; this.frozen = false;
    this.onHurt = () => {}; this.onShake = () => {}; this.onKill = () => {};
    this.flash = 0;
    const laserMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a, transparent: true, opacity: 0.7, depthWrite: false, fog: false });
    this.laserGeo = new THREE.BoxGeometry(0.02, 0.02, 1).translate(0, 0, 0.5); this.laserMat = laserMat;
  }
  dispose() { for (const e of this.list) { this.scene.remove(e.m); if (e.laser) this.scene.remove(e.laser); } this.list = []; }

  spawnAll(spawns) { for (const s of spawns) this.spawn(s.type, s.x, s.z, s.a); this.total = this.list.length; }
  spawn(type, x, z, a = 0) {
    const T = TYPES[type], sh = this.sheets[type];
    const m = spriteMesh(sh.tex, sh.size, sh.anchor); this.scene.add(m);
    const y = this.level.at(x, z).floor;
    const e = { type, T, sh, m, x, z, y, vx: 0, vz: 0, vy: 0, yaw: Math.PI - a, hp: T.hp, alive: true, awake: false, state: 'idle', st: 0,
      anim: Math.random() * 4, flash: 0, atkCd: 0.6, leapCd: 1 + Math.random() * 1.5, look: Math.random() * 0.3, deathT: 0, stuck: 0, seed: Math.random() * 10 };
    if (type === 'crawler') { e.laser = new THREE.Mesh(this.laserGeo, this.laserMat.clone()); e.laser.visible = false; this.scene.add(e.laser); }
    this.list.push(e);
    return e;
  }
  get alive() { return this.list.filter(e => e.alive); }
  wake(e) { if (e.awake || !e.alive) return; e.awake = true; e.state = 'chase'; this.sound.alert(e.x, e.z, e.type); }
  noise(px, pz) { for (const e of this.list) if (e.alive && !e.awake && this.level.pathDist(e.x, e.z) <= 26) this.wake(e); }

  update(dt, p) {
    const L = this.level;
    L.updateFlow(p.x, p.z);
    if (!this.frozen) for (const e of this.list) {
      if (!e.alive) { if (e.deathT < 1) e.deathT += dt; continue; }
      e.flash = Math.max(0, e.flash - dt);
      if (!e.awake) {
        e.look -= dt;
        if (e.look <= 0) {
          e.look = 0.25;
          const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
          const facing = Math.sin(e.yaw) * dx / (d || 1) + Math.cos(e.yaw) * dz / (d || 1);
          if (d < 30 && (facing > -0.2 || d < 7) && L.sight(e.x, e.y + e.T.eye, e.z, p.x, p.y + 1.5, p.z)) this.wake(e);
        }
        e.anim += dt * 0.5;
        continue;
      }
      e.type === 'glitch' ? this._glitch(e, dt, p) : this._crawler(e, dt, p);
    }
    this._render(p);
  }

  _move(e, dt, k = 9) {                         // velocity integration, collision, gravity
    const L = this.level, ox = e.x, oz = e.z;
    e.x += e.vx * dt; e.z += e.vz * dt;
    L.resolve(e, e.T.r, e.T.height);
    const g = L.groundAt(e.x, e.z, e.T.r, e.y);
    if (g < e.y - 0.01) { e.vy -= 18 * dt; e.y = Math.max(g, e.y + e.vy * dt); } else { e.y = g; e.vy = 0; }
    const want = Math.hypot(e.vx, e.vz) * dt, moved = Math.hypot(e.x - ox, e.z - oz);
    e.stuck = want > 0.01 && moved < want * 0.3 ? e.stuck + dt : 0;
    if (e.stuck > 0.4) { const t = e.vx; e.vx = -e.vz; e.vz = t; e.stuck = 0; }
  }
  _separate(e, s, k = 1.6) {
    for (const o of this.list) {
      if (o === e || !o.alive) continue;
      const ox = e.x - o.x, oz = e.z - o.z, d = Math.hypot(ox, oz), min = e.T.r + o.T.r + 0.1;
      if (d > 1e-4 && d < min) { const f = (min - d) / min * k; s.x += ox / d * f; s.z += oz / d * f; }
    }
  }
  _chase(e, dt, p, speed, accel) {
    const L = this.level;
    L.steer(e.x, e.z, p.x, p.z, e.T.r, steer);
    if (steer.door) L.tryOpenFor(steer.door, e);
    const s = { x: steer.x, z: steer.z };
    if (e.type === 'glitch') { const w = Math.sin(e.anim * 1.6 + e.seed) * 0.45; s.x -= steer.z * w; s.z += steer.x * w; }
    this._separate(e, s);
    const l = Math.hypot(s.x, s.z) || 1, k = Math.min(1, dt * accel);
    e.vx += (s.x / l * speed - e.vx) * k; e.vz += (s.z / l * speed - e.vz) * k;
  }

  _glitch(e, dt, p) {
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), dy = Math.abs(p.y - e.y);
    e.st -= dt; e.atkCd -= dt;
    if (d < 0.85 && dy < 0.9) {
      e.vx *= 0.8; e.vz *= 0.8; e.state = e.atkCd < 0.25 ? 'attack' : 'chase';
      if (e.atkCd <= 0) { e.atkCd = 0.7; this.sound.bite(e.x, e.z); this.onHurt(6, e); }
    } else { e.state = 'chase'; this._chase(e, dt, p, TYPES.glitch.speed * (0.75 + 0.5 * Math.abs(Math.sin(e.anim * 0.8 + e.seed))), 9); }
    this._move(e, dt);
    const sp = Math.hypot(e.vx, e.vz);
    e.yaw = angLerp(e.yaw, d < 1.5 ? Math.atan2(dx, dz) : Math.atan2(e.vx, e.vz), Math.min(1, dt * 10));
    e.anim += dt * (2 + sp * 2.6);
  }

  _crawler(e, dt, p) {
    const L = this.level, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
    e.st -= dt; let face = Math.atan2(dx, dz);
    const damp = k => { const f = Math.max(0, 1 - dt * k); e.vx *= f; e.vz *= f; };
    switch (e.state) {
      case 'chase':
        e.leapCd -= dt; e.atkCd -= dt;
        if (d < 1.9 && Math.abs(p.y - e.y) < 1.2 && e.atkCd <= 0) { e.state = 'strike'; e.st = 0.45; e.hit = false; break; }
        if (e.leapCd <= 0 && d > 3.5 && d < 11 && Math.abs(p.y - e.y) < 1.8 && L.sight(e.x, e.y + 0.7, e.z, p.x, p.y + 1.2, p.z) && L.walkLine(e.x, e.z, p.x, p.z, 0.3)) {
          e.state = 'aim'; e.st = 0.75; this.sound.charge(e.x, e.z); break;
        }
        if (d > 2.3) { this._chase(e, dt, p, TYPES.crawler.speed, 4); if (d > 4) face = Math.atan2(e.vx, e.vz); } else damp(6);
        this._move(e, dt);
        break;
      case 'aim':
        damp(12); this._move(e, dt);
        if (e.st <= 0) {
          let tx = p.x + p.vx * 0.2, tz = p.z + p.vz * 0.2;
          if (L.at(tx, tz).k === 0) { tx = p.x; tz = p.z; }
          Object.assign(e, { fx0: e.x, fz0: e.z, fy0: e.y, fx1: tx, fz1: tz, fy1: L.at(tx, tz).floor, dist: Math.hypot(tx - e.x, tz - e.z), state: 'leap' });
          e.dur = Math.min(0.8, Math.max(0.42, e.dist / 11)); e.st = e.dur;
        }
        break;
      case 'leap': {
        const u = 1 - Math.max(0, e.st) / e.dur;
        e.x = lerp(e.fx0, e.fx1, u); e.z = lerp(e.fz0, e.fz1, u); e.vx = e.vz = 0;
        e.y = lerp(e.fy0, e.fy1, u) + Math.sin(Math.PI * u) * (0.9 + e.dist * 0.08);
        face = Math.atan2(e.fx1 - e.fx0, e.fz1 - e.fz0);
        if (e.st <= 0) {
          L.resolve(e, e.T.r, e.T.height); e.y = L.groundAt(e.x, e.z, e.T.r, e.y + 2);
          this.fx.ring(e.x, e.y, e.z, 3.4); this.fx.sparks(V1.set(e.x, e.y + 0.05, e.z), UP, 30, 0xff6040, 4.5, 0.5);
          this.sound.land(e.x, e.z);
          const pd = Math.hypot(p.x - e.x, p.z - e.z);
          if (pd < 2.0 && Math.abs(p.y - e.y) < 1.2) this.onHurt(22, e);
          this.onShake(Math.max(0, 0.5 - pd * 0.04));
          e.state = 'recover'; e.st = 0.8;
        }
        break;
      }
      case 'recover': damp(10); this._move(e, dt); if (e.st <= 0) { e.state = 'chase'; e.leapCd = 2.4 + Math.random() * 2.4; } break;
      case 'strike':
        damp(10); this._move(e, dt);
        if (!e.hit && e.st < 0.22) { e.hit = true; if (d < 2.1 && Math.abs(p.y - e.y) < 1.2) this.onHurt(11, e); }
        if (e.st <= 0) { e.state = 'chase'; e.atkCd = 0.9; }
        break;
    }
    e.yaw = angLerp(e.yaw, face, Math.min(1, dt * (e.state === 'aim' ? 10 : 5)));
    e.anim += dt * (1.5 + Math.hypot(e.vx, e.vz) * 2.2);
    // aim laser: a hard red line on you before the leap
    const on = e.state === 'aim';
    e.laser.visible = on;
    if (on) {
      const ex = e.x + Math.sin(e.yaw) * 0.35, ey = e.y + 0.5, ez = e.z + Math.cos(e.yaw) * 0.35, ty = p.y + 1.2;
      const ddx = p.x - ex, ddy = ty - ey, ddz = p.z - ez, len = Math.hypot(ddx, ddy, ddz);
      e.laser.position.set(ex, ey, ez); e.laser.lookAt(p.x, ty, p.z); e.laser.scale.z = len;
      e.laser.material.opacity = 0.55 + Math.random() * 0.4;
    }
  }

  _render(p) {
    const cam = this.camera.position, glow = 1 + this.flash;
    for (const e of this.list) {
      const m = e.m; m.position.set(e.x, e.y, e.z);
      const view = Math.atan2(cam.x - e.x, cam.z - e.z); m.rotation.y = view;
      const rows = e.sh.rows; let row, col;
      if (!e.alive) { const f = Math.min(3, Math.floor(e.deathT / 0.11)); row = e.sh.index.die[f]; col = 0; }
      else {
        let rel = view - e.yaw; rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        col = Math.round(rel / (Math.PI / 4)) % 8;
        if (e.type === 'glitch') row = e.state === 'attack' ? e.sh.index.attack[(e.anim * 2 | 0) % 2] : e.sh.index.walk[Math.floor(e.anim) % 4];
        else row = e.state === 'aim' ? e.sh.index.aim[0] : e.state === 'leap' ? e.sh.index.leap[0] : e.state === 'strike' ? e.sh.index.strike[0] : e.sh.index.walk[Math.floor(e.anim) % 4];
      }
      setFrame(m, 8, rows, col, row);
      const l = this.level.spriteLight(e.x, e.z) * glow * (e.flash > 0 ? 2.6 : 1);
      m.material.color.setScalar(l);
    }
  }

  hitTest(o, d, maxT) {
    let best = maxT, hit = null;
    for (const e of this.list) {
      if (!e.alive) continue;
      const t = raySphere(o, d, e.x, e.y + e.T.hitY, e.z, e.T.hitR);
      if (t > 0 && t < best) { best = t; hit = e; }
    }
    return hit ? { e: hit, t: best } : null;
  }
  center(e, out) { return out.set(e.x, e.y + e.T.hitY, e.z); }
  damage(e, amt, dir) {
    if (!e.alive) return false;
    e.hp -= amt; e.flash = 0.08; this.wake(e);
    if (e.type === 'glitch') { e.vx += dir.x * 2.5; e.vz += dir.z * 2.5; }
    if (e.hp <= 0) { this.kill(e); return true; }
    this.sound.hit(e.x, e.z);
    return false;
  }
  kill(e) {
    e.alive = false; e.deathT = 0; this.kills++;
    if (e.laser) e.laser.visible = false;
    const c = this.center(e, V1);
    if (e.type === 'glitch') {
      this.fx.burst(c, e.y, 10, [0xdfe5ee, 0x1d2a38, 0x3fd0e4], 0.8); this.fx.sparks(c, UP, 22, 0x3fd0e4, 3.5, 0.45);
      this.sound.glitchDie(e.x, e.z);
    } else {
      this.fx.burst(c, e.y, 26, [0x23272e, 0xdfe5ee, 0x5a1218, 0xdc2b2b], 1.5); this.fx.sparks(c, UP, 50, 0xff6040, 5, 0.6);
      this.fx.ring(e.x, e.y, e.z, 2.6); this.onShake(0.3); this.sound.crawlerDie(e.x, e.z);
    }
    this.onKill(e);
  }
}
