// The commando: movement over stairs and ledges, look, aim assist, weapons and the first-person sprite.
import * as THREE from 'three';

const EYE = 1.6, R = 0.32, HEIGHT = 1.7, SPEED = 6.4;
// Touch aims the old way: you only turn, the view stays level (tipped down a little so small bugs
// close by stay on screen), and shots find the height of whatever bug is lined up left to right.
export const FLAT_PITCH = -0.1, FLAT_CONE = 0.1;
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), NRM = new THREE.Vector3(), FWD = new THREE.Vector3();
export const WEAPONS = {
  single: { name: 'SINGLE SHOT', slot: 1, rate: 0.32, pellets: 1, spread: 0.01, dmg: 2, ammo: null, seq: [['fire', 0.07], ['idle', 0.0]], sound: 'pistol', kick: 0.012 },
  press: { name: 'FRENCH PRESS', slot: 2, rate: 0.95, pellets: 7, spread: 0.07, dmg: 1.5, ammo: 'beans', seq: [['fire', 0.08], ['idle', 0.14], ['pump1', 0.2], ['pump2', 0.16], ['idle', 0]], sound: 'shotgun', kick: 0.03 },
  grinder: { name: 'THE GRINDER', slot: 3, rate: 0.1, pellets: 1, spread: 0.028, dmg: 1.6, ammo: 'grounds', seq: [['fire', 0.05], ['spin', 0.05], ['idle', 0]], sound: 'grinder', kick: 0.007 },
  // Dark Roast: launches a scalding coffee pod that bursts on whatever it hits (roast.js does the flight and the blast).
  // Never picked for you when another weapon runs dry.
  roast: { name: 'DARK ROAST', slot: 4, rate: 0.9, pellets: 0, spread: 0, dmg: 0, ammo: 'pods', projectile: true, noAuto: true, seq: [['fire', 0.09], ['idle', 0.22], ['load', 0.26], ['idle', 0]], sound: 'roast', kick: 0.05 }
};

