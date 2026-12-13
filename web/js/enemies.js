// Enemies as 8-angle billboard sprites. They wait where the level puts them until they see or hear you.
import * as THREE from 'three';
import { spriteMesh, setFrame } from './sprites.js';
import { P } from './palette.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const GONE = 0.5;                                // seconds after death that a bug's sprite disappears
const TYPES = {
  glitch:  { hp: 3,  r: 0.3,  height: 0.5, speed: 3.5, eye: 0.3, hitY: 0.22, hitR: 0.34 },
  crawler: { hp: 24, r: 0.55, height: 1.0, speed: 2.7, eye: 0.7, hitY: 0.62, hitR: 0.66 },
  popup:   { hp: 5,  r: 0.35, height: 1.8, speed: 0,   eye: 1.4, hitY: 1.38, hitR: 0.5, sink: 1.85 },
  // Memory Leak: these are its sizes when it is new (k = 0); LEAK below says what it grows to (k = 1)
  leak:    { hp: 8,  r: 0.26, height: 0.5, speed: 2.4, eye: 0.35, hitY: 0.24, hitR: 0.34 },
  // Race Condition: always a pair of twins. Kill one and the other has a short window to die too,
  // or the first reboots at full health. They hover (the sprite carries the height) and fire packets.
  race:    { hp: 9,  r: 0.3,  height: 1.5, speed: 4.4, eye: 1.0, hitY: 0.95, hitR: 0.4 },
  // the Code Breaker (Level 5): big, slow and tough. His HP is set by difficulty (BOSS.hp); this one is Regular's.
  boss:    { hp: 450, r: 0.8, height: 3.0, speed: 2.4, eye: 2.75, hitY: 1.85, hitR: 1.1 }
};
// The Code Breaker's numbers, [decaf, regular, espresso] where there are three. He sleeps on his dais until you're in
// the arena (and shrugs off anything before that). Two attacks: a cleaver swing up close with a clear wind-up, and a
// hook thrown at range that you can sidestep. At half health he gets angry: he moves and recovers faster and adds a
// floor slam whose shockwave hurts everyone within slamR. That's the only change.
const BOSS = { hp: [300, 450, 650],              // 12-12: halved from 600 / 900 / 1250 (Charles: too much health even on Decaf)
  rage: 1.45, reach: 2.9, wind: [0.85, 0.75, 0.65], cleave: [16, 24, 32],
  hook: { speed: 12, dmg: [8, 12, 16], life: 3.5 }, slamR: 6.5, slam: [18, 26, 34], die: 0.45, gone: 2.3 };
