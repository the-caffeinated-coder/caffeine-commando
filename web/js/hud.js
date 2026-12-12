// HUD and menus (DOM over the canvas, pixel font, hard shadows).
const $ = id => document.getElementById(id);

export class Hud {
  constructor() {
    this.e = { hud: $('hud'), hp: $('h-hp'), hpbar: $('h-hpbar'), left: $('h-left'), wname: $('h-wname'), ammo: $('h-ammo'), kills: $('h-kills'),
      badges: $('h-badges'), msgs: $('h-msgs'), cross: $('h-cross'), vign: $('vign'), flash: $('pickflash'), stats: $('stats'),
      ov: $('overlay'), ovIn: $('ov'), toast: $('toast'), px: $('b-px'), snd: $('b-snd'), auto: $('b-auto'), pause: $('b-pause'), weapon: $('h-right') };
    this.last = {}; this.msgs = [];
  }
  show(v) { this.e.hud.style.display = v ? '' : 'none'; }
  set(p, kills, total, wname, ammo, aimed) {
    const L = this.last, e = this.e, hp = Math.ceil(Math.max(0, p.hp));
    if (L.hp !== hp) { L.hp = hp; e.hp.textContent = hp; e.hpbar.style.width = Math.min(100, hp) + '%'; e.left.classList.toggle('low', hp <= 25); }
    if (L.w !== wname) { L.w = wname; e.wname.textContent = wname; }
    if (L.a !== ammo) { L.a = ammo; e.ammo.textContent = ammo; }
    const k = kills + '/' + total; if (L.k !== k) { L.k = k; e.kills.textContent = 'BUGS ' + k; }
    const b = [...p.badges].join(); if (L.b !== b) { L.b = b; e.badges.innerHTML = [...p.badges].map(c => `<i class="badge ${c}"></i>`).join(''); }
    if (L.aim !== aimed) { L.aim = aimed; e.cross.classList.toggle('on', aimed); }
    const v = +(Math.min(1, p.hurtT) * 0.85).toFixed(2); if (L.v !== v) { L.v = v; e.vign.style.opacity = v; }
  }
  message(t) {
    const d = document.createElement('div'); d.textContent = t; this.e.msgs.prepend(d);
    while (this.e.msgs.children.length > 4) this.e.msgs.lastChild.remove();
    setTimeout(() => d.classList.add('fade'), 2600); setTimeout(() => d.remove(), 3200);
  }
  clearMessages() { this.e.msgs.innerHTML = ''; }
  pickupFlash() { const f = this.e.flash; f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
  stats(t) { this.e.stats.textContent = t; }
  overlay(html) { this.e.ovIn.innerHTML = html; this.e.ov.classList.remove('hide'); const b = this.e.ovIn.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  hideOverlay() { this.e.ov.classList.add('hide'); }
  get overlayOpen() { return !this.e.ov.classList.contains('hide'); }
  toast(t) { const el = this.e.toast; el.textContent = t; el.classList.add('on'); clearTimeout(this._t); this._t = setTimeout(() => el.classList.remove('on'), 1300); }
}
