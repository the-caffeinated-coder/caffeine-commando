// Effects: chunky pixel sparks, bean tracers, debris shards, shockwave rings, screen shake.
import * as THREE from 'three';

const V = new THREE.Vector3();
export class Fx {
  constructor(scene) {
    this.scene = scene; this.trauma = 0;
    const tm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc070), fog: false });
    const tg = new THREE.BoxGeometry(1, 1, 1);
    this.tracers = [];
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(tg, tm); m.visible = false; scene.add(m); this.tracers.push({ m, from: new THREE.Vector3(), dir: new THREE.Vector3(), dist: 0, s: 0, on: false }); }
    const N = this.N = 600;
    this.sp = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), vel: new Float32Array(N * 3), base: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N), next: 0 };
    for (let i = 0; i < N; i++) this.sp.pos[i * 3 + 1] = -50;
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.sp.pos, 3).setUsage(THREE.DynamicDrawUsage));
    sg.setAttribute('color', new THREE.BufferAttribute(this.sp.col, 3).setUsage(THREE.DynamicDrawUsage));
    this.points = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.05, vertexColors: true, sizeAttenuation: true, fog: false }));
    this.points.frustumCulled = false; scene.add(this.points);
    const SN = this.SN = 220;
    this.shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.06), new THREE.MeshBasicMaterial({ color: 0xffffff }), SN);
    this.shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.shards.frustumCulled = false;
    this.sh = { pos: new Float32Array(SN * 3), vel: new Float32Array(SN * 3), rot: new Float32Array(SN * 3), spin: new Float32Array(SN * 3), life: new Float32Array(SN), size: new Float32Array(SN), floor: new Float32Array(SN), next: 0 };
    const d = this._d = new THREE.Object3D(); this._c = new THREE.Color(); d.scale.setScalar(0); d.updateMatrix();
    for (let i = 0; i < SN; i++) { this.shards.setMatrixAt(i, d.matrix); this.shards.setColorAt(i, this._c.set(0xffffff)); }
    scene.add(this.shards);
    this.rings = [];
    const rg = new THREE.RingGeometry(0.85, 1, 32); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xff5030, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.visible = false; scene.add(m); this.rings.push({ m, t: 0, max: 0.45, r: 3 }); }
  }
  dispose() { for (const o of [this.points, this.shards, ...this.tracers.map(t => t.m), ...this.rings.map(r => r.m)]) this.scene.remove(o); }
  tracer(from, to) {
    const t = this.tracers.find(x => !x.on) || this.tracers[0];
    t.from.copy(from); t.dir.subVectors(to, from); t.dist = t.dir.length(); t.dir.divideScalar(t.dist || 1); t.s = 0; t.on = true; t.m.visible = true;
  }
  sparks(p, n, count, color, speed = 3.5, life = 0.35) {
    const s = this.sp, c = new THREE.Color(color);
    for (let k = 0; k < count; k++) {
      const i = s.next; s.next = (s.next + 1) % this.N;
      s.pos[i * 3] = p.x; s.pos[i * 3 + 1] = p.y; s.pos[i * 3 + 2] = p.z;
      const v = speed * (0.4 + Math.random());
      s.vel[i * 3] = (n.x + (Math.random() * 2 - 1) * 0.8) * v; s.vel[i * 3 + 1] = (n.y + (Math.random() * 2 - 1) * 0.8 + 0.3) * v; s.vel[i * 3 + 2] = (n.z + (Math.random() * 2 - 1) * 0.8) * v;
      s.base[i * 3] = c.r; s.base[i * 3 + 1] = c.g; s.base[i * 3 + 2] = c.b;
      s.life[i] = s.max[i] = life * (0.5 + Math.random() * 0.8);
    }
  }
  burst(p, floorY, count, colors, size = 1) {
    const s = this.sh;
    for (let k = 0; k < count; k++) {
      const i = s.next; s.next = (s.next + 1) % this.SN;
      s.pos[i * 3] = p.x; s.pos[i * 3 + 1] = p.y; s.pos[i * 3 + 2] = p.z; s.floor[i] = floorY;
      const a = Math.random() * Math.PI * 2, v = (1.2 + Math.random() * 3) * size;
      s.vel[i * 3] = Math.cos(a) * v; s.vel[i * 3 + 1] = 1.5 + Math.random() * 3.5 * size; s.vel[i * 3 + 2] = Math.sin(a) * v;
      for (let j = 0; j < 3; j++) { s.rot[i * 3 + j] = Math.random() * 6; s.spin[i * 3 + j] = (Math.random() - 0.5) * 18; }
      s.life[i] = 1.2 + Math.random() * 0.8; s.size[i] = (0.6 + Math.random() * 0.8) * size;
      this.shards.setColorAt(i, this._c.set(colors[k % colors.length]));
    }
    this.shards.instanceColor.needsUpdate = true;
  }
  ring(x, y, z, r = 3) { const g = this.rings.find(q => q.t <= 0) || this.rings[0]; g.m.position.set(x, y + 0.04, z); g.t = g.max = 0.45; g.r = r; g.m.visible = true; }
  shake(a) { this.trauma = Math.min(1, this.trauma + a); }
  update(dt) {
    for (const t of this.tracers) {
      if (!t.on) continue;
      t.s += dt * 110;
      const head = Math.min(t.s, t.dist), tail = Math.max(0, t.s - 0.7);      // the tail runs on past the head, so the streak shrinks to nothing where it lands
      if (tail >= t.dist) { t.on = false; t.m.visible = false; continue; }
      V.copy(t.from).addScaledVector(t.dir, (head + tail) / 2); t.m.position.copy(V);
      V.copy(t.from).addScaledVector(t.dir, head); t.m.lookAt(V); t.m.scale.set(0.02, 0.02, Math.max(0.01, head - tail));
    }
    const s = this.sp;
    for (let i = 0; i < this.N; i++) {
      if (s.life[i] <= 0) continue;
      s.life[i] -= dt; const f = Math.max(0, s.life[i] / s.max[i]);
      s.vel[i * 3 + 1] -= 9.8 * dt;
      for (let j = 0; j < 3; j++) { s.pos[i * 3 + j] += s.vel[i * 3 + j] * dt; s.col[i * 3 + j] = s.base[i * 3 + j] * (0.3 + 0.9 * f); }
      if (s.life[i] <= 0) s.pos[i * 3 + 1] = -50;
    }
    this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.color.needsUpdate = true;
    const h = this.sh, d = this._d; let moved = false;
    for (let i = 0; i < this.SN; i++) {
      if (h.life[i] <= 0) continue;
      moved = true; h.life[i] -= dt; h.vel[i * 3 + 1] -= 9.8 * dt;
      for (let j = 0; j < 3; j++) { h.pos[i * 3 + j] += h.vel[i * 3 + j] * dt; h.rot[i * 3 + j] += h.spin[i * 3 + j] * dt; }
      if (h.pos[i * 3 + 1] < h.floor[i] + 0.03) { h.pos[i * 3 + 1] = h.floor[i] + 0.03; h.vel[i * 3 + 1] *= -0.3; h.vel[i * 3] *= 0.5; h.vel[i * 3 + 2] *= 0.5; for (let j = 0; j < 3; j++) h.spin[i * 3 + j] *= 0.5; }
      d.position.set(h.pos[i * 3], h.pos[i * 3 + 1], h.pos[i * 3 + 2]); d.rotation.set(h.rot[i * 3], h.rot[i * 3 + 1], h.rot[i * 3 + 2]);
      d.scale.setScalar(h.life[i] > 0 ? h.size[i] * Math.min(1, h.life[i] * 2) : 0); d.updateMatrix(); this.shards.setMatrixAt(i, d.matrix);
    }
    if (moved) this.shards.instanceMatrix.needsUpdate = true;
    for (const g of this.rings) { if (g.t <= 0) continue; g.t -= dt; const u = 1 - g.t / g.max; g.m.scale.setScalar(0.3 + u * g.r); g.m.material.opacity = 1 - u; if (g.t <= 0) g.m.visible = false; }
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
  }
}