const LEAK = { hp: 40, r: 0.62, height: 1.1, speed: 1.4, eye: 0.85, hitY: 0.62, hitR: 0.8, s0: 0.55, s1: 1.4, grow: [55, 42, 32] };
const BOLT = { speed: 9.5, dmg: 9, life: 5 };
const GLOB = { speed: 8, g: 14, life: 4 };
const RACE = { window: [4, 3, 2.2], radius: [7, 6.5, 6], spread: 0.12, dash: 9.5 };
const PACKET = { speed: 15, dmg: 4, life: 3 };
// PACE scales how fast every bug moves: walking and chasing, the twins' dash and the Crawler's leap
// (12-12: 0.65 of the original speeds; projectiles are unchanged).
export const PACE = 0.65;
for (const T of [...Object.values(TYPES), LEAK]) T.speed *= PACE;
RACE.dash *= PACE;
// tiny pixel textures for the Pop-up's floor hatch and its error bolt
function pixTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function hatchTex() {
  return pixTex(32, 32, g => {
    for (let j = 0; j < 32; j++) for (let i = 0; i < 32; i++) { const edge = i < 3 || j < 3 || i > 28 || j > 28; box(g, i, j, 1, 1, edge ? (((i + j) % 6) < 3 ? P.y3 : P.k1) : P.k4); }
    box(g, 3, 3, 26, 1, P.k6); box(g, 3, 3, 1, 26, P.k6); box(g, 3, 28, 26, 1, P.k2); box(g, 28, 3, 1, 26, P.k2);
    box(g, 15, 4, 2, 24, P.k1); box(g, 4, 15, 24, 2, P.k1);
    for (const [x, y] of [[7, 7], [23, 7], [7, 23], [23, 23]]) box(g, x, y, 2, 2, P.k8);
  });
}
function boltTex() {
  return pixTex(12, 12, g => {
    box(g, 0, 0, 12, 12, P.r3); box(g, 0, 0, 12, 1, P.r5); box(g, 0, 0, 1, 12, P.r5); box(g, 0, 11, 12, 1, P.r1); box(g, 11, 0, 1, 12, P.r1);
    for (let i = 0; i < 6; i++) { box(g, 3 + i, 3 + i, 1, 1, P.w1); box(g, 8 - i, 3 + i, 1, 1, P.w1); }
  });
}
function packetTex(c0, c1) {                 // a Race Condition's packet: a little framed block of bits
  return pixTex(10, 10, g => {
    box(g, 0, 0, 10, 10, c0); box(g, 1, 1, 8, 8, P.k1);
    for (let j = 2; j < 8; j += 2) for (let i = 2; i < 8; i++) if ((i * 7 + j * 3) % 5 < 3) box(g, i, j, 1, 1, c1);
  });
}
function hookTex() {                           // the Code Breaker's thrown hook: a chrome S hook trailing two links
  return pixTex(16, 16, g => {
    const px = (x, y, c) => box(g, x, y, 1, 1, c);
    for (let a = 0; a < 15; a++) { const t = a / 14 * Math.PI; px(Math.round(8 + Math.cos(t) * 4), Math.round(5 - Math.sin(t) * 3), a < 7 ? P.k12 : P.k9); px(Math.round(8 - Math.cos(t) * 4), Math.round(10 + Math.sin(t) * 3), a < 7 ? P.k10 : P.k12); }
    box(g, 4, 5, 1, 5, P.k11); box(g, 12, 10, 1, 3, P.k8); px(12, 3, P.w1); px(4, 13, P.r4);
    box(g, 7, 0, 2, 1, P.k8); box(g, 8, 1, 1, 1, P.k10);
  });
}
function globTex() {                           // a Memory Leak's glob: a green blob with a highlight
  return pixTex(12, 12, g => {
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const d = Math.hypot(i - 5.5, j - 6); if (d < 5.6) box(g, i, j, 1, 1, d > 4.6 ? P.g2 : j < 5 ? P.g4 : P.g3); }
    box(g, 3, 3, 3, 2, P.g5); box(g, 4, 2, 1, 1, P.w1); box(g, 7, 8, 2, 1, P.g1);
  });
}
const steer = { x: 0, z: 0, door: null };
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), NRM = new THREE.Vector3();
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
    this.bolts = []; this.boltGeo = new THREE.PlaneGeometry(0.3, 0.3); this.boltMat = null; this.globMat = null; this.hatches = null; this.hatchTex = null;
    this.packetMats = {}; this.pairs = []; this.tetherGeo = new THREE.BoxGeometry(0.025, 0.025, 1).translate(0, 0, 0.5);
    this.onRaceDown = () => {}; this.onBossRage = () => {}; this.boss = null; this.hookMat = null; this.gore = false;
  }
  dispose() {
    for (const e of this.list) { this.scene.remove(e.m); if (e.laser) this.scene.remove(e.laser); if (e.hatch) this.scene.remove(e.hatch); }
    for (const b of this.bolts) this.scene.remove(b.m);
    for (const pr of this.pairs) this.scene.remove(pr.tether);
    if (this.hatches) this.scene.remove(this.hatches);
    this.list = []; this.bolts = []; this.pairs = [];
  }

  spawnAll(spawns) {
    const hatches = [];                            // the level's Pop-up hatches never move: one merged mesh
    for (const s of spawns) s.type === 'race' ? this.spawnPair(s.x, s.z, s.a) : this.spawn(s.type, s.x, s.z, s.a, hatches);
    if (hatches.length) {
      const geo = mergeGeometries(hatches, false);
      this.hatches = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: this._hatchMap(), vertexColors: true })); this.scene.add(this.hatches);
    }
    this.total = this.list.length;
  }
  _hatchMap() { return this.hatchTex || (this.hatchTex = hatchTex()); }
  // a Race Condition: two twins side by side (cyan and amber), joined by a flickering tether
  spawnPair(x, z, a = 0) {
    const L = this.level, ox = Math.cos(a) * 0.7, oz = -Math.sin(a) * 0.7;
    const ok = (px, pz) => L.at(px, pz).k !== 0;
    const [ax, az, bx, bz] = ok(x - ox, z - oz) && ok(x + ox, z + oz) ? [x - ox, z - oz, x + ox, z + oz] : [x - 0.2, z, x + 0.2, z];
    const pr = { dir: Math.random() < 0.5 ? -1 : 1, flipT: 2 + Math.random() * 3, tether: new THREE.Mesh(this.tetherGeo, new THREE.MeshBasicMaterial({ color: 0xdff8ff, transparent: true, opacity: 0.5, depthWrite: false, fog: false })) };
    pr.tether.visible = false; this.scene.add(pr.tether);
    const A = this.spawn('race', ax, az, a, null, 'raceA'), B = this.spawn('race', bx, bz, a, null, 'raceB');
    A.twin = 0; B.twin = 1; A.mate = B; B.mate = A; A.pair = B.pair = pr; pr.a = A; pr.b = B;
    this.pairs.push(pr);
    return pr;
  }
  spawn(type, x, z, a = 0, hatches = null, sheet = null) {
    const T = TYPES[type], sh = this.sheets[sheet || type];
    const m = spriteMesh(sh.tex, sh.size, sh.anchor); this.scene.add(m);
    const y = this.level.at(x, z).floor;
    const e = { type, T, sh, m, x, z, y, vx: 0, vz: 0, vy: 0, yaw: Math.PI - a, hp: T.hp, alive: true, awake: false, state: 'idle', st: 0,
      anim: Math.random() * 4, flash: 0, atkCd: 0.6, leapCd: 1 + Math.random() * 1.5, look: Math.random() * 0.3, deathT: 0, stuck: 0, seed: Math.random() * 10 };
    if (type === 'crawler') { e.laser = new THREE.Mesh(this.laserGeo, this.laserMat.clone()); e.laser.visible = false; this.scene.add(e.laser); }
    if (type === 'leak') { e.T = { ...T }; e.k = 0; e.maxHp = T.hp; e.spitCd = 1.5 + Math.random() * 2; this._grow(e, 0); }
    if (type === 'race') { e.down = false; e.downT = 0; e.fireCd = 0.8 + Math.random() * 1.2; e.dashCd = 1 + Math.random() * 2; e.dashT = 0; e.dx = 0; e.dz = 0; }
    if (type === 'boss') { e.maxHp = e.hp = BOSS.hp[this.level.diff]; e.state = 'dormant'; e.rage = false; e.atkCd = 0.8; e.throwCd = 2.2; e.slamCd = 2.5; e.stepT = 0; e.fxN = 0; this.boss = e; }
    if (type === 'popup') {                        // hides under a floor hatch until it pops up
      e.rise = 0; e.state = 'down'; e.cd = 0.3 + Math.random() * 0.8; e.hy = T.hitY - T.sink; m.visible = false;
      const hg = new THREE.PlaneGeometry(0.9, 0.9).rotateX(-Math.PI / 2).translate(x, y + 0.012, z), l = this.level.spriteLight(x, z) * 1.1;
      hg.setAttribute('color', new THREE.Float32BufferAttribute(new Array(hg.attributes.position.count * 3).fill(l), 3));
      if (hatches) hatches.push(hg);
      else { e.hatch = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ map: this._hatchMap(), vertexColors: true })); this.scene.add(e.hatch); }
    }
    this.list.push(e);
    return e;
  }
  get alive() { return this.list.filter(e => e.alive); }
  wake(e) {
    if (e.awake || !e.alive || e.type === 'boss') return; e.awake = true;      // (the boss wakes only from wakeBoss())
    if (e.type !== 'popup') e.state = e.type === 'race' ? 'fly' : 'chase';
    if (e.type === 'race') { if (e.twin === 0) this.sound.alert(e.x, e.z, 'race'); this.wake(e.mate); return; }
    this.sound.alert(e.x, e.z, e.type);
  }
  // a Memory Leak at growth k (0..1): bigger, slower, tougher; growing heals it by the same amount its maximum rises
  _grow(e, k) {
    const T = TYPES.leak, L = LEAK; e.k = Math.min(1, k);
    for (const key of ['r', 'height', 'speed', 'eye', 'hitY', 'hitR']) e.T[key] = lerp(T[key], L[key], e.k);
    const max = lerp(T.hp, L.hp, e.k); e.hp += max - e.maxHp; e.maxHp = max;
    e.m.scale.setScalar(lerp(L.s0, L.s1, e.k));
  }
  noise(px, pz) { for (const e of this.list) if (e.alive && !e.awake && this.level.pathDist(e.x, e.z) <= 26) this.wake(e); }
  // you're in his arena: he roars and comes for you
  wakeBoss() {
    const e = this.boss; if (!e || !e.alive || e.awake) return;
    e.awake = true; e.state = 'roar'; e.st = 1.6; this.sound.bossRoar(e.x, e.z, false); this.onShake(0.3);
  }

  update(dt, p) {
    const L = this.level;
    L.updateFlow(p.x, p.z);
    if (!this.frozen) for (const e of this.list) {
      if (!e.alive) { if (e.deathT < 3) e.deathT += dt; if (e.type === 'boss') this._bossDying(e); continue; }
      e.flash = Math.max(0, e.flash - dt);
      if (!e.awake && e.type === 'boss') { e.anim += dt * 0.3; continue; }
      if (!e.awake) {
        e.look -= dt;
        if (e.look <= 0) {
          e.look = 0.25;
          const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
          const facing = Math.sin(e.yaw) * dx / (d || 1) + Math.cos(e.yaw) * dz / (d || 1);
          if (d < 30 && (facing > -0.2 || d < 7 || e.type === 'popup') && L.sight(e.x, e.y + e.T.eye, e.z, p.x, p.y + 1.5, p.z)) this.wake(e);
        }
        e.anim += dt * 0.5;
        continue;
      }
      if (e.type === 'glitch') this._glitch(e, dt, p); else if (e.type === 'crawler') this._crawler(e, dt, p); else if (e.type === 'leak') this._leak(e, dt, p);
      else if (e.type === 'race') this._race(e, dt, p); else if (e.type === 'boss') this._boss(e, dt, p); else this._popup(e, dt, p);
    }
    if (!this.frozen) this._bolts(dt, p);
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
      if (o === e || !o.alive || o.down) continue;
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
          e.dur = Math.min(0.8, Math.max(0.42, e.dist / 11)) / PACE; e.st = e.dur;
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

  // Pop-up: down (hidden, can't be hit) -> rise -> aim (title bar goes red) -> fire -> hold -> sink -> down
  _popup(e, dt, p) {
    const T = e.T, L = this.level, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
    e.st -= dt;
    switch (e.state) {
      case 'down':
        e.rise = Math.max(0, e.rise - dt / 0.3); e.cd -= dt; e.look -= dt;
        if (e.cd <= 0 && e.look <= 0) {
          e.look = 0.2;
          if (d > 1.2 && d < 28 && L.sight(e.x, e.y + T.eye, e.z, p.x, p.y + 1.4, p.z)) { e.state = 'rise'; this.sound.popRise(e.x, e.z); }
        }
        break;
      case 'rise': e.rise = Math.min(1, e.rise + dt / 0.28); if (e.rise >= 1) { e.state = 'aim'; e.st = 0.55; this.sound.popAim(e.x, e.z); } break;
      case 'aim': if (e.st <= 0) { this._fireBolt(e, p); e.state = 'fire'; e.st = 0.16; } break;
      case 'fire': if (e.st <= 0) { e.state = 'hold'; e.st = 0.45; } break;
      case 'hold': if (e.st <= 0) e.state = 'sink'; break;
      case 'sink': e.rise = Math.max(0, e.rise - dt / 0.3); if (e.rise <= 0) { e.state = 'down'; e.cd = 1.1 + Math.random() * 1.3; } break;
    }
    if (e.state !== 'down') e.yaw = angLerp(e.yaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
    e.hy = T.hitY - (1 - e.rise) * T.sink;
  }
  // Memory Leak: oozes after you (slower as it grows), lobs globs of leaked memory, engulfs you up close
  _leak(e, dt, p) {
    const L = this.level, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), dy = Math.abs(p.y - e.y);
    e.st -= dt; e.atkCd -= dt; e.spitCd -= dt;
    if (e.k < 1) this._grow(e, e.k + dt / LEAK.grow[L.diff]);
    const reach = e.T.r + 0.55;
    switch (e.state) {
      case 'chase':
        if (d < reach && dy < 1.0 && e.atkCd <= 0) { e.state = 'attack'; e.st = 0.5; e.hit = false; break; }
        if (e.spitCd <= 0 && d > 3.5 && d < 15 && L.sight(e.x, e.y + e.T.eye, e.z, p.x, p.y + 1.3, p.z)) { e.state = 'spit'; e.st = 0.45; this.sound.leakSpit(e.x, e.z); break; }
        if (d > reach * 0.8) this._chase(e, dt, p, e.T.speed * (0.65 + 0.6 * Math.max(0, Math.sin(e.anim * 1.6 + e.seed))), 5);
        else { e.vx *= 0.8; e.vz *= 0.8; }
        this._move(e, dt);
        break;
      case 'attack':                            // rears up, then slams down on you
        e.vx *= 0.85; e.vz *= 0.85; this._move(e, dt);
        if (!e.hit && e.st < 0.22) { e.hit = true; this.sound.leakHit(e.x, e.z); if (d < reach + 0.25 && dy < 1.0) this.onHurt(Math.round(lerp(5, 14, e.k)), e); }
        if (e.st <= 0) { e.state = 'chase'; e.atkCd = 0.55; }
        break;
      case 'spit':
        e.vx *= 0.8; e.vz *= 0.8; this._move(e, dt);
        if (e.st <= 0) { this._lob(e, p); e.state = 'chase'; e.spitCd = 2.6 + Math.random() * 1.8; }
        break;
    }
    e.yaw = angLerp(e.yaw, d < 4 || e.state !== 'chase' ? Math.atan2(dx, dz) : Math.atan2(e.vx, e.vz), Math.min(1, dt * 6));
    e.anim += dt * (1.6 + Math.hypot(e.vx, e.vz) * 1.4);
  }
  // Race Condition: the twins circle you together at range, dash sideways, and take turns firing packets.
  // A downed twin lies sparking on the floor until its window runs out, then reboots at full health.
  _race(e, dt, p) {
    const L = this.level, T = e.T, m = e.mate, pr = e.pair;
    const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz);
    if (e.down) {
      const f = Math.max(0, 1 - dt * 6); e.vx *= f; e.vz *= f; this._move(e, dt);
      e.downT -= dt; e.anim += dt * 3;
      if (e.downT <= 0) this._reboot(e);
      return;
    }
    e.st -= dt; e.fireCd -= dt; e.dashCd -= dt;
    if (e.twin === 0 || !m.alive || m.down) { pr.flipT -= dt; if (pr.flipT <= 0) { pr.dir = -pr.dir; pr.flipT = 2.5 + Math.random() * 3; } }
    const see = L.sight(e.x, e.y + T.eye, e.z, p.x, p.y + 1.4, p.z);
    if (e.state === 'aim') {
      const f = Math.max(0, 1 - dt * 8); e.vx *= f; e.vz *= f;
      if (e.st <= 0) { if (see) this._firePacket(e, p); e.state = 'fly'; e.fireCd = 1.7 + Math.random() * 1.2; if (m.alive && !m.down) m.fireCd = Math.max(m.fireCd, 0.55); }
    } else if (e.dashT > 0) {
      e.dashT -= dt; e.vx = e.dx * RACE.dash; e.vz = e.dz * RACE.dash;
    } else {
      // where to be: on a ring around you, a little ahead of where the pair is now, each twin to its own side
      const R = RACE.radius[L.diff], two = m.alive && !m.down;
      const mx = two ? (e.x + m.x) / 2 : e.x, mz = two ? (e.z + m.z) / 2 : e.z;
      const ang = Math.atan2(mx - p.x, mz - p.z) + pr.dir * 0.7 + (e.twin ? RACE.spread : -RACE.spread);
      const gx = p.x + Math.sin(ang) * R, gz = p.z + Math.cos(ang) * R;
      if (!see || d > R + 5) this._chase(e, dt, p, T.speed, 6);
      else if (L.at(gx, gz).k !== 0 && L.walkLine(e.x, e.z, gx, gz, T.r)) {
        const s = { x: gx - e.x, z: gz - e.z }, l = Math.hypot(s.x, s.z) || 1, sp = T.speed * Math.min(1, l / 1.5);
        s.x /= l; s.z /= l; this._separate(e, s, 0.8);
        const k = Math.min(1, dt * 6); e.vx += (s.x * sp - e.vx) * k; e.vz += (s.z * sp - e.vz) * k;
      } else {                                   // the ring is blocked here: go round the other way, and hold your range
        if (e.twin === 0 && pr.flipT > 1.2) pr.flipT = 0.4;
        if (d < R * 0.6) { const k = Math.min(1, dt * 5); e.vx += (-dx / d * T.speed - e.vx) * k; e.vz += (-dz / d * T.speed - e.vz) * k; }
        else this._chase(e, dt, p, T.speed * 0.7, 5);
      }
      if (see && d < 24 && e.fireCd <= 0) { e.state = 'aim'; e.st = 0.35; this.sound.raceAim(e.x, e.z); }
      else if (see && e.dashCd <= 0 && d < 16) {    // a sideways dash: the race is on
        const sd = Math.random() < 0.5 ? -1 : 1; e.dx = -dz / (d || 1) * sd; e.dz = dx / (d || 1) * sd;
        if (L.walkLine(e.x, e.z, e.x + e.dx * 2.6, e.z + e.dz * 2.6, T.r)) { e.dashT = 0.28; this.sound.raceDash(e.x, e.z); }
        e.dashCd = 1.8 + Math.random() * 2.4;
      }
    }
    this._move(e, dt);
    e.yaw = angLerp(e.yaw, Math.atan2(dx, dz), Math.min(1, dt * 8));
    e.anim += dt * (3 + Math.hypot(e.vx, e.vz) * 0.6);
  }
  // The Code Breaker: chase -> (close) wind-up -> cleaver swing -> recover, or (at range) wind-up -> thrown hook.
  // Angry (half health and below): faster, quicker to recover, and a floor slam with a shockwave when you're near.
  _boss(e, dt, p) {
    const L = this.level, D = L.diff, dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz), dy = Math.abs(p.y - e.y);
    e.st -= dt; e.atkCd -= dt; e.throwCd -= dt; e.slamCd -= dt;
    const fast = e.rage ? BOSS.rage : 1, damp = k => { const f = Math.max(0, 1 - dt * k); e.vx *= f; e.vz *= f; };
    if (!e.rage && e.hp <= e.maxHp / 2 && e.state === 'chase') {
      e.rage = true; e.state = 'roar'; e.st = 1.3; this.sound.bossRoar(e.x, e.z, true); this.onShake(0.4); this.onBossRage(e);
    }
    switch (e.state) {
      case 'roar': damp(8); this._move(e, dt); if (e.st <= 0) e.state = 'chase'; break;
      case 'chase': {
        const see = L.sight(e.x, e.y + e.T.eye, e.z, p.x, p.y + 1.4, p.z);
        if (d < BOSS.reach && dy < 1.6 && e.atkCd <= 0) { e.state = 'windup'; e.st = e.rage ? 0.5 : BOSS.wind[D]; this.sound.bossWind(e.x, e.z); break; }
        if (e.rage && d < BOSS.slamR * 0.85 && e.slamCd <= 0 && see) { e.state = 'slamWind'; e.st = 0.9; this.sound.bossSlamWind(e.x, e.z); break; }
        if (d > 5 && d < 24 && see && e.throwCd <= 0) { e.state = 'throwWind'; e.st = e.rage ? 0.45 : 0.6; this.sound.bossThrowWind(e.x, e.z); break; }
        if (d > 1.9) this._chase(e, dt, p, e.T.speed * fast, 3); else damp(8);
        this._move(e, dt);
        const sp = Math.hypot(e.vx, e.vz);
        e.stepT -= dt * sp / (e.T.speed || 1);
        if (e.stepT <= 0 && sp > 0.3) { e.stepT = 0.62; this.sound.bossStep(e.x, e.z); this.onShake(Math.max(0, 0.1 - d * 0.006)); }
        break;
      }
      case 'windup': damp(10); this._move(e, dt); if (e.st <= 0) { e.state = 'swing'; e.st = 0.28; e.hit = false; this.sound.bossSwing(e.x, e.z); } break;
      case 'swing':
        damp(10); this._move(e, dt);
        if (!e.hit && e.st < 0.2) {
          e.hit = true;
          const fwd = (Math.sin(e.yaw) * dx + Math.cos(e.yaw) * dz) / (d || 1);
          if (d < BOSS.reach + 0.3 && dy < 1.6 && fwd > 0.2) { this.onHurt(BOSS.cleave[D], e); this.sound.bossCleave(e.x, e.z); this.onShake(0.25); }
        }
        if (e.st <= 0) { e.state = 'recover'; e.st = e.rage ? 0.4 : 0.65; }
        break;
      case 'recover': damp(8); this._move(e, dt); if (e.st <= 0) { e.state = 'chase'; e.atkCd = e.rage ? 0.7 : 1.1; } break;
      case 'throwWind': damp(10); this._move(e, dt); if (e.st <= 0) { this._throwHook(e, p); e.state = 'throw'; e.st = 0.35; } break;
      case 'throw': damp(10); this._move(e, dt); if (e.st <= 0) { e.state = 'chase'; e.throwCd = e.rage ? 1.8 + Math.random() : 2.6 + Math.random() * 1.4; } break;
      case 'slamWind': damp(12); this._move(e, dt); if (e.st <= 0) { this._slam(e, p); e.state = 'slam'; e.st = 0.75; } break;
      case 'slam': damp(12); this._move(e, dt); if (e.st <= 0) { e.state = 'chase'; e.slamCd = 4.5 + Math.random() * 2.5; e.atkCd = Math.max(e.atkCd, 0.4); } break;
    }
    e.yaw = angLerp(e.yaw, Math.atan2(dx, dz), Math.min(1, dt * (e.state === 'chase' || e.state === 'roar' ? 4 : 6)));
    e.anim += dt * (1.0 + Math.hypot(e.vx, e.vz) * 1.4);
  }
  _throwHook(e, p) {                             // from his left hand, straight at where you are now: step aside
    const b = this._shot('hook'), fx = Math.sin(e.yaw), fz = Math.cos(e.yaw), rx = Math.cos(e.yaw), rz = -Math.sin(e.yaw);
    b.pos.set(e.x + fx * 0.8 + rx * 0.55, e.y + 2.15, e.z + fz * 0.8 + rz * 0.55);
    b.vel.set(p.x - b.pos.x, p.y + 1.2 - b.pos.y, p.z - b.pos.z).normalize().multiplyScalar(BOSS.hook.speed);
    b.g = 0; b.dmg = BOSS.hook.dmg[this.level.diff]; b.life = BOSS.hook.life; b.color = 0xc9cfd6; b.m.scale.setScalar(1.6); b.m.position.copy(b.pos);
    this.sound.bossThrow(e.x, e.z);
  }
  _slam(e, p) {                                  // both fists down: a shockwave along the floor, worse the closer you are
    const d = Math.hypot(p.x - e.x, p.z - e.z), R = BOSS.slamR, D = this.level.diff;
    this.fx.ring(e.x, e.y, e.z, R); this.fx.sparks(V1.set(e.x, e.y + 0.1, e.z), UP, 60, 0xff6040, 6, 0.6);
    this.fx.burst(V1.set(e.x, e.y + 0.3, e.z), e.y, 18, [0x2d323a, 0x4a515c, 0x22262d, 0x8a939f], 1.2);
    this.sound.bossSlam(e.x, e.z); this.onShake(Math.max(0.15, 0.7 - d * 0.04));
    if (d < R && Math.abs(p.y - e.y) < 1.2) this.onHurt(Math.round(lerp(BOSS.slam[D], BOSS.slam[D] * 0.35, d / R)), e);
  }
  // he drops: the picture collapses to a line, then a dot; he topples, then falls apart (no corpse)
  _bossDying(e) {
    const T = [0.3, 0.75, 1.2, 1.6, 2.15];
    while (e.fxN < T.length && e.deathT >= T[e.fxN]) {
      const i = e.fxN++, c = V1.set(e.x, e.y + (i < 2 ? 2.4 : 1.0), e.z);
      if (i < T.length - 1) { this.fx.sparks(c, UP, 40, i & 1 ? 0xffffff : 0xff3a2a, 4, 0.5); this.sound.bossCrackle(e.x, e.z); if (i === 2) { this.onShake(0.35); this.sound.land(e.x, e.z); } }
      else {
        this.fx.burst(V1.set(e.x, e.y + 0.6, e.z), e.y, 40, this.gore ? [0x6a0c10, 0xa3262a, 0x23272e, 0xa39c8c] : [0x23272e, 0xa39c8c, 0xb3a98f, 0x8a939f], 1.6);
        this.fx.sparks(V1, UP, 80, this.gore ? 0xa3262a : 0xff6040, 6, 0.7); this.fx.ring(e.x, e.y, e.z, 3.5); this.onShake(0.5); this.sound.crawlerDie(e.x, e.z);
      }
    }
  }
  _down(e) {
    e.down = true; e.downT = RACE.window[this.level.diff]; e.state = 'down'; e.flash = 0; e.dashT = 0; e.vx *= 0.3; e.vz *= 0.3;
    this.fx.sparks(this.center(e, V1), UP, 18, e.twin ? 0xffb040 : 0x3fd0e4, 3, 0.4); this.sound.raceDown(e.x, e.z);
    e.hy = 0.3;                                    // it lies on the floor now
    this.onRaceDown(e);
  }
  _reboot(e) {
    e.down = false; e.hp = e.T.hp; e.state = 'fly'; e.flash = 0.25; e.fireCd = 0.6; e.hy = undefined;
    this.fx.sparks(V1.set(e.x, e.y + 0.4, e.z), UP, 26, e.twin ? 0xffb040 : 0x3fd0e4, 4, 0.5); this.fx.ring(e.x, e.y, e.z, 1.6);
    this.sound.raceReboot(e.x, e.z);
  }
  _firePacket(e, p) {
    const kind = e.twin ? 'packetB' : 'packetA', b = this._shot(kind), fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    b.pos.set(e.x + fx * 0.35, e.y + 0.95, e.z + fz * 0.35);
    b.vel.set(p.x + p.vx * 0.15 - b.pos.x, p.y + 1.25 - b.pos.y, p.z + p.vz * 0.15 - b.pos.z).normalize().multiplyScalar(PACKET.speed);
    b.g = 0; b.dmg = PACKET.dmg; b.life = PACKET.life; b.color = e.twin ? 0xffb040 : 0x3fd0e4; b.m.scale.setScalar(0.8); b.m.position.copy(b.pos);
    this.sound.raceFire(e.x, e.z, e.twin);
  }
  // projectiles: a pool of camera-facing quads. Error bolts fly straight; globs arc under gravity.
  _shot(kind) {
    if (kind === 'bolt' && !this.boltMat) this.boltMat = new THREE.MeshBasicMaterial({ map: boltTex(), fog: false });
    if (kind === 'glob' && !this.globMat) this.globMat = new THREE.MeshBasicMaterial({ map: globTex(), fog: false, alphaTest: 0.5 });
    if (kind.startsWith('packet') && !this.packetMats[kind]) this.packetMats[kind] = new THREE.MeshBasicMaterial({ map: kind === 'packetA' ? packetTex(P.c3, P.w1) : packetTex(P.y4, P.w0), fog: false });
    if (kind === 'hook' && !this.hookMat) this.hookMat = new THREE.MeshBasicMaterial({ map: hookTex(), fog: false, alphaTest: 0.5 });
    let b = this.bolts.find(q => !q.on && q.kind === kind);
    if (!b) { b = { kind, m: new THREE.Mesh(this.boltGeo, kind === 'bolt' ? this.boltMat : kind === 'glob' ? this.globMat : kind === 'hook' ? this.hookMat : this.packetMats[kind]), pos: new THREE.Vector3(), vel: new THREE.Vector3(), on: false, t: 0 }; b.m.renderOrder = 3; this.scene.add(b.m); this.bolts.push(b); }
    b.on = true; b.t = 0; b.m.visible = true; b.m.scale.setScalar(1);
    return b;
  }
  _fireBolt(e, p) {
    const b = this._shot('bolt'), fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    b.pos.set(e.x + fx * 0.15 - fz * 0.29, e.y + 1.38, e.z + fz * 0.15 + fx * 0.29);
    b.vel.set(p.x - b.pos.x, p.y + 1.25 - b.pos.y, p.z - b.pos.z).normalize().multiplyScalar(BOLT.speed);
    b.g = 0; b.dmg = BOLT.dmg; b.life = BOLT.life; b.color = 0xff5040; b.m.position.copy(b.pos);
    this.sound.popFire(e.x, e.z);
  }
  _lob(e, p) {                                  // aimed to land on you, leading you a little
    const b = this._shot('glob'), s = lerp(LEAK.s0, LEAK.s1, e.k), fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    b.pos.set(e.x + fx * 0.35 * s, e.y + 0.45 * s, e.z + fz * 0.35 * s);
    const tx = p.x + p.vx * 0.35, tz = p.z + p.vz * 0.35, hx = tx - b.pos.x, hz = tz - b.pos.z, h = Math.hypot(hx, hz) || 1e-3;
    const t = Math.max(0.35, h / GLOB.speed), dy = p.y + 1.0 - b.pos.y;
    b.vel.set(hx / t, (dy + 0.5 * GLOB.g * t * t) / t, hz / t);
    b.g = GLOB.g; b.dmg = Math.round(lerp(5, 11, e.k)); b.life = GLOB.life; b.color = 0x4ccc68; b.m.scale.setScalar(lerp(1.1, 1.7, e.k)); b.m.position.copy(b.pos);
  }
  _bolts(dt, p) {
    const L = this.level, cam = this.camera;
    for (const b of this.bolts) {
      if (!b.on) continue;
      b.t += dt;
      const sp = b.vel.length(), step = sp * dt; V2.copy(b.vel).divideScalar(sp || 1);
      const wt = L.ray(b.pos.x, b.pos.y, b.pos.z, V2.x, V2.y, V2.z, step, NRM);
      // the player: a 0.4 m-radius column from the floor to head height
      let hitP = false;
      for (let i = 1; i <= 3 && !hitP; i++) {
        const k = Math.min(wt, step) * i / 3, x = b.pos.x + V2.x * k, y = b.pos.y + V2.y * k, z = b.pos.z + V2.z * k;
        if (p.alive && Math.hypot(x - p.x, z - p.z) < 0.4 && y > p.y && y < p.y + 1.9) { hitP = true; b.pos.set(x, y, z); }
      }
      if (hitP) {
        this.onHurt(b.dmg, null); this.fx.sparks(b.pos, V1.set(-V2.x, 0.3, -V2.z), b.kind === 'glob' ? 18 : 10, b.color, 3, 0.3);
        if (b.kind === 'glob') this.sound.globHit(b.pos.x, b.pos.z);
        b.on = false; b.m.visible = false; continue;
      }
      if (wt < step || b.t > b.life) {
        b.pos.addScaledVector(V2, wt); this.fx.sparks(b.pos, NRM, b.kind === 'glob' ? 16 : 12, b.color, 3, 0.35);
        b.kind === 'glob' ? this.sound.globHit(b.pos.x, b.pos.z) : b.kind === 'bolt' ? this.sound.boltHit(b.pos.x, b.pos.z) : b.kind === 'hook' ? this.sound.hookHit(b.pos.x, b.pos.z) : this.sound.packetHit(b.pos.x, b.pos.z);
        b.on = false; b.m.visible = false; continue;
      }
      b.pos.addScaledVector(V2, step); b.vel.y -= b.g * dt;
      b.m.position.copy(b.pos); b.m.quaternion.copy(cam.quaternion);
      b.m.rotation.z = b.kind === 'bolt' ? b.t * 9 : b.kind === 'glob' ? Math.sin(b.t * 14) * 0.3 : b.kind === 'hook' ? -b.t * 15 : Math.round(b.t * 12) * Math.PI / 4;
    }
  }

  _render(p) {                                   // dead bugs play their 4 death frames (0.11 s each), then vanish: no corpses
    const cam = this.camera.position, glow = 1 + this.flash, now = performance.now() / 1000;
    for (const pr of this.pairs) this._tether(pr, cam, now);
    for (const e of this.list) {
      const m = e.m; m.position.set(e.x, e.y - (e.type === 'popup' ? (1 - e.rise) * e.T.sink : 0), e.z);
      m.visible = (e.alive || e.deathT < (e.type === 'boss' ? BOSS.gone : GONE)) && (e.type !== 'popup' || e.rise > 0.01) && this.level.canSee(cam.x, cam.z, e.x, e.z, e.sh.size * 0.6);
      if (!m.visible) continue;
      const view = Math.atan2(cam.x - e.x, cam.z - e.z); m.rotation.y = view;
      const rows = e.sh.rows; let row, col;
      if (!e.alive) { const f = Math.min(3, Math.floor(e.deathT / (e.type === 'boss' ? BOSS.die : 0.11))); row = e.sh.index.die[f]; col = 0; }
      else {
        let rel = view - e.yaw; rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        col = Math.round(rel / (Math.PI / 4)) % 8;
        if (e.type === 'glitch') row = e.state === 'attack' ? e.sh.index.attack[(e.anim * 2 | 0) % 2] : e.sh.index.walk[Math.floor(e.anim) % 4];
        else if (e.type === 'popup') row = e.state === 'aim' ? e.sh.index.aim[0] : e.state === 'fire' ? e.sh.index.fire[0] : e.sh.index.idle[0];
        else if (e.type === 'leak') row = e.state === 'attack' ? e.sh.index.attack[e.st > 0.22 ? 0 : 1] : e.state === 'spit' ? e.sh.index.spit[0] : e.sh.index.walk[Math.floor(e.anim) % 4];
        else if (e.type === 'race') row = e.down ? e.sh.index.down[Math.floor(now * (e.downT < 1 ? 12 : 5)) & 1] : e.state === 'aim' ? e.sh.index.aim[0] : e.sh.index.fly[Math.floor(e.anim) % 2];
        else if (e.type === 'boss') { const ix = e.sh.index, st = e.state; row = st === 'dormant' ? ix.idle[0] : st === 'roar' ? ix.roar[0] : st === 'windup' ? ix.windup[0] : st === 'swing' || st === 'recover' ? ix.swing[0]
          : st === 'throwWind' ? ix.throwWind[0] : st === 'throw' ? ix.throw[0] : st === 'slamWind' ? ix.slamWind[0] : st === 'slam' ? ix.slam[0] : Math.hypot(e.vx, e.vz) < 0.2 ? ix.idle[0] : ix.walk[Math.floor(e.anim) % 4]; }
        else row = e.state === 'aim' ? e.sh.index.aim[0] : e.state === 'leap' ? e.sh.index.leap[0] : e.state === 'strike' ? e.sh.index.strike[0] : e.sh.index.walk[Math.floor(e.anim) % 4];
      }
      setFrame(m, 8, rows, col, row);
      const l = this.level.spriteLight(e.x, e.z) * glow * (e.flash > 0 ? 2.6 : 1);
      m.material.color.setScalar(l);
    }
  }

  // the line between a pair of twins: faint while both are up; red and blinking (faster as time runs out) while one is down
  _tether(pr, cam, now) {
    const A = pr.a, B = pr.b, t = pr.tether;
    t.visible = A.alive && B.alive && Math.hypot(A.x - B.x, A.z - B.z) < 12 && (this.level.canSee(cam.x, cam.z, A.x, A.z, 1) || this.level.canSee(cam.x, cam.z, B.x, B.z, 1));
    if (!t.visible) return;
    const down = A.down ? A : B.down ? B : null, ya = A.y + (A.down ? 0.25 : 0.95), yb = B.y + (B.down ? 0.25 : 0.95);
    t.position.set(A.x, ya, A.z); t.lookAt(B.x, yb, B.z); t.scale.z = Math.hypot(B.x - A.x, yb - ya, B.z - A.z);
    if (down) { t.material.color.setHex(0xff3a2a); t.material.opacity = Math.floor(now * (down.downT < 1 ? 16 : 7)) & 1 ? 0.85 : 0.2; }
    else { t.material.color.setHex(0xdff8ff); t.material.opacity = 0.25 + Math.random() * 0.3; }
  }

  hitTest(o, d, maxT) {
    let best = maxT, hit = null;
    for (const e of this.list) {
      if (!e.alive || e.down) continue;
      const t = raySphere(o, d, e.x, e.y + (e.hy ?? e.T.hitY), e.z, e.T.hitR);
      if (t > 0 && t < best) { best = t; hit = e; }
    }
    return hit ? { e: hit, t: best } : null;
  }
  center(e, out) { return out.set(e.x, e.y + (e.hy ?? e.T.hitY), e.z); }
  damage(e, amt, dir) {
    if (!e.alive || e.down) return false;
    if (e.type === 'boss' && !e.awake) { this.sound.hit(e.x, e.z); return false; }       // asleep on his dais, he shrugs it off
    e.hp -= amt; e.flash = 0.08; this.wake(e);
    if (e.type === 'race' && e.hp <= 0) {           // both twins down inside the window: they're gone for good
      if (e.mate.alive && e.mate.down) { this.kill(e.mate); this.kill(e); return true; }
      if (e.mate.alive) { this._down(e); return false; }
    }
    if (e.type === 'glitch') { e.vx += dir.x * 2.5; e.vz += dir.z * 2.5; }
    if (e.type === 'popup' && e.state === 'aim' && e.hp > 0 && Math.random() < 0.3) e.state = 'sink';   // flinches back under its hatch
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
    } else if (e.type === 'popup') {
      this.fx.burst(c, e.y, 16, [0xc3c7cc, 0x2f8fb0, 0xdc2b2b, 0x23272e], 1.0); this.fx.sparks(c, UP, 28, 0xffd23a, 4, 0.5);
      this.sound.popDie(e.x, e.z);
    } else if (e.type === 'race') {
      e.down = false;
      this.fx.burst(c, e.y, 14, [0xdfe5ee, 0x23272e, e.twin ? 0xffb040 : 0x3fd0e4, 0x8a939f], 0.9); this.fx.sparks(c, UP, 30, e.twin ? 0xffb040 : 0x3fd0e4, 4, 0.5);
      this.sound.raceDie(e.x, e.z);
    } else if (e.type === 'boss') {
      this.fx.sparks(c, UP, 50, 0xffffff, 5, 0.6); this.onShake(0.6); this.sound.bossDie(e.x, e.z);
    } else if (e.type === 'leak') {
      const n = Math.round(lerp(10, 26, e.k));
      this.fx.burst(c, e.y, n, [0x4ccc68, 0x1d8434, 0xa6ffb5, 0x124a20, 0x1d4a2a], lerp(0.7, 1.4, e.k)); this.fx.sparks(c, UP, n * 2, 0x4ccc68, 4, 0.5);
      if (e.k > 0.6) this.onShake(0.15);
      this.sound.leakDie(e.x, e.z, e.k);
    } else {
      this.fx.burst(c, e.y, 26, [0x23272e, 0xdfe5ee, 0x5a1218, 0xdc2b2b], 1.5); this.fx.sparks(c, UP, 50, 0xff6040, 5, 0.6);
      this.fx.ring(e.x, e.y, e.z, 2.6); this.onShake(0.3); this.sound.crawlerDie(e.x, e.z);
    }
    this.onKill(e);
  }
}
