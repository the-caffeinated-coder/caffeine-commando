// The commando: movement, camera, aim assist, the Bean Rifle and its first-person animation.
import * as THREE from 'three';

const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), NRM = new THREE.Vector3();
const FWD = new THREE.Vector3();
const EYE = 1.62, SPEED = 6.2, RADIUS = 0.36, FIRE_DT = 0.105;
const GUN_BASE = new THREE.Vector3(0.19, -0.19, -0.36);

export class Player {
  constructor({ gfx, world, rifle, fx, sound, hud, M }) {
    Object.assign(this, { gfx, world, rifle, fx, sound, hud, M });
    this.autoFire = false; this.assist = false;
    this.onDie = () => {};
    gfx.vScene.add(rifle.root);
    // weapon lighting (its own scene)
    gfx.vScene.add(new THREE.HemisphereLight(0x8fb4ff, 0x10131a, 1.2));
    const k = new THREE.DirectionalLight(0xdfe8ff, 1.6); k.position.set(-1, 2, 1); gfx.vScene.add(k);
    this.vLight = new THREE.PointLight(0xffa060, 0, 2, 2); this.vLight.position.set(0.15, -0.1, -0.7); gfx.vScene.add(this.vLight);
    this.reset(0, 11.5, 0);
  }

  reset(x, z, yaw) {
    Object.assign(this, { x, z, yaw, pitch: 0, vx: 0, vz: 0, hp: 100, alive: true, fireCd: 0, bob: 0, bobAmp: 0,
      recoil: 0, recoilV: 0, swayX: 0, swayY: 0, heat: 0, hurtT: 0, kills: 0, punch: 0, target: null, flashT: 0 });
  }

