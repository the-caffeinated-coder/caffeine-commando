// Collision (circles vs axis-aligned boxes), ray casts and flow-field pathfinding.
export class World {
  constructor(half, height) {
    this.half = half; this.height = height;
    this.boxes = [];             // {x0,x1,z0,z1,y0,y1}
    this.cell = 0.5;
    this.n = Math.round(half * 2 / this.cell);
    this.navs = {};              // pad -> {blocked, flow, src}
  }
  addBox(cx, cz, sx, sz, y0, y1) { this.boxes.push({ x0: cx - sx / 2, x1: cx + sx / 2, z0: cz - sz / 2, z1: cz + sz / 2, y0, y1 }); }

  // push a circle out of every box and keep it inside the room
  resolve(p, r) {
    const h = this.half - r;
    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.boxes) {
        if (b.y0 > 0.4) continue;
        const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1));
        let dx = p.x - cx, dz = p.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; }
        else {                                   // centre inside the box: leave by the nearest face
          const o = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = Math.min(...o);
          if (m === o[0]) p.x = b.x0 - r; else if (m === o[1]) p.x = b.x1 + r; else if (m === o[2]) p.z = b.z0 - r; else p.z = b.z1 + r;
        }
      }
      p.x = Math.max(-h, Math.min(h, p.x)); p.z = Math.max(-h, Math.min(h, p.z));
    }
  }

  // 3D ray against boxes, floor, ceiling and walls. Returns distance (or maxT) and writes the normal.
  ray(ox, oy, oz, dx, dy, dz, maxT, nOut) {
    let best = maxT, nx = 0, ny = 0, nz = 0;
    const H = this.half;
    if (dy < 0) { const t = -oy / dy; if (t < best) { best = t; nx = 0; ny = 1; nz = 0; } }
    if (dy > 0) { const t = (this.height - oy) / dy; if (t < best) { best = t; nx = 0; ny = -1; nz = 0; } }
    if (dx > 0) { const t = (H - ox) / dx; if (t < best) { best = t; nx = -1; ny = 0; nz = 0; } }
    if (dx < 0) { const t = (-H - ox) / dx; if (t < best) { best = t; nx = 1; ny = 0; nz = 0; } }
    if (dz > 0) { const t = (H - oz) / dz; if (t < best) { best = t; nx = 0; ny = 0; nz = -1; } }
    if (dz < 0) { const t = (-H - oz) / dz; if (t < best) { best = t; nx = 0; ny = 0; nz = 1; } }
    for (const b of this.boxes) {
      let t0 = 0, t1 = best, ax = 0;
      // slabs: x, y, z
      for (let a = 0; a < 3; a++) {
        const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz;
        const lo = a === 0 ? b.x0 : a === 1 ? b.y0 : b.z0, hi = a === 0 ? b.x1 : a === 1 ? b.y1 : b.z1;
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = Infinity; break; } continue; }
        let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
        if (ta > t0) { t0 = ta; ax = a; }
        if (tb < t1) t1 = tb;
        if (t0 > t1) break;
      }
      if (t0 <= t1 && t0 > 0 && t0 < best) {
        best = t0; nx = ny = nz = 0;
        const d = ax === 0 ? dx : ax === 1 ? dy : dz, s = d > 0 ? -1 : 1;
        if (ax === 0) nx = s; else if (ax === 1) ny = s; else nz = s;
      }
    }
    if (nOut) { nOut.x = nx; nOut.y = ny; nOut.z = nz; }
    return best;
  }

  // ground-level line of sight for movement (boxes taller than minH, grown by pad)
  clear2D(x0, z0, x1, z1, pad, minH = 0.5) {
    const dx = x1 - x0, dz = z1 - z0;
    for (const b of this.boxes) {
      if (b.y1 < minH || b.y0 > 0.4) continue;
      let t0 = 0, t1 = 1;
      for (let a = 0; a < 2; a++) {
        const o = a ? z0 : x0, d = a ? dz : dx, lo = (a ? b.z0 : b.x0) - pad, hi = (a ? b.z1 : b.x1) + pad;
        if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 2; break; } continue; }
        let ta = (lo - o) / d, tb = (hi - o) / d; if (ta > tb) { const s = ta; ta = tb; tb = s; }
        t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); if (t0 > t1) break;
      }
      if (t0 <= t1) return false;
    }
    return true;
  }

  free(x, z, pad) {
    const h = this.half - pad;
    if (x < -h || x > h || z < -h || z > h) return false;
    for (const b of this.boxes) if (b.y0 < 0.4 && x > b.x0 - pad && x < b.x1 + pad && z > b.z0 - pad && z < b.z1 + pad) return false;
    return true;
  }

  // ---- flow field toward the player, one per body size
  _nav(pad) {
    let nv = this.navs[pad];
    if (!nv) {
      const N = this.n, blocked = new Uint8Array(N * N);
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) blocked[j * N + i] = this.free(this.cx(i), this.cx(j), pad) ? 0 : 1;
      nv = this.navs[pad] = { blocked, flow: new Int16Array(N * N), q: new Int32Array(N * N), src: -1 };
    }
    return nv;
  }
  cx(i) { return -this.half + (i + 0.5) * this.cell; }
  ci(x) { return Math.max(0, Math.min(this.n - 1, Math.floor((x + this.half) / this.cell))); }

  updateFlow(px, pz, pad) {
    const nv = this._nav(pad), N = this.n;
    let s = this.ci(pz) * N + this.ci(px);
    if (s === nv.src) return;
    nv.src = s;
    if (nv.blocked[s]) {                     // player hugging a wall: start from the nearest open cell
      let bestD = 1e9;
      for (let k = 0; k < N * N; k++) if (!nv.blocked[k]) { const d = (this.cx(k % N) - px) ** 2 + (this.cx(k / N | 0) - pz) ** 2; if (d < bestD) { bestD = d; s = k; } }
    }
    const { flow, q, blocked } = nv; flow.fill(-1);
    let h = 0, t = 0; flow[s] = 0; q[t++] = s;
    while (h < t) {
      const c = q[h++], ci = c % N, cj = c / N | 0, d = flow[c] + 1;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        const ni = ci + ox, nj = cj + oy; if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const n = nj * N + ni; if (blocked[n] || flow[n] >= 0) continue;
        if (ox && oy && (blocked[cj * N + ni] || blocked[nj * N + ci])) continue;
        flow[n] = d; q[t++] = n;
      }
    }
  }

  // unit direction an enemy should walk to reach the player
  steer(x, z, px, pz, pad, out) {
    if (this.clear2D(x, z, px, pz, pad * 0.9)) { const dx = px - x, dz = pz - z, l = Math.hypot(dx, dz) || 1; out.x = dx / l; out.z = dz / l; return out; }
    const nv = this._nav(pad), N = this.n, { flow } = nv;
    const c0 = this.ci(z) * N + this.ci(x);
    let c = c0, tg = -1;
    for (let k = 0; k < 8; k++) {
      const ci = c % N, cj = c / N | 0; let bv = flow[c] < 0 ? 1e9 : flow[c], bc = c;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
        const ni = ci + ox, nj = cj + oy; if ((!ox && !oy) || ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const n = nj * N + ni, v = flow[n];
        if (v >= 0 && v < bv && !(ox && oy && (nv.blocked[cj * N + ni] || nv.blocked[nj * N + ci]))) { bv = v; bc = n; }
      }
      if (bc === c) break;
      c = bc;
      if (this.clear2D(x, z, this.cx(c % N), this.cx(c / N | 0), pad * 0.9)) tg = c; else if (tg >= 0) break;
    }
    if (tg < 0) tg = c !== c0 ? c : c0;
    const tx = this.cx(tg % N) - x, tz = this.cx(tg / N | 0) - z, l = Math.hypot(tx, tz);
    if (l < 1e-4) { const dx = px - x, dz = pz - z, m = Math.hypot(dx, dz) || 1; out.x = dx / m; out.z = dz / m; }
    else { out.x = tx / l; out.z = tz / l; }
    return out;
  }
}
