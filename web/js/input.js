// Touch (floating stick + look drag + a hold-to-fire button you can also drag to aim), mouse (pointer lock, drag fallback) and keyboard.
export class Input {
  constructor(el, coarse, cb) {
    this.el = el; this.coarse = coarse; this.cb = cb;
    this.mx = 0; this.my = 0;                 // stick: x strafe right, y forward
    this.lookX = 0; this.lookY = 0;           // radians since last read
    this.firing = false; this.fireId = null; this.keys = new Set();
    this.enabled = false; this.hadLock = false;
    this.stick = { id: null, x0: 0, y0: 0 }; this.look = { id: null, x: 0, y: 0 };
    this.stickEl = document.getElementById('stick'); this.knobEl = document.getElementById('knob'); this.fireEl = document.getElementById('h-fire');
    this.SENS = { touchX: 0.0062, touchY: 0.0048, mouse: 0.0022, drag: 0.0045 };

    el.addEventListener('pointerdown', e => this._down(e));
    if (this.fireEl) this.fireEl.addEventListener('pointerdown', e => this._fireDown(e));
    addEventListener('pointermove', e => this._move(e), { passive: true });
    addEventListener('pointerup', e => this._up(e)); addEventListener('pointercancel', e => this._up(e));
    addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('keydown', e => this._key(e, true)); addEventListener('keyup', e => this._key(e, false));
    addEventListener('wheel', e => { if (this.enabled) this.cb.key(e.deltaY > 0 ? 'NextWeapon' : 'PrevWeapon'); }, { passive: true });
    addEventListener('blur', () => { this.keys.clear(); this.firing = false; this._fireUp(); this.cb.blur(); });
    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === el;
      if (!locked && this.hadLock) this.cb.lockLost();
      this.hadLock = locked;
    });
  }
  get locked() { return document.pointerLockElement === this.el; }
  lock() {
    if (this.coarse || this.locked || !this.el.requestPointerLock) return;
    try { const r = this.el.requestPointerLock({ unadjustedMovement: true }); if (r && r.catch) r.catch(() => { try { this.el.requestPointerLock(); } catch (e) {} }); } catch (e) {}
  }
  unlock() { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {} }
  reset() {
    this.mx = this.my = 0; this.lookX = this.lookY = 0; this.firing = false; this._fireUp(); this.keys.clear();
    this.stick.id = this.look.id = null; this.stickEl.style.display = 'none';
  }
  read() {                                     // movement + look for this frame
    const k = this.keys;
    let f = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + this.my;
    let s = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) + this.mx;
    const m = Math.hypot(f, s); if (m > 1) { f /= m; s /= m; }
    const turn = (k.has('ArrowRight') ? 1 : 0) - (k.has('ArrowLeft') ? 1 : 0);
    const out = { f, s, lx: this.lookX, ly: this.lookY, turn, fire: this.firing || this.fireId !== null || k.has('Space') };
    this.lookX = this.lookY = 0;
    return out;
  }

  _down(e) {
    this.cb.gesture();
    if (!this.enabled) return;
    if (e.pointerType === 'mouse') { if (e.button === 0) this.firing = true; this.lock(); return; }
    try { this.el.setPointerCapture(e.pointerId); } catch (err) {}
    if (e.clientX < innerWidth * 0.42 && this.stick.id === null) {
      Object.assign(this.stick, { id: e.pointerId, x0: e.clientX, y0: e.clientY }); this.mx = this.my = 0;
      this.stickEl.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; this.knobEl.style.transform = ''; this.stickEl.style.display = 'block';
    } else if (this.look.id === null) Object.assign(this.look, { id: e.pointerId, x: e.clientX, y: e.clientY });
  }
  // the FIRE button: fires while held; the same thumb aims by dragging, unless another thumb is already aiming
  _fireDown(e) {
    e.preventDefault(); e.stopPropagation(); this.cb.gesture();
    if (!this.enabled || this.fireId !== null) return;
    this.fireId = e.pointerId; this.fireEl.classList.add('on');
    try { this.fireEl.setPointerCapture(e.pointerId); } catch (err) {}
    if (this.look.id === null) Object.assign(this.look, { id: e.pointerId, x: e.clientX, y: e.clientY });
  }
  _fireUp() { this.fireId = null; if (this.fireEl) this.fireEl.classList.remove('on'); }
  _move(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse') {
      if (this.firing && !(e.buttons & 1)) this.firing = false;   // the left button came up while another was held
      if (this.locked) { this.lookX += e.movementX * this.SENS.mouse; this.lookY += e.movementY * this.SENS.mouse; }
      else if (e.buttons) { this.lookX += e.movementX * this.SENS.drag; this.lookY += e.movementY * this.SENS.drag; }
      return;
    }
    if (e.pointerId === this.stick.id) {
      const R = 58; let ox = e.clientX - this.stick.x0, oy = e.clientY - this.stick.y0;
      const l = Math.hypot(ox, oy); if (l > R) { ox *= R / l; oy *= R / l; }
      const n = Math.min(1, l / R), k = n < 0.1 ? 0 : (n - 0.1) / 0.9, cl = Math.hypot(ox, oy) || 1;
      this.mx = ox / cl * k; this.my = -oy / cl * k;
      this.knobEl.style.transform = `translate(${ox}px,${oy}px)`;
    } else if (e.pointerId === this.look.id) {
      const dx = e.clientX - this.look.x, dy = e.clientY - this.look.y;
      this.look.x = e.clientX; this.look.y = e.clientY;
      this.lookX += dx * this.SENS.touchX; this.lookY += dy * this.SENS.touchY;
    }
  }
  _up(e) {
    if (e.pointerType === 'mouse') { this.firing = false; return; }
    if (e.pointerId === this.fireId) this._fireUp();
    if (e.pointerId === this.stick.id) { this.stick.id = null; this.mx = this.my = 0; this.stickEl.style.display = 'none'; }
    else if (e.pointerId === this.look.id) this.look.id = null;
  }
  _key(e, down) {
    const k = e.code;
    if (k === 'Space' || k.startsWith('Arrow')) e.preventDefault();
    if (!down) { this.keys.delete(k); return; }
    if (e.repeat) return;
    this.cb.gesture();
    if (this.cb.key(k)) return;               // handled as a command
    this.keys.add(k);
  }
}
