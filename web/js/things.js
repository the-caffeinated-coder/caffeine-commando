// Pickups and decorations: sprites that bob, glow with the room light and get collected.
import { spriteMesh, setFrame } from './sprites.js';

const PICKUP = {
  h: { label: 'COFFEE +10', ok: p => p.hp < 100, give: p => { p.hp = Math.min(100, p.hp + 10); } },
  H: { label: 'TRAVEL MUG +25', ok: p => p.hp < 100, give: p => { p.hp = Math.min(100, p.hp + 25); } },
  b: { label: 'BEANS +4', ok: p => p.ammo.beans < p.maxAmmo.beans, give: p => { p.ammo.beans = Math.min(p.maxAmmo.beans, p.ammo.beans + 4); } },
  B: { label: 'CRATE OF BEANS +12', ok: p => p.ammo.beans < p.maxAmmo.beans, give: p => { p.ammo.beans = Math.min(p.maxAmmo.beans, p.ammo.beans + 12); } },
  F: { label: 'YOU GOT THE FRENCH PRESS!', weapon: 'press', ok: () => true, give: p => { p.ammo.beans = Math.min(p.maxAmmo.beans, p.ammo.beans + 8); p.giveWeapon('press'); } },
  r: { label: 'RED ACCESS BADGE', ok: () => true, give: p => { p.badges.add('red'); } },
  u: { label: 'BLUE ACCESS BADGE', ok: () => true, give: p => { p.badges.add('blue'); } },
  n: { label: 'GROUNDS +20', ok: p => p.ammo.grounds < p.maxAmmo.grounds, give: p => { p.ammo.grounds = Math.min(p.maxAmmo.grounds, p.ammo.grounds + 20); } },
  N: { label: 'TIN OF GROUNDS +50', ok: p => p.ammo.grounds < p.maxAmmo.grounds, give: p => { p.ammo.grounds = Math.min(p.maxAmmo.grounds, p.ammo.grounds + 50); } },
  Z: { label: 'YOU GOT THE GRINDER!', weapon: 'grinder', ok: () => true, give: p => { p.ammo.grounds = Math.min(p.maxAmmo.grounds, p.ammo.grounds + 40); p.giveWeapon('grinder'); } },
  y: { label: 'YELLOW ACCESS BADGE', ok: () => true, give: p => { p.badges.add('yellow'); } },
  D: { label: 'YOU GOT THE DARK ROAST!', weapon: 'roast', ok: () => true, give: p => { p.ammo.pods = Math.min(p.maxAmmo.pods, p.ammo.pods + 6); p.giveWeapon('roast'); } },
  e: { label: 'PODS +3', ok: p => p.ammo.pods < p.maxAmmo.pods, give: p => { p.ammo.pods = Math.min(p.maxAmmo.pods, p.ammo.pods + 3); } },
  E: { label: 'SLEEVE OF PODS +10', ok: p => p.ammo.pods < p.maxAmmo.pods, give: p => { p.ammo.pods = Math.min(p.maxAmmo.pods, p.ammo.pods + 10); } }
};
const SOLID = { m: 0.42, d: 0.34, k: 0.3, j: 0.3 };   // decorations you can't walk through: radius (k, j: what hangs on Level 5's hooks)
export const REACH = 1.4;                       // you take an item within this distance (12-12: was 0.8), if no wall is in the way

export class Things {
  constructor({ scene, level, sheets, sound, gore = false }) {
    Object.assign(this, { scene, level, sound, sheets });
    this.items = []; this.solids = [];
    for (const it of level.items) {
      const sh = (gore && sheets[it.k + 'Gore']) || sheets[it.k]; if (!sh) continue;
      const m = spriteMesh(sh.tex, sh.size, sh.anchor); setFrame(m, sh.cols, 1, sh.col, 0);
      const y = level.at(it.x, it.z).floor;
      m.position.set(it.x, y, it.z); scene.add(m);
      const obj = { ...it, y, m, phase: Math.random() * 6, deco: !PICKUP[it.k] };
      if (SOLID[it.k]) this.solids.push({ x: it.x, z: it.z, r: SOLID[it.k] });
      this.items.push(obj);
    }
    this.onPickup = () => {};
  }
  dispose() { for (const it of this.items) this.scene.remove(it.m); this.items = []; }
  // GORE on or off: decorations with a ...Gore twin in the same sheet show that cell instead
  setGore(gore) {
    for (const it of this.items) { const g = this.sheets[it.k + 'Gore']; if (!g) continue; const sh = gore ? g : this.sheets[it.k]; setFrame(it.m, sh.cols, 1, sh.col, 0); }
  }
  // push a circle out of solid decorations
  push(e, r) {
    for (const s of this.solids) {
      const dx = e.x - s.x, dz = e.z - s.z, d = Math.hypot(dx, dz), min = r + s.r;
      if (d < min && d > 1e-5) { e.x = s.x + dx / d * min; e.z = s.z + dz / d * min; }
    }
  }
  update(dt, t, player, camera, flash) {
    const cam = camera.position;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      it.m.visible = this.level.canSee(cam.x, cam.z, it.x, it.z, 1.0);       // skip sprites in other rooms
      it.m.rotation.y = Math.atan2(cam.x - it.x, cam.z - it.z);
      if (!it.deco) it.m.position.y = it.y + 0.06 + Math.sin(t * 3 + it.phase) * 0.05;
      it.m.material.color.setScalar(this.level.spriteLight(it.x, it.z) * (it.deco ? 1 : 1.25) * (1 + flash));
      if (it.deco || !player.alive) continue;
      const P = PICKUP[it.k];
      if (Math.hypot(player.x - it.x, player.z - it.z) < REACH && Math.abs(player.y - it.y) < 1.0 && P.ok(player) && this.level._vis(player.x, player.z, it.x, it.z)) {
        P.give(player); this.scene.remove(it.m); this.items.splice(i, 1);
        P.weapon ? this.sound.weapon() : this.sound.pickup();
        this.onPickup(it.k, P.label);
      }
    }
  }
}