  hurt(n) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - n); this.hurtT = 1; this.fx.shake(0.18 + n * 0.012);
    this.sound.hurt();
    try { if (navigator.vibrate) navigator.vibrate(n > 15 ? 70 : 35); } catch (e) {}
    if (this.hp <= 0) { this.alive = false; this.onDie(); }
  }

  // nearest enemy in the crosshair. Touch: horizontal cone only (vertical aim is automatic, like the classics).
  findTarget(enemies, cone, yawOnly) {
    const cam = this.gfx.camera; cam.getWorldDirection(FWD);
    const fy = Math.atan2(-FWD.x, -FWD.z);
    let best = null, bestA = cone;
    for (const e of enemies.list) {
      enemies.center(e, V1);
      const dx = V1.x - cam.position.x, dy = V1.y - cam.position.y, dz = V1.z - cam.position.z, dist = Math.hypot(dx, dy, dz);
      if (dist > 38) continue;
      const rad = Math.atan((e.type === 'glitch' ? 0.3 : 0.6) / dist);
      let a;
      if (yawOnly) { a = Math.abs(((Math.atan2(-dx, -dz) - fy + Math.PI * 3) % (Math.PI * 2)) - Math.PI); }
      else a = Math.acos(Math.min(1, (dx * FWD.x + dy * FWD.y + dz * FWD.z) / dist));
      a -= rad;
      if (a >= bestA) continue;
      if (this.world.ray(cam.position.x, cam.position.y, cam.position.z, dx / dist, dy / dist, dz / dist, dist) < dist - 0.4) continue;
      bestA = a; best = e;
    }
    return best;
  }

  update(dt, inp, enemies, playing) {
    const cam = this.gfx.camera;
    if (playing && this.alive) {
      // look
      this.yaw -= inp.lx + inp.turn * 2.6 * dt; this.pitch = THREE.MathUtils.clamp(this.pitch - inp.ly, -1.3, 1.3);
      this.swayX += (-inp.lx * 2.2 - this.swayX) * Math.min(1, dt * 9); this.swayY += (inp.ly * 2.2 - this.swayY) * Math.min(1, dt * 9);
      // gentle aim magnetism on touch
      if (this.assist && this.target) {
        enemies.center(this.target, V1);
        const want = Math.atan2(-(V1.x - this.x), -(V1.z - this.z));
        const d = ((want - this.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        this.yaw += THREE.MathUtils.clamp(d, -0.9 * dt, 0.9 * dt);
      }
      // move
      const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
      const tx = (-sy * inp.f + cy * inp.s) * SPEED, tz = (-cy * inp.f - sy * inp.s) * SPEED;
      const k = Math.min(1, dt * 11); this.vx += (tx - this.vx) * k; this.vz += (tz - this.vz) * k;
      this.x += this.vx * dt; this.z += this.vz * dt;
      this.world.resolve(this, RADIUS);
    }
    const spd = Math.hypot(this.vx, this.vz);
    this.bobAmp += (Math.min(1, spd / SPEED) - this.bobAmp) * Math.min(1, dt * 8);
    this.bob += dt * spd * 1.75;

    // camera with bob, strafe lean, recoil punch and shake
    const tr = this.fx.trauma ** 2, t = performance.now() / 1000;
    const strafe = this.vx * Math.cos(this.yaw) - this.vz * Math.sin(this.yaw);
    this.punch *= Math.exp(-dt * 18);
    cam.position.set(this.x, EYE + Math.sin(this.bob * 2) * 0.04 * this.bobAmp, this.z);
    cam.rotation.set(this.pitch + this.punch + tr * 0.06 * Math.sin(t * 61), this.yaw + tr * 0.06 * Math.sin(t * 47 + 1), -strafe * 0.0055 + tr * 0.05 * Math.sin(t * 53 + 2));
    cam.updateMatrixWorld();
    this.sound.listener(this.x, this.z, this.yaw);

    // targeting and firing
    this.fireCd -= dt;
    this.target = enemies.count ? (this.autoFire ? this.findTarget(enemies, 0.11, true) : this.findTarget(enemies, 0.035, false)) : null;
    if (playing && this.alive && (inp.fire || (this.autoFire && this.target)) && this.fireCd <= 0) this.fire(enemies);

    this._animateGun(dt);
    this.hurtT = Math.max(0, this.hurtT - dt * 1.6);
  }

  fire(enemies) {
    const cam = this.gfx.camera;
    this.fireCd = FIRE_DT;
    const o = cam.position, dir = V2;
    if (this.target && this.autoFire) dir.subVectors(enemies.center(this.target, V1), o).normalize();
    else cam.getWorldDirection(dir);
    const sp = 0.011; dir.x += (Math.random() - 0.5) * sp; dir.y += (Math.random() - 0.5) * sp; dir.z += (Math.random() - 0.5) * sp; dir.normalize();
    const wt = this.world.ray(o.x, o.y, o.z, dir.x, dir.y, dir.z, 60, NRM);
    const hit = enemies.hitTest(o, dir, wt);
    const end = V3.copy(o).addScaledVector(dir, hit ? hit.t : wt);
    // effects
    this.rifle.muzzle.getWorldPosition(V1);
    const muzzle = this.gfx.viewToWorld(V1, 0.55, new THREE.Vector3());
    this.fx.tracer(muzzle, end); this.fx.muzzle(muzzle);
    if (hit) {
      const killed = enemies.damage(hit.e, 1, dir);
      NRM.copy(dir).negate();
      this.fx.sparks(end, NRM, killed ? 4 : 7, hit.e.type === 'glitch' ? 0x9ff4ff : 0xff7040, 3, 0.25);
      this.hud.hitMark(killed);
    } else this.fx.sparks(end, NRM, 6, 0xffb070, 3.5, 0.35);
    this.sound.shoot();
    this.recoilV += 5.5; this.punch += 0.006; this.heat = Math.min(1, this.heat + 0.07); this.flashT = 0.045;
    this.fx.shake(0.025);
  }

  _animateGun(dt) {
    const r = this.rifle, g = r.root;
    this.recoilV += (-this.recoil * 260 - this.recoilV * 24) * dt; this.recoil += this.recoilV * dt;
    const bx = Math.sin(this.bob) * 0.012 * this.bobAmp, by = -Math.abs(Math.cos(this.bob)) * 0.012 * this.bobAmp;
    g.position.set(GUN_BASE.x + bx + this.swayX * 0.02, GUN_BASE.y + by + this.swayY * 0.02 - this.recoil * 0.01, GUN_BASE.z + this.recoil * 0.06);
    g.rotation.set(this.recoil * 0.16 + this.swayY * 0.05 + 0.03, 0.07 + this.swayX * 0.06, this.swayX * 0.05);
    r.liquid.rotation.y = this.swayX * 0.6; r.liquid.position.y = 0.102 + this.swayY * 0.004;
    this.heat = Math.max(0, this.heat - dt * 0.6);
    this.M.eCopper.color.setRGB(1, 0.54, 0.24).multiplyScalar(1.4 + this.heat * 4);
    this.flashT -= dt;
    r.flash.visible = this.flashT > 0;
    if (r.flash.visible) { r.flash.rotation.z = Math.random() * Math.PI; r.flash.scale.setScalar(0.8 + Math.random() * 0.6); }
    this.vLight.intensity = this.flashT > 0 ? 3 : 0;
  }
}
