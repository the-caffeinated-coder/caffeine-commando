// Grid levels: geometry with floor/ceiling heights, baked per-vertex light, doors, triggers,
// and the world queries everything else uses (collision, ray casts, line of sight, pathfinding).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEX_SCALE, BOTTOM_ANCHORED } from './textures.js';

export const STEP = 0.45;                 // highest ledge you can walk up
const WALL = 0, FLOOR = 1, DOOR = 2;
const WALLCELL = { k: WALL, tex: 'wallSteel', floor: 0, ceil: 0 };
// doors: D opens on approach; R / U / Y need the red / blue / yellow badge; S is a secret you push; A / a / b open from a trigger;
// X and G are opened and closed by the level's script (Level 5: the descent lift's gate, the arena gate).
// A level can retexture any type with def.doorTex (e.g. an ambush door that matches its wall).
// A level's own walls and zones win over these letters (Level 2 uses Y as a wall).
const DOOR_TEX = { D: 'door', R: 'doorRed', U: 'doorBlue', Y: 'doorYellow', S: 'wallCrack', A: 'wallOffice', a: 'wallOffice', b: 'wallOffice', X: 'liftGate', G: 'gateCrypt' };
const BADGE = { R: 'red', U: 'blue', Y: 'yellow' };
// thing letters -> [enemy type, lowest difficulty it appears on]  (0 decaf, 1 regular, 2 espresso)
const SPAWN = { g: ['glitch', 0], G: ['glitch', 1], q: ['glitch', 2], w: ['crawler', 0], W: ['crawler', 1], X: ['crawler', 2], o: ['popup', 0], O: ['popup', 1], Q: ['popup', 2],
  l: ['leak', 0], L: ['leak', 1], J: ['leak', 2], c: ['race', 0], C: ['race', 1], K: ['race', 2], V: ['boss', 0] };   // each race letter is a pair of twins; V is the Code Breaker
// liquids that flow: texture -> metres of scroll per second along x (both Level 3 channels run east-west)
const FLOW = { coolant: 0.3, water: 0.08, gutter: 0.45 };
const AMB_TINT = [0.82, 0.9, 1.0];
const SIDES = [                            // [dx, dz, BL(x,z), BR(x,z), u axis sign]
  [0, -1, [0, 0], [1, 0]], [0, 1, [1, 1], [0, 1]], [-1, 0, [0, 1], [0, 0]], [1, 0, [1, 0], [1, 1]]
];

export class Level {
  constructor(def, tex, scene, difficulty) {
    this.def = def; this.tex = tex; this.scene = scene; this.diff = difficulty;
    const W = this.W = def.map[0].length, H = this.H = def.map.length;
    this.cells = [];
    for (let z = 0; z < H; z++) for (let x = 0; x < W; x++) {
      const ch = def.map[z][x];
      let c;
      if (def.walls[ch]) c = { k: WALL, tex: def.walls[ch] };
      else if (def.zones[ch]) { const zn = def.zones[ch]; c = { k: FLOOR, zone: zn, ch, floor: zn.floor, ceil: zn.ceil }; }
      else if (DOOR_TEX[ch]) c = { k: DOOR, ch };
      else c = { k: WALL, tex: 'wallSteel' };
      c.x = x; c.z = z; this.cells.push(c);
    }
    this._setupDoors();
    this.lights = def.lights.map(([x, y, z, r, i, col, fixture]) => ({ x, y, z, r, i, c: new THREE.Color(col), fixture }));
    this.group = new THREE.Group(); scene.add(this.group);
    this.materials = []; this.texMats = [];       // texMats: [material, texture key], so GORE can swap textures in place
    this.dim = 1; this.shaft = 0;                 // dim: a light level over the whole level (the descent, the lights coming up); shaft: the lift's speed (m/s, down < 0)
    this._build();
    this._things();
    this._secrets();
    this.flow = new Int16Array(W * H); this.flowSrc = -1; this.q = new Int32Array(W * H);
    this.onMessage = () => {}; this.onSecret = () => {}; this.onExit = () => {}; this.onDoor = () => {}; this.onTeleport = () => {}; this.onCycle = () => {}; this.onArena = () => {};
    this.arenaOn = false;
    this.exited = false; this.time = 0; this.teleLock = false;
    // zones that cycle on and off (the firewall): their cells' centre, and whether they're live now
    this.cycles = [];
    for (const [ch, zn] of Object.entries(def.zones)) if (zn.cycle) {
      const cs = this.cells.filter(c => c.ch === ch && c.k === FLOOR);
      this.cycles.push({ zn, on: false, x: cs.reduce((a, c) => a + c.x + 0.5, 0) / cs.length, z: cs.reduce((a, c) => a + c.z + 0.5, 0) / cs.length, mat: this.matByKey[zn.ftex] });
    }
  }
  dispose() { this.scene.remove(this.group); this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }

  cell(x, z) { return x < 0 || z < 0 || x >= this.W || z >= this.H ? WALLCELL : this.cells[z * this.W + x]; }
  at(x, z) { return this.cell(Math.floor(x), Math.floor(z)); }
  ceilOf(c) { return c.k === DOOR ? c.floor + c.door.rise : c.ceil; }

  // ---------------------------------------------------------------- doors
  _setupDoors() {
    const seen = new Set(); this.doors = [];
    for (const c of this.cells) {
      if (c.k !== DOOR) continue;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => this.cell(c.x + dx, c.z + dz)).filter(n => n.k === FLOOR);
      const best = nb.reduce((a, n) => (!a || n.floor > a.floor ? n : a), null) || { floor: 0, ceil: 3, zone: { amb: 0.2, ftex: 'floorPlate', ctex: 'ceilTile' } };
      c.floor = best.floor; c.ceil = Math.min(...nb.map(n => n.ceil), best.ceil); c.zone = best.zone;
      const l = this.cell(c.x - 1, c.z), r = this.cell(c.x + 1, c.z);
      c.axis = (l.k !== FLOOR && r.k !== FLOOR) ? 'x' : 'z';      // slab spans x: you walk through it along z
    }
    for (const c of this.cells) {
      if (c.k !== DOOR || seen.has(c)) continue;
      const g = { type: c.ch, cells: [], rise: 0, target: 0, slabs: [], push: 0, msgT: 0 };
      const stack = [c]; seen.add(c);
      while (stack.length) {
        const d = stack.pop(); g.cells.push(d); d.door = g;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.cell(d.x + dx, d.z + dz); if (n.k === DOOR && n.ch === c.ch && !seen.has(n)) { seen.add(n); stack.push(n); } }
      }
      g.h = Math.min(...g.cells.map(d => d.ceil - d.floor));
      this.doors.push(g);
    }
  }
  openDoors(type) { for (const g of this.doors) if (g.type === type) { g.target = 1; g.closing = false; this.onDoor(g); } }
  closeDoors(type) { for (const g of this.doors) if (g.type === type) { g.target = 0; g.closing = true; } }      // it drops shut and stays shut
  tryOpenFor(c, who) {                     // enemies open plain doors when they reach them
    if (c.k === DOOR && c.door.type === 'D' && c.door.target === 0) { c.door.target = 1; this.onDoor(c.door); }
  }

  updateDoors(dt, player) {
    for (const g of this.doors) {
      if (g.closing) { if (g.rise > 0) { g.rise = Math.max(0, g.rise - dt * 3.2); for (const s of g.slabs) s.position.y = g.rise; } continue; }
      if (g.target === 0 && player) {
        let near = 1e9, nc = null;
        for (const d of g.cells) { const dd = Math.hypot(d.x + 0.5 - player.x, d.z + 0.5 - player.z); if (dd < near) { near = dd; nc = d; } }
        const facing = ((nc.x + 0.5 - player.x) * (player.pushX || 0) + (nc.z + 0.5 - player.z) * (player.pushZ || 0)) / (near || 1);
        if (g.type === 'D' && near < 2.0) { g.target = 1; this.onDoor(g); }
        else if (BADGE[g.type] && near < 2.0) {
          if (player.badges.has(BADGE[g.type])) { g.target = 1; this.onDoor(g); }
          else if (g.msgT <= 0) { this.onMessage(BADGE[g.type].toUpperCase() + ' ACCESS BADGE REQUIRED', true); g.msgT = 2.5; }
        } else if (g.type === 'S' && near < 1.3 && player.pushing && facing > 0.6) {
          g.push += dt; if (g.push > 0.25) { g.target = 1; this.onDoor(g); }
        } else g.push = 0;
        g.msgT -= dt;
      }
      if (g.target > 0 && g.rise < g.h) {
        g.rise = Math.min(g.h, g.rise + dt * 2.6);
        for (const s of g.slabs) s.position.y = g.rise;
      }
    }
  }

  // ---------------------------------------------------------------- baked light
  _vis(x0, z0, x1, z1) {                    // 2D line of sight between two points through walls
    const dx = x1 - x0, dz = z1 - z0, n = Math.ceil(Math.hypot(dx, dz) / 0.35);
    for (let i = 1; i < n; i++) { const c = this.at(x0 + dx * i / n, z0 + dz * i / n); if (c.k === WALL) return false; }
    return true;
  }
  // can the camera at (x0, z0) see any of a sprite of width w at (x1, z1)? (2D, through walls only;
  // used to skip drawing sprites in other rooms)
  canSee(x0, z0, x1, z1, w) {
    const dx = x1 - x0, dz = z1 - z0, d = Math.hypot(dx, dz);
    if (d < 1.5) return true;
    const px = -dz / d * w / 2, pz = dx / d * w / 2, n = Math.ceil(d / 0.45);
    for (const k of [0, 1, -1]) {
      const ex = x1 + px * k, ez = z1 + pz * k; let ok = true;
      for (let i = 1; i < n; i++) { if (this.at(x0 + (ex - x0) * i / n, z0 + (ez - z0) * i / n).k === WALL) { ok = false; break; } }
      if (ok) return true;
    }
    return false;
  }
  light(x, y, z, out) {
    const c = this.at(x, z), amb = c.zone ? c.zone.amb : 0.15;
    let r = amb * AMB_TINT[0], g = amb * AMB_TINT[1], b = amb * AMB_TINT[2];
    for (const L of this.lights) {
      const d = Math.hypot(L.x - x, L.y - y, L.z - z);
      if (d >= L.r) continue;
      let f = (1 - d / L.r) ** 2 * L.i;
      if (!this._vis(x, z, L.x, L.z)) f *= 0.12;
      r += L.c.r * f; g += L.c.g * f; b += L.c.b * f;
    }
    out[0] = Math.min(1.3, r); out[1] = Math.min(1.3, g); out[2] = Math.min(1.3, b);
    return out;
  }
  // light level for sprites standing at a point (cached per cell)
  spriteLight(x, z) {
    const c = this.at(x, z);
    if (!c.sl) { const o = [0, 0, 0]; this.light(c.x + 0.5, c.floor + 1.0, c.z + 0.5, o); c.sl = Math.min(1.25, Math.max(0.3, 0.3 * o[0] + 0.59 * o[1] + 0.11 * o[2] + 0.08)); }   // sprites never sink into pure black
    return c.sl * this.dim;
  }

  // ---------------------------------------------------------------- geometry
  _build() {
    const B = {}, lit = [0, 0, 0]; this.matByKey = {};
    const bucket = k => B[k] || (B[k] = { pos: [], uv: [], col: [], idx: [] });
    const quad = (key, v, uvs, inward, fixed) => {      // v: 4 verts [x,y,z], CCW seen from the front; fixed: a set light level
      const b = bucket(key), base = b.pos.length / 3;
      for (let i = 0; i < 4; i++) {
        const [x, y, z] = v[i];
        b.pos.push(x, y, z); b.uv.push(uvs[i][0], uvs[i][1]);
        if (fixed) { b.col.push(fixed, fixed, fixed); continue; }
        this.light(x + inward[0], y + inward[1], z + inward[2], lit); b.col.push(lit[0], lit[1], lit[2]);
      }
      b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    };
    const scale = k => TEX_SCALE[k] || [2, 2];
    const wall = (key, c, s, y0, y1) => {                // vertical face on side s of cell c, from y0 to y1
      if (y1 - y0 < 0.001) return;
      const [dx, dz, bl, br] = SIDES[s], [su, sv0] = scale(key);
      const sv = sv0 || 2, anchored = BOTTOM_ANCHORED.has(key);
      const x0 = c.x + bl[0], z0 = c.z + bl[1], x1 = c.x + br[0], z1 = c.z + br[1];
      const u0 = (s === 0 ? x0 : s === 1 ? -x0 : s === 2 ? -z0 : z0) / su, u1 = u0 + 1 / su;
      const n = Math.max(1, Math.ceil((y1 - y0) / 1.0)), inward = [-dx * 0.03, 0, -dz * 0.03];
      for (let i = 0; i < n; i++) {
        const ya = y0 + (y1 - y0) * i / n, yb = y0 + (y1 - y0) * (i + 1) / n;
        const va = (anchored ? ya - y0 : ya) / sv, vb = (anchored ? yb - y0 : yb) / sv;
        quad(key, [[x0, ya, z0], [x1, ya, z1], [x1, yb, z1], [x0, yb, z0]], [[u0, va], [u1, va], [u1, vb], [u0, vb]], inward);
      }
    };
    for (const c of this.cells) {
      if (c.k === WALL) continue;
      const zn = c.zone, x = c.x, z = c.z, f = c.floor, ce = c.ceil;
      const fs = scale(zn.ftex)[0], cs = scale(zn.ctex)[0];
      const cin = [0.5 - 0.03, 0, 0.5 - 0.03];
      quad(zn.ftex, [[x, f, z], [x, f, z + 1], [x + 1, f, z + 1], [x + 1, f, z]],
        [[x / fs, -z / fs], [x / fs, -(z + 1) / fs], [(x + 1) / fs, -(z + 1) / fs], [(x + 1) / fs, -z / fs]], [0.02, 0.05, 0.02], c.k === FLOOR && zn.glow);
      quad(zn.ctex, [[x, ce, z], [x + 1, ce, z], [x + 1, ce, z + 1], [x, ce, z + 1]],
        [[x / cs, z / cs], [(x + 1) / cs, z / cs], [(x + 1) / cs, (z + 1) / cs], [x / cs, (z + 1) / cs]], [0.02, -0.05, 0.02], zn.sky ? 1 : 0);
      for (let s = 0; s < 4; s++) {
        const [dx, dz] = SIDES[s], n = this.cell(x + dx, z + dz);
        if (n.k === WALL) wall(c.k === DOOR ? 'track' : n.tex, c, s, f, ce);
        else {
          if (n.floor > f) wall(n.zone.side || 'wallConcrete', c, s, f, Math.min(n.floor, ce));
          if (n.ceil < ce) wall(zn.upper || n.zone.upper || 'wallSteel', c, s, Math.max(n.ceil, f), ce);
        }
      }
    }
    for (const [key, b] of Object.entries(B)) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
      g.setIndex(b.idx);
      const m = new THREE.MeshBasicMaterial({ map: this.tex[key], vertexColors: true, fog: key !== 'skyNight' });
      this.materials.push(m); this.matByKey[key] = m; this.texMats.push([m, key]); this.group.add(new THREE.Mesh(g, m));
      if (FLOW[key]) (this.flows || (this.flows = [])).push([key, FLOW[key] / (TEX_SCALE[key] || [2])[0]]);
    }
    this._buildDoors();
    this._buildFixtures();
    const gate = this.def.arena && this.def.arena.gate;          // the arena gate starts open
    for (const g of this.doors) if (g.type === gate) { g.rise = g.h; g.target = 1; for (const s of g.slabs) s.position.y = g.h; }
  }

  _buildDoors() {
    const lit = [0, 0, 0];
    for (const g of this.doors) {
      const key = (this.def.doorTex || {})[g.type] || DOOR_TEX[g.type], mat = new THREE.MeshBasicMaterial({ map: this.tex[key], vertexColors: true });
      this.materials.push(mat); this.texMats.push([mat, key]);
      g.cells.forEach((d, i) => {
        const h = d.ceil - d.floor, T = 0.22;
        const geo = new THREE.BoxGeometry(d.axis === 'x' ? 1 : T, h, d.axis === 'x' ? T : 1);
        geo.translate(d.x + 0.5, d.floor + h / 2, d.z + 0.5);
        // texture runs across the whole door group (2 m per repeat), stretched to its height
        const uv = geo.attributes.uv, along = d.axis === 'x' ? d.x : d.z, start = Math.min(...g.cells.map(c => d.axis === 'x' ? c.x : c.z));
        for (let k = 0; k < uv.count; k++) { const u = uv.getX(k); uv.setX(k, ((along - start) + u) / 2); }
        this.light(d.x + 0.5, d.floor + 1.2, d.z + 0.5, lit);
        const col = new Float32Array(geo.attributes.position.count * 3);
        for (let k = 0; k < col.length; k += 3) { col[k] = lit[0]; col[k + 1] = lit[1]; col[k + 2] = lit[2]; }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        const m = new THREE.Mesh(geo, mat); this.group.add(m); g.slabs.push(m);
      });
    }
  }

  _buildFixtures() {                       // light fittings, merged into one mesh per colour to keep draw calls low
    const parts = new Map(), add = (key, geo) => { const l = parts.get(key) || []; l.push(geo); parts.set(key, l); };
    for (const L of this.lights) {
      const hex = L.c.getHex();
      if (L.fixture === 'tube') {
        add(hex, new THREE.BoxGeometry(1.8, 0.06, 0.22).translate(L.x, L.y - 0.03, L.z));
        add('housing', new THREE.BoxGeometry(2.0, 0.03, 0.34).translate(L.x, L.y + 0.005, L.z));
      } else if (L.fixture === 'beacon' || L.fixture === 'lamp') add(hex, new THREE.BoxGeometry(0.22, 0.22, 0.22).translate(L.x, L.y, L.z));
    }
    for (const [key, list] of parts) {
      const mat = key === 'housing' ? new THREE.MeshBasicMaterial({ color: 0x23272e }) : new THREE.MeshBasicMaterial({ color: new THREE.Color(key).multiplyScalar(1.15), fog: false });
      this.group.add(new THREE.Mesh(mergeGeometries(list, false), mat));
    }
  }
  setFlash(k) { for (const m of this.materials) m.color.setScalar((m.userData.base ?? 1) * (1 + k) * this.dim); }
  // GORE: swap every surface's texture for the one under the same key in tex (main.js hands in the gore or clean set)
  retexture(tex) { this.tex = tex; for (const [m, key] of this.texMats) { m.map = tex[key]; m.needsUpdate = true; } }
  // flowing liquids scroll their texture (the textures are shared, so only liquids may do this);
  // cycling zones (the firewall) go live for cycle[0] s, then rest for cycle[1] s, blinking just before they go live
  animate(dt) {
    this.time += dt;
    if (this.flows) for (const [k, v] of this.flows) { const t = this.tex[k]; t.offset.x = (t.offset.x - v * dt) % 1; }
    if (this.shaft && this.tex.wallShaft) { const t = this.tex.wallShaft; t.offset.y = (t.offset.y + this.shaft * dt / 2) % 1; }   // the shaft going past the lift
    for (const cy of this.cycles) {
      const [on, off] = cy.zn.cycle, ph = this.time % (on + off), live = ph < on;
      if (live && !cy.on) this.onCycle(cy);
      cy.on = live;
      if (cy.mat) cy.mat.userData.base = live ? 1 : ph > on + off - 0.4 ? (Math.floor(ph * 14) & 1 ? 0.75 : 0.3) : 0.22;
    }
  }
  live(zn) { if (!zn.cycle) return true; const [on, off] = zn.cycle; return this.time % (on + off) < on; }
  // damage per tick for standing in a hurt zone (hot coolant, a live firewall), by difficulty; 0 if none
  hazard(e) {
    const c = this.at(e.x, e.z);
    return c.k === FLOOR && c.zone.hurt && e.y < c.floor + 0.05 && this.live(c.zone) ? c.zone.hurt[this.diff] : 0;
  }

  // ---------------------------------------------------------------- things
  _things() {
    this.start = { x: 2, z: 2, a: 0 }; this.spawns = []; this.items = [];
    for (const [k, x, z, a] of this.def.things) {
      if (k === 'P') this.start = { x, z, a };
      else if (SPAWN[k]) { if (this.diff >= SPAWN[k][1]) this.spawns.push({ type: SPAWN[k][0], x, z, a }); }
      else this.items.push({ k, x, z });
    }
  }
  _secrets() {
    const seen = new Set(); this.secretAreas = [];
    for (const c of this.cells) {
      if (c.k !== FLOOR || !c.zone.secret || seen.has(c)) continue;
      const area = { found: false }, stack = [c]; seen.add(c);
      while (stack.length) { const s = stack.pop(); s.secretArea = area; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = this.cell(s.x + dx, s.z + dz); if (n.k === FLOOR && n.zone.secret && !seen.has(n)) { seen.add(n); stack.push(n); } } }
      this.secretAreas.push(area);
    }
  }
  get secretsFound() { return this.secretAreas.filter(a => a.found).length; }
  checkTriggers(player) {
    const c = this.at(player.x, player.z);
    if (c.secretArea && !c.secretArea.found) { c.secretArea.found = true; this.onSecret(); }
    if (c.zone && c.zone.exit && !this.exited) { this.exited = true; this.onExit(); }
    if (c.zone && c.zone.arena && !this.arenaOn) { this.arenaOn = true; this.onArena(); }
    // router pads: step on one and you're sent to its destination [x, z, facing] (never another pad)
    if (c.zone && c.zone.tele) { if (!this.teleLock) { this.teleLock = true; this.onTeleport(c.zone.tele, c); } }
    else this.teleLock = false;
  }

  // ---------------------------------------------------------------- collision
  blocked(c, h, height = 1.7) {
    if (c.k === WALL) return true;
    if (c.floor - h > STEP) return true;
    return this.ceilOf(c) - Math.max(h, c.floor) < height;
  }
  // push a circle out of blocked cells; e.y is its current floor height
  resolve(e, r, height) {
    for (let pass = 0; pass < 2; pass++) {
      const x0 = Math.floor(e.x - r), x1 = Math.floor(e.x + r), z0 = Math.floor(e.z - r), z1 = Math.floor(e.z + r);
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const c = this.cell(x, z);
        if (!this.blocked(c, e.y, height)) continue;
        const cx = Math.max(x, Math.min(e.x, x + 1)), cz = Math.max(z, Math.min(e.z, z + 1));
        let dx = e.x - cx, dz = e.z - cz; const d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue;
        if (d2 > 1e-9) { const d = Math.sqrt(d2), k = (r - d) / d; e.x += dx * k; e.z += dz * k; }
        else { const o = [e.x - x, x + 1 - e.x, e.z - z, z + 1 - e.z], m = Math.min(...o); if (m === o[0]) e.x = x - r; else if (m === o[1]) e.x = x + 1 + r; else if (m === o[2]) e.z = z - r; else e.z = z + 1 + r; }
      }
    }
  }
  // floor height under a circle: the highest floor it overlaps that it could stand on
  groundAt(x, z, r, h) {
    let g = -1e9;
    for (const [ox, oz] of [[0, 0], [r * 0.7, 0], [-r * 0.7, 0], [0, r * 0.7], [0, -r * 0.7]]) {
      const c = this.at(x + ox, z + oz);
      if (c.k !== WALL && c.floor - h <= STEP + 0.01) g = Math.max(g, c.floor);
    }
    return g === -1e9 ? this.at(x, z).floor : g;
  }

  // ---------------------------------------------------------------- rays
  // 3D ray through the grid. Returns hit distance (or maxT); writes the surface normal.
  ray(ox, oy, oz, dx, dy, dz, maxT, nOut) {
    let ix = Math.floor(ox), iz = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = Math.abs(dx) > 1e-9 ? Math.abs(1 / dx) : 1e9, tdz = Math.abs(dz) > 1e-9 ? Math.abs(1 / dz) : 1e9;
    let tmx = Math.abs(dx) > 1e-9 ? ((sx > 0 ? ix + 1 - ox : ox - ix) * tdx) : 1e9;
    let tmz = Math.abs(dz) > 1e-9 ? ((sz > 0 ? iz + 1 - oz : oz - iz) * tdz) : 1e9;
    let t0 = 0, nx = 0, nz = 0, set = (x, y, z) => { if (nOut) { nOut.x = x; nOut.y = y; nOut.z = z; } };
    for (let i = 0; i < 256; i++) {
      const c = this.cell(ix, iz);
      if (c.k === WALL) { set(nx, 0, nz); return t0; }
      const t1 = Math.min(tmx, tmz, maxT), lo = c.floor, hi = this.ceilOf(c);
      const y0 = oy + dy * t0;
      if (i > 0 && (y0 < lo || y0 > hi)) { set(nx, 0, nz); return t0; }        // hit a riser or a lowered ceiling / door
      if (dy < 0) { const t = (lo - oy) / dy; if (t >= t0 && t <= t1) { set(0, 1, 0); return t; } }
      if (dy > 0) { const t = (hi - oy) / dy; if (t >= t0 && t <= t1) { set(0, -1, 0); return t; } }
      if (t1 >= maxT) { set(0, 0, 0); return maxT; }
      if (tmx < tmz) { t0 = tmx; tmx += tdx; ix += sx; nx = -sx; nz = 0; } else { t0 = tmz; tmz += tdz; iz += sz; nx = 0; nz = -sz; }
    }
    return maxT;
  }
  sight(x0, y0, z0, x1, y1, z1) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, d = Math.hypot(dx, dy, dz) || 1e-6;
    return this.ray(x0, y0, z0, dx / d, dy / d, dz / d, d) >= d - 0.05;
  }

  // ---------------------------------------------------------------- pathfinding
  passable(a, b) {                           // can something walk from cell a into cell b?
    if (b.k === WALL) return false;
    if (b.k === DOOR && b.door.rise < 1.8 && b.door.type !== 'D') return false;
    if (b.floor - a.floor > STEP) return false;
    return b.ceil - Math.max(a.floor, b.floor) >= 1.2;
  }
  updateFlow(px, pz) {
    const W = this.W, s = Math.floor(pz) * W + Math.floor(px);
    if (s === this.flowSrc) return;
    this.flowSrc = s;
    const { flow, q } = this; flow.fill(-1);
    let h = 0, t = 0; flow[s] = 0; q[t++] = s;
    while (h < t) {
      const ci = q[h++], c = this.cells[ci], d = flow[ci] + 1;
      for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oz) continue;
        const n = this.cell(c.x + ox, c.z + oz); if (n.k === WALL) continue;
        const ni = n.z * W + n.x; if (flow[ni] >= 0) continue;
        if (!this.passable(n, c)) continue;                       // flow points from n toward c
        if (ox && oz && (!this.passable(n, this.cell(c.x, n.z)) || !this.passable(n, this.cell(n.x, c.z)))) continue;
        flow[ni] = d; q[t++] = ni;
      }
    }
  }
  pathDist(x, z) { const v = this.flow[Math.floor(z) * this.W + Math.floor(x)]; return v < 0 ? 1e9 : v; }
  // can a body of radius r walk straight from a to b?
  walkLine(x0, z0, x1, z1, r) {
    const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz), n = Math.ceil(L / 0.3) + 1, px = -dz / (L || 1) * r, pz = dx / (L || 1) * r;
    for (const [ox, oz] of [[0, 0], [px, pz], [-px, -pz]]) {
      let prev = this.at(x0 + ox, z0 + oz);
      for (let i = 1; i <= n; i++) {
        const c = this.at(x0 + ox + dx * i / n, z0 + oz + dz * i / n);
        if (c !== prev) { if (!this.passable(prev, c) || (c.k === DOOR && c.door.rise < 1.8)) return false; prev = c; }
      }
    }
    return true;
  }
  steer(x, z, px, pz, r, out) {
    if (this.walkLine(x, z, px, pz, r)) { const dx = px - x, dz = pz - z, l = Math.hypot(dx, dz) || 1; out.x = dx / l; out.z = dz / l; out.door = null; return out; }
    const W = this.W; let c = this.at(x, z), tg = null; const start = c;
    for (let k = 0; k < 8; k++) {
      let best = this.flow[c.z * W + c.x]; if (best < 0) best = 1e9; let bc = c;
      for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
        if (!ox && !oz) continue;
        const n = this.cell(c.x + ox, c.z + oz), v = n.k === WALL ? -1 : this.flow[n.z * W + n.x];
        if (v >= 0 && v < best && this.passable(c, n) && !(ox && oz && (!this.passable(c, this.cell(n.x, c.z)) || !this.passable(c, this.cell(c.x, n.z))))) { best = v; bc = n; }
      }
      if (bc === c) break;
      c = bc;
      if (this.walkLine(x, z, c.x + 0.5, c.z + 0.5, r)) tg = c; else { if (!tg) tg = c; break; }
    }
    out.door = tg && tg.k === DOOR ? tg : null;
    if (!tg) { const dx = px - x, dz = pz - z, l = Math.hypot(dx, dz) || 1; out.x = dx / l; out.z = dz / l; return out; }
    const tx = tg.x + 0.5 - x, tz = tg.z + 0.5 - z, l = Math.hypot(tx, tz) || 1; out.x = tx / l; out.z = tz / l;
    return out;
  }
}
