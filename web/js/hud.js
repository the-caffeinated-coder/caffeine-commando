// HUD and overlays (DOM over the canvas).
const $ = id => document.getElementById(id);

export class Hud {
  constructor() {
    this.el = { coffee: $('coffee'), fill: $('cfill'), num: $('cnum'), score: $('snum'), best: $('sbest'), cross: $('cross'), hit: $('hitmark'),
                vign: $('vign'), stats: $('stats'), ov: $('overlay'), ovIn: $('ov'), toast: $('toast'), hud: $('hudwrap'), q: $('bq'), snd: $('bsnd'), pause: $('bpause') };
    this.last = {}; this._toastT = 0; this._hitT = 0;
  }
  show(v) { this.el.hud.style.display = v ? '' : 'none'; }
  set(hp, kills, best, aimed, hurt) {
    const L = this.last, e = this.el;
    if (L.hp !== hp) { L.hp = hp; e.fill.style.width = Math.max(0, hp) + '%'; e.num.textContent = Math.max(0, Math.ceil(hp)); e.coffee.classList.toggle('low', hp < 30); }
    if (L.kills !== kills) { L.kills = kills; e.score.textContent = kills; }
    if (L.best !== best) { L.best = best; e.best.textContent = 'BEST ' + best; }
    if (L.aimed !== aimed) { L.aimed = aimed; e.cross.classList.toggle('on', aimed); }
    const v = +(Math.min(1, hurt) * 0.95).toFixed(2); if (L.v !== v) { L.v = v; e.vign.style.opacity = v; }
  }
  hitMark(kill) {
    const h = this.el.hit; h.classList.remove('on', 'kill'); void h.offsetWidth; h.classList.add('on'); if (kill) h.classList.add('kill');
  }
  stats(txt) { this.el.stats.textContent = txt; }
  overlay(html) { this.el.ovIn.innerHTML = html; this.el.ov.classList.remove('hide'); }
  hideOverlay() { this.el.ov.classList.add('hide'); }
  toast(msg) { const t = this.el.toast; t.textContent = msg; t.classList.add('on'); clearTimeout(this._toastT); this._toastT = setTimeout(() => t.classList.remove('on'), 1300); }
}
