// Synthesized sound: no audio files. Positional sounds pan and fade with distance.
export class Sound {
  constructor() { this.ctx = null; this.on = true; this.lx = 0; this.lz = 0; this.lyaw = 0; }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      const c = this.ctx;
      this.master = c.createGain(); this.master.gain.value = this.on ? 0.8 : 0;
      const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(c.destination);
      const n = c.sampleRate * 2 | 0; this.noise = c.createBuffer(1, n, c.sampleRate);
      const d = this.noise.getChannelData(0); let b = 0;
      for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = i & 1 ? w : b * 3.5; }
      this._hum();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  setOn(v) { this.on = v; if (this.master) this.master.gain.setTargetAtTime(v ? 0.8 : 0, this.ctx.currentTime, 0.05); }
  listener(x, z, yaw) { this.lx = x; this.lz = z; this.lyaw = yaw; }
  get ready() { return this.ctx && this.ctx.state === 'running'; }

  _out(x, z) {                                  // gain + pan node for a world position (or centred)
    const c = this.ctx, g = c.createGain(), p = c.createStereoPanner ? c.createStereoPanner() : null;
    if (x !== undefined) {
      const dx = x - this.lx, dz = z - this.lz, d = Math.hypot(dx, dz);
      g.gain.value = 1 / (1 + d * 0.18);
      if (p) p.pan.value = Math.max(-0.9, Math.min(0.9, (dx * Math.cos(this.lyaw) - dz * Math.sin(this.lyaw)) / (d + 1)));
    }
    if (p) { g.connect(p); p.connect(this.master); } else g.connect(this.master);
    return g;
  }
  _osc(type, f0, f1, dur, vol, out, t0 = 0) {
    const c = this.ctx, t = c.currentTime + t0, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.03);
  }
  _noise(type, f0, f1, q, dur, vol, out, t0 = 0) {
    const c = this.ctx, t = c.currentTime + t0, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  }
  _hum() {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = 'lowpass'; f.frequency.value = 220; g.gain.value = 0.05;
    s.connect(f); f.connect(g); g.connect(this.master); s.start();
    for (const [hz, v] of [[50, 0.018], [100.4, 0.012], [7100, 0.0012]]) { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = hz; og.gain.value = v; o.connect(og); og.connect(this.master); o.start(); }
  }

  shoot() {
    if (!this.ready) return; const o = this._out(), r = 0.92 + Math.random() * 0.16;
    this._osc('sine', 170 * r, 46, 0.11, 0.42, o); this._noise('bandpass', 2400 * r, 900, 0.8, 0.07, 0.32, o); this._osc('square', 2600 * r, 1800, 0.018, 0.04, o);
  }
  hit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('triangle', 1500, 900, 0.05, 0.16, o); this._noise('highpass', 4000, 3000, 0.7, 0.04, 0.1, o); }
  glitchDie(x, z) {
    if (!this.ready) return; const o = this._out(x, z);
    this._noise('bandpass', 3200, 500, 1.2, 0.24, 0.5, o); this._osc('square', 900, 110, 0.2, 0.1, o); this._osc('square', 1400, 300, 0.07, 0.06, o, 0.05);
  }
  crawlerDie(x, z) {
    if (!this.ready) return; const o = this._out(x, z);
    this._osc('sine', 95, 28, 0.6, 0.6, o); this._noise('lowpass', 1400, 120, 0.7, 0.55, 0.7, o);
    this._osc('triangle', 523, 500, 0.7, 0.07, o); this._osc('triangle', 741, 700, 0.6, 0.05, o);
  }
  charge(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sawtooth', 160, 900, 0.62, 0.09, o); this._noise('bandpass', 600, 2400, 4, 0.6, 0.12, o); }
  land(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 80, 32, 0.4, 0.7, o); this._noise('lowpass', 700, 90, 0.7, 0.4, 0.7, o); }
  hurt() { if (!this.ready) return; const o = this._out(); this._osc('sine', 130, 55, 0.22, 0.5, o); this._noise('lowpass', 600, 150, 0.7, 0.2, 0.35, o); }
  door(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 1100, 260, 1.5, 0.45, 0.35, o); this._osc('sine', 60, 50, 0.4, 0.12, o); }
  step(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('square', 1900 + Math.random() * 500, 1500, 0.02, 0.025, o); }
  die() { if (!this.ready) return; const o = this._out(); this._osc('sawtooth', 300, 40, 1.1, 0.14, o); this._noise('lowpass', 900, 60, 0.7, 1.0, 0.3, o); }
}