export class Player {
  constructor({ gfx, sheets, fx, sound }) {
    Object.assign(this, { gfx, sheets, fx, sound });
    this.autoFire = false; this.assist = false; this.flat = false;      // flat: Doom-style aiming (touch)
    this.onDie = () => {}; this.onNoise = () => {}; this.onMessage = () => {}; this.onLaunch = () => {};
    this.vm = {};                                                     // first-person sprite per weapon
    for (const [id, sh] of Object.entries(sheets)) {
      const h = 1.0, w = h * sh.w / sh.h;
      const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
      const tex = sh.tex.clone(); tex.needsUpdate = true; tex.repeat.set(1 / sh.frames.length, 1);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, depthTest: false }));
      m.visible = false; gfx.overlay.add(m); this.vm[id] = { m, sh };
    }
    this.reset({ x: 0, z: 0, a: 0 }, 0);
  }
  reset(start, y, keep) {
    Object.assign(this, { x: start.x, z: start.z, y, vy: 0, camY: y + EYE, yaw: start.a, pitch: 0, vx: 0, vz: 0, alive: true, fireCd: 0, bob: 0, bobAmp: 0,
      hurtT: 0, punch: 0, target: null, seqI: -1, seqT: 0, frame: 'idle', switchT: 0, pending: null, pushing: false, pickupT: 0, flash: 0 });
    this.badges = new Set();
    if (!keep) { this.hp = 100; this.owned = { single: true }; this.ammo = { beans: 0, grounds: 0, pods: 0 }; this.maxAmmo = { beans: 50, grounds: 200, pods: 30 }; this.weapon = 'single'; }
    this._showWeapon();
  }
  // what carries over to the next level: health, weapons, ammo (not badges)
  kit() { return { hp: this.hp, owned: { ...this.owned }, ammo: { ...this.ammo }, weapon: this.weapon }; }
  setKit(k) { this.hp = k.hp; this.owned = { ...k.owned }; this.ammo = { beans: 0, grounds: 0, pods: 0, ...k.ammo }; this.weapon = k.weapon; this.pending = null; this._showWeapon(); }
  // out of ammo: the highest-slot weapon you own that can still fire (the Single Shot always can)
  bestLoaded() {
    let best = 'single';
    for (const [id, W] of Object.entries(WEAPONS)) if (this.owned[id] && id !== this.weapon && !W.noAuto && (!W.ammo || this.ammo[W.ammo] > 0) && W.slot > WEAPONS[best].slot) best = id;
    return best;
  }
  giveWeapon(id) { const fresh = !this.owned[id]; this.owned[id] = true; if (fresh) this.switchTo(id); }
  switchTo(id) { if (!this.owned[id] || id === this.weapon || this.pending) return; this.pending = id; this.switchT = 0; }
  cycle(dir) {
    const ids = Object.keys(WEAPONS).filter(k => this.owned[k]); if (ids.length < 2) return;
    const i = ids.indexOf(this.pending || this.weapon); this.switchTo(ids[(i + dir + ids.length) % ids.length]);
  }
  _showWeapon() { for (const [id, v] of Object.entries(this.vm)) v.m.visible = id === this.weapon; this._frame('idle'); }
  _frame(f) {
    this.frame = f; const v = this.vm[this.weapon]; if (!v) return;
    const i = Math.max(0, v.sh.frames.indexOf(f)); v.m.material.map.offset.set(i / v.sh.frames.length, 0);
  }
  hurt(n) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - n); this.hurtT = 1; this.fx.shake(0.15 + n * 0.012); this.sound.hurt();
    try { if (navigator.vibrate) navigator.vibrate(n > 15 ? 70 : 30); } catch (e) {}
    if (this.hp <= 0) { this.alive = false; this.onDie(); }
  }

  findTarget(enemies, level, cone, yawOnly) {
    const cam = this.gfx.camera; cam.getWorldDirection(FWD);
    const fy = Math.atan2(-FWD.x, -FWD.z);
    let best = null, bestA = cone;
    for (const e of enemies.list) {
      if (!e.alive || e.down) continue;
      enemies.center(e, V1);
      const dx = V1.x - cam.position.x, dy = V1.y - cam.position.y, dz = V1.z - cam.position.z, dist = Math.hypot(dx, dy, dz);
      if (dist > 40) continue;
      const rad = Math.atan(e.T.hitR / dist);
      const a = (yawOnly ? Math.abs(((Math.atan2(-dx, -dz) - fy + Math.PI * 3) % (Math.PI * 2)) - Math.PI) : Math.acos(Math.min(1, (dx * FWD.x + dy * FWD.y + dz * FWD.z) / dist))) - rad;
      if (a >= bestA) continue;
      if (!level.sight(cam.position.x, cam.position.y, cam.position.z, V1.x, V1.y, V1.z)) continue;
      bestA = a; best = e;
    }
    return best;
  }

  update(dt, inp, enemies, level, things, playing) {
    const cam = this.gfx.camera;
    if (playing && this.alive) {
      this.yaw -= inp.lx + inp.turn * 2.6 * dt;
      this.pitch = this.flat ? FLAT_PITCH : THREE.MathUtils.clamp(this.pitch - inp.ly, -1.2, 1.2);
      if (this.assist && this.target) {
        enemies.center(this.target, V1);
        const want = Math.atan2(-(V1.x - this.x), -(V1.z - this.z)), d = ((want - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        this.yaw += THREE.MathUtils.clamp(d, -0.8 * dt, 0.8 * dt);
      }
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const tx = (-sy * inp.f + cy * inp.s) * SPEED, tz = (-cy * inp.f - sy * inp.s) * SPEED;
      const k = Math.min(1, dt * 12); this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
      this.x += this.vx * dt; this.z += this.vz * dt;
      level.resolve(this, R, HEIGHT); things.push(this, R);
      this.pushing = inp.f > 0.4;
      this.pushX = -sy; this.pushZ = -cy;
      const g = level.groundAt(this.x, this.z, R, this.y);
      if (g < this.y - 0.01) { this.vy -= 18 * dt; this.y = Math.max(g, this.y + this.vy * dt); } else { this.y = g; this.vy = 0; }
    }
    const spd = Math.hypot(this.vx, this.vz);
    this.bobAmp += (Math.min(1, spd / SPEED) - this.bobAmp) * Math.min(1, dt * 8);
    this.bob += dt * spd * 1.6;
    const eye = this.y + EYE;
    this.camY = this.camY < eye ? Math.min(eye, this.camY + dt * 5) : eye;      // smooth step-ups, instant drops
    if (eye - this.camY > 0.6) this.camY = eye - 0.6;
    const tr = this.fx.trauma ** 2, t = performance.now() / 1000;
    this.punch *= Math.exp(-dt * 16);
    cam.position.set(this.x, this.camY + Math.sin(this.bob * 2) * 0.035 * this.bobAmp, this.z);
    cam.rotation.set(this.pitch + this.punch + tr * 0.05 * Math.sin(t * 61), this.yaw + tr * 0.05 * Math.sin(t * 47), tr * 0.04 * Math.sin(t * 53));
    cam.updateMatrixWorld();
    this.sound.listener(this.x, this.z, this.yaw);

    // weapon switching: lower, swap, raise
    if (this.pending) {
      this.switchT += dt;
      if (this.switchT > 0.18 && this.weapon !== this.pending) { this.weapon = this.pending; this._showWeapon(); }
      if (this.switchT > 0.36) { this.pending = null; this.switchT = 0; }
    }
    const W = WEAPONS[this.weapon];
    this.fireCd -= dt;
    this.target = this.autoFire || this.flat ? this.findTarget(enemies, level, this.autoFire ? 0.12 : FLAT_CONE, true) : this.findTarget(enemies, level, 0.04, false);
    const hasAmmo = !W.ammo || this.ammo[W.ammo] > 0;
    if (playing && this.alive && !this.pending && (inp.fire || (this.autoFire && this.target)) && this.fireCd <= 0) {
      if (hasAmmo) this.fire(enemies, level, W);
      else this.switchTo(this.bestLoaded());                          // out of ammo: the next best weapon that can fire
    }
    // frame sequence after a shot
    if (this.seqI >= 0) {
      this.seqT -= dt;
      if (this.seqT <= 0) {
        this.seqI++;
        if (this.seqI >= W.seq.length) this.seqI = -1;
        else { const [f, d] = W.seq[this.seqI]; this._frame(f); this.seqT = d; if (f === 'pump1') this.sound.pump(); if (f === 'load') this.sound.roastLoad(); }
      }
    }
    this.flash = Math.max(0, this.flash - dt * 6);
    this.hurtT = Math.max(0, this.hurtT - dt * 1.6);
    this._placeWeapon();
  }

  fire(enemies, level, W) {
    const cam = this.gfx.camera, o = cam.position;
    this.fireCd = W.rate; if (W.ammo) this.ammo[W.ammo]--;
    this.seqI = 0; this._frame(W.seq[0][0]); this.seqT = W.seq[0][1];
    const aim = V2;
    if (this.target && (this.autoFire || this.flat)) aim.subVectors(enemies.center(this.target, V1), o).normalize(); else cam.getWorldDirection(aim);
    const right = V3.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const muzzle = new THREE.Vector3().copy(o).addScaledVector(aim, 0.6).addScaledVector(right, this.weapon === 'single' ? 0.1 : this.weapon === 'grinder' ? 0.03 : 0.02).add(new THREE.Vector3(0, -0.18, 0));
    if (W.projectile) {                          // the pod flies from your eye along your aim (it's drawn once it clears the barrel)
      this.onLaunch(o.clone(), aim.clone());
      this.sound[W.sound](); this.onNoise(); this.punch += W.kick; this.flash = 1; this.fx.shake(0.1);
      return { anyHit: false, killed: false };
    }
    let anyHit = false, killed = false;
    for (let p = 0; p < W.pellets; p++) {
      const d = new THREE.Vector3(aim.x + (Math.random() - 0.5) * W.spread * 2, aim.y + (Math.random() - 0.5) * W.spread, aim.z + (Math.random() - 0.5) * W.spread * 2).normalize();
      const wt = level.ray(o.x, o.y, o.z, d.x, d.y, d.z, 60, NRM);
      const hit = enemies.hitTest(o, d, wt);
      const end = new THREE.Vector3().copy(o).addScaledVector(d, hit ? hit.t : wt);
      if (p < 3) this.fx.tracer(muzzle, end);
      if (hit) { anyHit = true; if (enemies.damage(hit.e, W.dmg, d)) killed = true; this.fx.sparks(end, NRM.copy(d).negate(), 5, hit.e.type === 'glitch' ? 0x3fd0e4 : 0xff6040, 2.5, 0.25); }
      else if (wt < 60) this.fx.sparks(end, NRM, 4, 0xffc070, 3, 0.3);
    }
    this.sound[W.sound](); this.onNoise();
    this.punch += W.kick; this.flash = 1; this.fx.shake(W.pellets > 1 ? 0.08 : 0.02);
    return { anyHit, killed };
  }

  _placeWeapon() {
    const v = this.vm[this.weapon]; if (!v) return;
    const a = this.gfx.aspect, sw = this.switchT > 0 ? Math.sin(Math.min(1, this.switchT / 0.36) * Math.PI) : 0;
    const bx = Math.sin(this.bob) * 0.07 * this.bobAmp, by = -Math.abs(Math.cos(this.bob)) * 0.05 * this.bobAmp;
    v.m.position.set(bx, -1.04 + by - sw * 0.7 + (this.frame === 'fire' ? 0.03 : 0), 0);
    v.m.material.color.setScalar(this.alive ? 1 + this.flash * 0.35 : 0.6);
    v.m.visible = this.alive || this.hp > -999;
  }
}
