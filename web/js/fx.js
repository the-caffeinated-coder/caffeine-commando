// Visual effects: bean tracers, sparks, shards, shockwave rings, muzzle light, screen shake.
import * as THREE from 'three';

const V = new THREE.Vector3();

export class Fx {
  constructor(scene, M, T) {
    this.scene = scene; this.trauma = 0;
    // tracers: short glowing streaks that fly to the hit point
    const tg = new THREE.BoxGeometry(1, 1, 1);
    const tm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa060).multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    this.tracers = [];
    for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(tg, tm); m.visible = false; scene.add(m); this.tracers.push({ m, from: new THREE.Vector3(), dir: new THREE.Vector3(), dist: 0, s: 0, on: false }); }

    // sparks: one Points cloud, additive, colours fade to black
    const N = this.N = 500;
    this.sp = { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), vel: new Float32Array(N * 3), base: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N), next: 0 };
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(this.sp.pos, 3).setUsage(THREE.DynamicDrawUsage));
    sg.setAttribute('color', new THREE.BufferAttribute(this.sp.col, 3).setUsage(THREE.DynamicDrawUsage));
    for (let i = 0; i < N; i++) this.sp.pos[i * 3 + 1] = -50;
    this.points = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.075, map: T.soft, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
    this.points.frustumCulled = false; scene.add(this.points);

    // shards from destroyed bugs
    const SN = this.SN = 200;
    const shardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.9, roughness: 0.22 });
    this.shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.06), shardMat, SN);
    this.shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.shards.frustumCulled = false;
    this.sh = { pos: new Float32Array(SN * 3), vel: new Float32Array(SN * 3), rot: new Float32Array(SN * 3), spin: new Float32Array(SN * 3), life: new Float32Array(SN), size: new Float32Array(SN), next: 0 };
    const c = new THREE.Color(), d = new THREE.Object3D(); d.scale.setScalar(0); d.updateMatrix();
    for (let i = 0; i < SN; i++) { this.shards.setMatrixAt(i, d.matrix); this.shards.setColorAt(i, c.set(0xffffff)); }
    scene.add(this.shards); this._d = d; this._c = c;

    // shockwave rings
    this.rings = [];
    const rg = new THREE.RingGeometry(0.85, 1, 64); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4030).multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      m.visible = false; scene.add(m); this.rings.push({ m, t: 0, max: 0.5, r: 3 });
    }
    this.light = new THREE.PointLight(0xffa860, 0, 8, 2); scene.add(this.light);
  }

  tracer(from, to) {
    const t = this.tracers.find(x => !x.on) || this.tracers[0];
    t.from.copy(from); t.dir.subVectors(to, from); t.dist = t.dir.length(); t.dir.divideScalar(t.dist || 1); t.s = 0; t.on = true; t.m.visible = true;
  }
  sparks(p, n, count, color, speed = 4, life = 0.4) {
    const s = this.sp, c = new THREE.Color(color);
    for (let k = 0; k < count; k++) {
      const i = s.next; s.next = (s.next + 1) % this.N;
      s.pos[i * 3] = p.x; s.pos[i * 3 + 1] = p.y; s.pos[i * 3 + 2] = p.z;
      const rx = Math.random() * 2 - 1, ry = Math.random() * 2 - 1, rz = Math.random() * 2 - 1, v = speed * (0.4 + Math.random());
      s.vel[i * 3] = (n.x + rx * 0.8) * v; s.vel[i * 3 + 1] = (n.y + ry * 0.8 + 0.3) * v; s.vel[i * 3 + 2] = (n.z + rz * 0.8) * v;
      s.base[i * 3] = c.r; s.base[i * 3 + 1] = c.g; s.base[i * 3 + 2] = c.b;
      s.life[i] = s.max[i] = life * (0.5 + Math.random() * 0.8);
    }
  }
  burst(p, count, colors, size = 1) {             // shards for a destroyed bug
    const s = this.sh;
    for (let k = 0; k < count; k++) {
      const i = s.next; s.next = (s.next + 1) % this.SN;
      s.pos[i * 3] = p.x + (Math.random() - 0.5) * 0.3 * size; s.pos[i * 3 + 1] = p.y + Math.random() * 0.2 * size; s.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * 0.3 * size;
      const a = Math.random() * Math.PI * 2, v = (1.5 + Math.random() * 3.5) * size;
      s.vel[i * 3] = Math.cos(a) * v; s.vel[i * 3 + 1] = 2 + Math.random() * 4 * size; s.vel[i * 3 + 2] = Math.sin(a) * v;
      for (let j = 0; j < 3; j++) { s.rot[i * 3 + j] = Math.random() * 6; s.spin[i * 3 + j] = (Math.random() - 0.5) * 20; }
      s.life[i] = 1.1 + Math.random() * 0.6; s.size[i] = (0.6 + Math.random() * 0.9) * size;
      this.shards.setColorAt(i, this._c.set(colors[k % colors.length]));
    }
    this.shards.instanceColor.needsUpdate = true;
  }
  ring(p, r = 3, color = 0xff4030) {
    const g = this.rings.find(x => x.t <= 0) || this.rings[0];
    g.m.position.set(p.x, 0.04, p.z); g.t = g.max = 0.45; g.r = r; g.m.material.color.set(color).multiplyScalar(3); g.m.visible = true;
  }
  muzzle(p) { this.light.position.copy(p); this.light.intensity = 30; }
  shake(a) { this.trauma = Math.min(1, this.trauma + a); }

  update(dt) {
    for (const t of this.tracers) {
      if (!t.on) continue;
      t.s += dt * 140;
      const head = Math.min(t.s, t.dist), tail = Math.max(0, head - 1.1);
      if (tail >= t.dist) { t.on = false; t.m.visible = false; continue; }
      V.copy(t.from).addScaledVector(t.dir, (head + tail) / 2);
      t.m.position.copy(V); V.copy(t.from).addScaledVector(t.dir, head); t.m.lookAt(V);
      t.m.scale.set(0.014, 0.014, Math.max(0.01, head - tail));
    }
    const s = this.sp;
    for (let i = 0; i < this.N; i++) {
      if (s.life[i] <= 0) continue;
      s.life[i] -= dt;
      const k = Math.max(0, s.life[i] / s.max[i]), f = k * k;
      s.vel[i * 3 + 1] -= 9.8 * dt;
      for (let j = 0; j < 3; j++) { s.pos[i * 3 + j] += s.vel[i * 3 + j] * dt; s.col[i * 3 + j] = s.base[i * 3 + j] * f * 3; }
      if (s.pos[i * 3 + 1] < 0.02) { s.pos[i * 3 + 1] = 0.02; s.vel[i * 3 + 1] *= -0.35; s.vel[i * 3] *= 0.6; s.vel[i * 3 + 2] *= 0.6; }
      if (s.life[i] <= 0) { s.pos[i * 3 + 1] = -50; s.col[i * 3] = s.col[i * 3 + 1] = s.col[i * 3 + 2] = 0; }
    }
    this.points.geometry.attributes.position.needsUpdate = true; this.points.geometry.attributes.color.needsUpdate = true;

    const h = this.sh, d = this._d; let moved = false;
    for (let i = 0; i < this.SN; i++) {
      if (h.life[i] <= 0) continue;
      moved = true; h.life[i] -= dt;
      h.vel[i * 3 + 1] -= 9.8 * dt;
      for (let j = 0; j < 3; j++) { h.pos[i * 3 + j] += h.vel[i * 3 + j] * dt; h.rot[i * 3 + j] += h.spin[i * 3 + j] * dt; }
      if (h.pos[i * 3 + 1] < 0.03) { h.pos[i * 3 + 1] = 0.03; h.vel[i * 3 + 1] *= -0.3; h.vel[i * 3] *= 0.55; h.vel[i * 3 + 2] *= 0.55; for (let j = 0; j < 3; j++) h.spin[i * 3 + j] *= 0.6; }
      d.position.set(h.pos[i * 3], h.pos[i * 3 + 1], h.pos[i * 3 + 2]); d.rotation.set(h.rot[i * 3], h.rot[i * 3 + 1], h.rot[i * 3 + 2]);
      d.scale.setScalar(h.life[i] > 0 ? h.size[i] * Math.min(1, h.life[i] * 3) : 0); d.updateMatrix();
      this.shards.setMatrixAt(i, d.matrix);
    }
    if (moved) this.shards.instanceMatrix.needsUpdate = true;

    for (const g of this.rings) {
      if (g.t <= 0) continue;
      g.t -= dt; const u = 1 - g.t / g.max;
      g.m.scale.setScalar(0.3 + u * g.r); g.m.material.opacity = (1 - u) * 0.9;
      if (g.t <= 0) g.m.visible = false;
    }
    this.light.intensity *= Math.exp(-dt * 30);
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
  }
}