// ---- retro additions
Object.assign(Sound.prototype, {
  pistol() { if (!this.ready) return; const o = this._out(), r = 0.95 + Math.random() * 0.1; this._osc('square', 420 * r, 90, 0.12, 0.2, o); this._noise('bandpass', 1800 * r, 500, 0.9, 0.12, 0.45, o); this._osc('sine', 150, 50, 0.12, 0.35, o); },
  shotgun() { if (!this.ready) return; const o = this._out(); this._noise('lowpass', 3000, 180, 0.6, 0.38, 0.9, o); this._osc('sine', 110, 35, 0.3, 0.6, o); this._noise('bandpass', 900, 300, 1, 0.2, 0.4, o, 0.02); },
  pump() { if (!this.ready) return; const o = this._out(); this._osc('square', 900, 700, 0.03, 0.08, o, 0); this._noise('bandpass', 2500, 1500, 3, 0.05, 0.25, o, 0); this._osc('square', 700, 900, 0.03, 0.08, o, 0.16); this._noise('bandpass', 2000, 2600, 3, 0.05, 0.25, o, 0.16); },
  pickup() { if (!this.ready) return; const o = this._out(); this._osc('square', 880, 880, 0.06, 0.06, o); this._osc('square', 1320, 1320, 0.08, 0.06, o, 0.06); },
  weapon() { if (!this.ready) return; const o = this._out(); [523, 659, 784, 1047].forEach((f, i) => this._osc('square', f, f, 0.09, 0.07, o, i * 0.07)); },
  doorOpen(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('lowpass', 400, 900, 1, 0.9, 0.35, o); this._osc('sawtooth', 55, 70, 0.9, 0.08, o); },
  locked() { if (!this.ready) return; const o = this._out(); this._osc('square', 150, 150, 0.12, 0.12, o); this._osc('square', 110, 110, 0.18, 0.12, o, 0.14); },
  secret() { if (!this.ready) return; const o = this._out(); [392, 494, 587, 784, 988].forEach((f, i) => this._osc('triangle', f, f, 0.16, 0.12, o, i * 0.09)); },
  alert(x, z, kind) { if (!this.ready) return; const o = this._out(x, z); if (kind === 'crawler') { this._osc('sawtooth', 220, 700, 0.35, 0.12, o); this._noise('bandpass', 1500, 3500, 3, 0.3, 0.2, o); } else { this._osc('square', 1200, 2400, 0.08, 0.06, o); this._osc('square', 2400, 1200, 0.08, 0.06, o, 0.09); } },
  bite(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('highpass', 2500, 1800, 1, 0.07, 0.3, o); },
  complete() { if (!this.ready) return; const o = this._out(); [523, 659, 784, 659, 784, 1047].forEach((f, i) => this._osc('square', f, f, 0.14, 0.08, o, i * 0.12)); }
});

