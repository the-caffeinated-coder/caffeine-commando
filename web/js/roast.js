// Dark Roast: the pods it launches. A pod flies straight, trailing steam, and bursts on the first
// bug or surface it meets: a direct hit does extra, and the blast scalds every bug within reach of it
// that it can see. It never hurts you.
import * as THREE from 'three';
import { P } from './palette.js';

export const POD = { speed: 21, life: 3, direct: 12, splash: 18, radius: 3.4, show: 0.6 };
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), DIR = new THREE.Vector3(), NRM = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

function podTex() {                              // a copper coffee pod, seen end-on-ish, with a hot amber rim
  const c = document.createElement('canvas'); c.width = c.height = 12; const g = c.getContext('2d');
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
    const d = Math.hypot(i - 5.5, j - 5.5);
    if (d < 5.8) px(i, j, 1, 1, d > 4.8 ? P.y4 : d > 3.6 ? P.b6 : P.b3);
  }
  px(3, 3, 3, 2, P.b8); px(4, 2, 1, 1, P.w0); px(6, 7, 3, 2, P.b1);
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Roast {
  constructor({ scene, camera, fx, sound }) {
    Object.assign(this, { scene, camera, fx, sound });
    this.pods = []; this.geo = new THREE.PlaneGeometry(0.3, 0.3); this.mat = null;
    this.level = null; this.enemies = null; this.onBlast = () => {};
  }
  reset(level, enemies) { this.level = level; this.enemies = enemies; for (const p of this.pods) { p.on = false; p.m.visible = false; } }
  launch(origin, dir) {
    if (!this.mat) this.mat = new THREE.MeshBasicMaterial({ map: podTex(), fog: false, alphaTest: 0.5 });
    let p = this.pods.find(q => !q.on);
    if (!p) { p = { m: new THREE.Mesh(this.geo, this.mat), pos: new THREE.Vector3(), dir: new THREE.Vector3(), t: 0, on: false, trail: 0 }; p.m.renderOrder = 3; this.scene.add(p.m); this.pods.push(p); }
    p.on = true; p.t = 0; p.travelled = 0; p.pos.copy(origin); p.dir.copy(dir).normalize(); p.m.visible = false;
    return p;
  }
  get active() { return this.pods.filter(p => p.on).length; }
  update(dt) {
    const L = this.level, E = this.enemies; if (!L) return;
    for (const p of this.pods) {
      if (!p.on) continue;
      p.t += dt;
      const step = POD.speed * dt, wt = L.ray(p.pos.x, p.pos.y, p.pos.z, p.dir.x, p.dir.y, p.dir.z, step, NRM);
      const hit = E.hitTest(p.pos, p.dir, Math.min(wt, step));
      if (hit) { this.burst(V1.copy(p.pos).addScaledVector(p.dir, hit.t), hit.e, p.dir); p.on = false; p.m.visible = false; continue; }
      if (wt < step || p.t > POD.life) {
        V1.copy(p.pos).addScaledVector(p.dir, Math.max(0, wt - 0.08)); if (NRM.lengthSq()) V1.addScaledVector(NRM, 0.1);
        this.burst(V1, null, p.dir); p.on = false; p.m.visible = false; continue;
      }
      p.pos.addScaledVector(p.dir, step); p.travelled += step;
      p.m.visible = p.travelled > POD.show; p.m.position.copy(p.pos); p.m.quaternion.copy(this.camera.quaternion); p.m.rotation.z = p.t * 11;
      p.trail -= dt;
      if (p.trail <= 0 && p.m.visible) { p.trail = 0.02; this.fx.sparks(p.pos, V2.copy(p.dir).negate(), 2, 0xaab2bb, 0.7, 0.4); }
    }
  }
  // the blast: direct hit first, then everything in reach that the blast can see
  burst(at, direct, dir) {
    const L = this.level, E = this.enemies;
    if (direct) E.damage(direct, POD.direct, dir);
    for (const e of E.list) {
      if (!e.alive || e.down) continue;
      E.center(e, V2); const d = V2.distanceTo(at);
      if (d >= POD.radius + e.T.hitR * 0.5 || !L.sight(at.x, at.y, at.z, V2.x, V2.y, V2.z)) continue;
      DIR.subVectors(V2, at).setY(0).normalize();
      E.damage(e, POD.splash * Math.max(0.25, 1 - Math.max(0, d - e.T.hitR * 0.5) / POD.radius), DIR);
    }
    const fy = L.at(at.x, at.z).floor;
    this.fx.burst(at, fy, 18, [0x3a1c0c, 0xd07a3e, 0xffd23a, 0x23272e], 1.1);
    this.fx.sparks(at, UP, 46, 0xffb040, 5, 0.5); this.fx.sparks(at, UP, 20, 0xf2e6cf, 2.5, 0.8);
    this.fx.ring(at.x, fy, at.z, POD.radius);
    this.sound.roastBoom(at.x, at.z);
    this.onBlast(at);
  }
}