// ---- Level 2: The Grinder and the Pop-up
Object.assign(Sound.prototype, {
  grinder() { if (!this.ready) return; const o = this._out(), r = 0.94 + Math.random() * 0.12; this._osc('square', 300 * r, 85, 0.07, 0.17, o); this._noise('bandpass', 1500 * r, 600, 1.3, 0.07, 0.42, o); this._noise('highpass', 5200, 4000, 0.8, 0.025, 0.12, o); },
  popRise(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sawtooth', 140, 420, 0.26, 0.06, o); this._noise('bandpass', 700, 1600, 3, 0.24, 0.12, o); },
  popAim(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('triangle', 988, 988, 0.13, 0.16, o); this._osc('triangle', 740, 740, 0.22, 0.16, o, 0.13); },
  popFire(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('square', 1300, 180, 0.17, 0.12, o); this._noise('bandpass', 2400, 700, 1.5, 0.12, 0.2, o); },
  popDie(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('highpass', 3500, 1200, 0.8, 0.3, 0.45, o); [784, 622, 494, 392].forEach((f, i) => this._osc('square', f, f * 0.98, 0.09, 0.06, o, 0.04 + i * 0.08)); },
  boltHit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 1800, 400, 1.2, 0.16, 0.3, o); }
});
// ---- Level 3: the Memory Leak and hot coolant
Object.assign(Sound.prototype, {
  leakAlert(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 70, 150, 0.45, 0.35, o); this._noise('lowpass', 250, 700, 3, 0.45, 0.35, o); this._osc('sine', 150, 90, 0.25, 0.2, o, 0.3); },
  leakSpit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 90, 280, 0.3, 0.3, o); this._noise('lowpass', 300, 1300, 2, 0.3, 0.35, o); },
  leakHit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('lowpass', 900, 140, 1, 0.28, 0.7, o); this._osc('sine', 110, 40, 0.26, 0.55, o); },
  globHit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 1200, 280, 1.2, 0.2, 0.45, o); this._osc('sine', 320, 90, 0.13, 0.18, o); },
  leakDie(x, z, k = 0) {
    if (!this.ready) return; const o = this._out(x, z);
    this._noise('lowpass', 1600, 100, 0.8, 0.5 + 0.3 * k, 0.75, o); this._osc('sine', 120, 35, 0.5, 0.45, o);
    [392, 330, 262, 196].forEach((f, i) => this._osc('sine', f, f * 0.7, 0.1, 0.12, o, 0.08 + i * 0.09));
  },
  sizzle() { if (!this.ready) return; const o = this._out(); this._noise('highpass', 5200, 3000, 0.7, 0.28, 0.28, o); this._noise('bandpass', 2200, 1100, 2, 0.22, 0.18, o); }
});
// ---- Level 4: the Race Condition, Dark Roast, router pads and the firewall
Object.assign(Sound.prototype, {
  raceAlert(x, z) { if (!this.ready) return; const o = this._out(x, z); [1568, 1175, 1568, 1175].forEach((f, i) => this._osc('square', f, f, 0.05, 0.05, o, i * 0.06)); this._osc('sawtooth', 300, 1200, 0.25, 0.05, o, 0.24); },
  raceAim(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('square', 2093, 2093, 0.04, 0.06, o); this._osc('square', 2093, 2093, 0.04, 0.06, o, 0.1); },
  raceFire(x, z, twin) { if (!this.ready) return; const o = this._out(x, z), f = twin ? 880 : 1320; this._osc('square', f * 1.6, f * 0.5, 0.1, 0.1, o); this._noise('highpass', 3000, 2000, 1, 0.06, 0.15, o); },
  raceDash(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 900, 3200, 2, 0.22, 0.18, o); },
  raceDown(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('square', 1400, 200, 0.3, 0.12, o); this._noise('highpass', 4000, 1500, 0.8, 0.25, 0.3, o); [660, 660, 660].forEach((f, i) => this._osc('square', f, f, 0.04, 0.05, o, 0.35 + i * 0.12)); },
  raceReboot(x, z) { if (!this.ready) return; const o = this._out(x, z); [392, 523, 659, 1047].forEach((f, i) => this._osc('square', f, f, 0.06, 0.07, o, i * 0.05)); this._noise('bandpass', 600, 2400, 2, 0.25, 0.15, o); },
  raceDie(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 3000, 400, 1.1, 0.3, 0.5, o); this._osc('square', 1800, 90, 0.25, 0.1, o); this._osc('triangle', 2600, 2400, 0.3, 0.05, o, 0.05); },
  packetHit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('highpass', 3500, 2500, 1, 0.08, 0.22, o); this._osc('square', 900, 300, 0.05, 0.05, o); },
  roast() { if (!this.ready) return; const o = this._out(); this._osc('sine', 120, 40, 0.3, 0.6, o); this._noise('lowpass', 1800, 200, 0.8, 0.3, 0.6, o); this._noise('highpass', 4500, 2500, 0.7, 0.45, 0.18, o, 0.05); },
  roastLoad() { if (!this.ready) return; const o = this._out(); this._osc('square', 500, 380, 0.04, 0.08, o); this._noise('bandpass', 2000, 1200, 3, 0.06, 0.25, o, 0.02); },
  roastBoom(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 90, 24, 0.7, 0.8, o); this._noise('lowpass', 2400, 90, 0.7, 0.7, 0.9, o); this._noise('highpass', 5000, 3000, 0.7, 0.5, 0.2, o, 0.08); },
  route() { if (!this.ready) return; const o = this._out(); this._osc('sawtooth', 220, 1760, 0.3, 0.08, o); [1047, 1319, 1568].forEach((f, i) => this._osc('triangle', f, f, 0.08, 0.1, o, 0.2 + i * 0.06)); this._noise('bandpass', 1500, 5000, 2, 0.3, 0.12, o); },
  zap(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sawtooth', 60, 60, 0.35, 0.12, o); this._osc('square', 120, 118, 0.35, 0.05, o); this._noise('bandpass', 3000, 2000, 2, 0.3, 0.2, o); }
});
const _alert = Sound.prototype.alert;
Sound.prototype.alert = function (x, z, kind) { if (kind === 'popup') { this.popAim(x, z); return; } if (kind === 'leak') { this.leakAlert(x, z); return; } if (kind === 'race') { this.raceAlert(x, z); return; } _alert.call(this, x, z, kind); };
// ---- Level 5: the descent, the arena gate, the Code Breaker, the ride up
Object.assign(Sound.prototype, {
  // a low drone for the ride down (stopped by the returned function)
  drone() {
    if (!this.ready) return () => {};
    const c = this.ctx, g = c.createGain(), o = this._out(); g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 0.6); g.connect(o);
    const nodes = [[41, 0.16, 'sawtooth'], [55, 0.12, 'sine'], [82.4, 0.05, 'triangle']].map(([f, v, t]) => { const x = c.createOscillator(), xg = c.createGain(), lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; x.type = t; x.frequency.value = f; xg.gain.value = v; x.connect(lp); lp.connect(xg); xg.connect(g); x.start(); return x; });
    return () => { const t = c.currentTime; g.gain.setTargetAtTime(0.0001, t, 0.25); nodes.forEach(x => x.stop(t + 1.5)); };
  },
  liftFloor() { if (!this.ready) return; const o = this._out(); this._osc('sine', 70, 40, 0.3, 0.45, o); this._noise('lowpass', 500, 120, 1, 0.25, 0.35, o); this._osc('square', 180, 175, 0.05, 0.03, o, 0.05); },
  flicker() { if (!this.ready) return; const o = this._out(); this._noise('bandpass', 4200, 3800, 6, 0.08, 0.12, o); this._osc('square', 120, 118, 0.08, 0.04, o); },
  liftStop() { if (!this.ready) return; const o = this._out(); this._osc('sine', 90, 30, 0.6, 0.7, o); this._noise('lowpass', 900, 80, 0.8, 0.5, 0.7, o); [370, 349].forEach((f, i) => this._osc('triangle', f, f, 0.9, 0.14, o, 0.55 + i * 0.35)); },
  gateDrop(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('lowpass', 700, 200, 1, 1.0, 0.4, o); this._osc('sawtooth', 50, 40, 1.0, 0.08, o); this._osc('sine', 80, 26, 0.7, 0.8, o, 1.1); this._noise('lowpass', 1600, 90, 0.7, 0.6, 0.8, o, 1.1); },
  bossRoar(x, z, angry) {
    if (!this.ready) return; const o = this._out(x, z), k = angry ? 1.25 : 1;
    this._osc('sawtooth', 110 * k, 48, 1.3, 0.22, o); this._osc('square', 73 * k, 36, 1.2, 0.12, o); this._noise('bandpass', 700 * k, 220, 1.5, 1.3, 0.5, o);
    this._osc('sawtooth', 2400, 900, 0.5, 0.04, o, 0.1);          // the tube's whine underneath
  },
  bossStep(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 62, 28, 0.32, 0.6, o); this._noise('lowpass', 420, 80, 0.8, 0.22, 0.45, o); },
  bossWind(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('highpass', 1800, 6000, 2, 0.5, 0.2, o); this._osc('sawtooth', 300, 900, 0.5, 0.05, o); },
  bossSwing(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 900, 2800, 1.2, 0.22, 0.6, o); },
  bossCleave(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 120, 40, 0.3, 0.6, o); this._noise('lowpass', 2000, 200, 0.7, 0.25, 0.7, o); this._osc('square', 1700, 1500, 0.15, 0.05, o); },
  bossThrowWind(x, z) { if (!this.ready) return; const o = this._out(x, z); [0, 0.12, 0.24].forEach(t => this._noise('bandpass', 2600, 2200, 5, 0.06, 0.18, o, t)); },
  bossThrow(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('bandpass', 1200, 3400, 3, 0.35, 0.3, o); for (let i = 0; i < 6; i++) this._osc('square', 2200 + i * 90, 2000, 0.025, 0.03, o, i * 0.05); },
  hookHit(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('triangle', 1900, 1700, 0.25, 0.12, o); this._osc('triangle', 2650, 2500, 0.2, 0.07, o); this._noise('highpass', 3500, 2000, 1, 0.1, 0.25, o); },
  bossSlamWind(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sawtooth', 60, 240, 0.85, 0.16, o); this._noise('bandpass', 300, 1400, 2, 0.85, 0.3, o); },
  bossSlam(x, z) { if (!this.ready) return; const o = this._out(x, z); this._osc('sine', 70, 22, 0.9, 0.95, o); this._noise('lowpass', 1800, 60, 0.7, 0.9, 0.95, o); this._noise('highpass', 4000, 1800, 0.7, 0.4, 0.2, o, 0.05); },
  bossCrackle(x, z) { if (!this.ready) return; const o = this._out(x, z); this._noise('highpass', 5000, 2500, 0.8, 0.25, 0.35, o); this._osc('square', 900, 60, 0.25, 0.06, o); },
  bossDie(x, z) {                                // the tube powering off: a falling whine and a thump
    if (!this.ready) return; const o = this._out(x, z);
    this._osc('sine', 15600, 400, 1.2, 0.05, o); this._osc('sawtooth', 220, 30, 1.6, 0.16, o); this._noise('lowpass', 1200, 60, 0.8, 1.4, 0.5, o);
  },
  lightsUp() { if (!this.ready) return; const o = this._out(); [0, 0.25, 0.5].forEach((t, i) => { this._osc('square', 60, 60, 0.12, 0.08, o, t); this._noise('bandpass', 3000, 2500, 3, 0.1, 0.12, o, t); }); [262, 330, 392, 523].forEach((f, i) => this._osc('triangle', f, f, 0.5, 0.08, o, 0.8 + i * 0.12)); },
  ascend() { if (!this.ready) return; const o = this._out(); this._osc('sawtooth', 40, 160, 3.2, 0.1, o); this._osc('sine', 55, 220, 3.2, 0.2, o); this._noise('bandpass', 300, 2400, 2, 3.2, 0.12, o); },
  sunrise() { if (!this.ready) return; const o = this._out(); [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this._osc('triangle', f, f, 0.4, 0.09, o, i * 0.16)); },
  typeKey() { if (!this.ready) return; const o = this._out(); this._osc('square', 1800 + Math.random() * 400, 1500, 0.015, 0.02, o); }
});
