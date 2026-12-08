// Caffeine Commando · M1 look test. Boot, game states, spawn director, main loop.
import { Gfx, buildEnvironment, coarse, QUALITY, QUALITY_ORDER } from './gfx.js';
import { makeMaterials } from './materials.js';
import { World } from './world.js';
import { buildArena } from './arena.js';
import { buildRifle } from './models.js';
import { Fx } from './fx.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Enemies } from './enemies.js';
import { Player } from './player.js';

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
};
const DEBUG = /debug/.test(location.hash);
const $ = id => document.getElementById(id);

function boot() {
  const canvas = $('game');
  let quality = store.get('cc.quality', coarse ? 'medium' : 'high'); if (!QUALITY[quality]) quality = 'high';
  const gfx = new Gfx(canvas, quality);
  gfx.renderer.info.autoReset = false;
  const mats = makeMaterials();
  gfx.setEnvironment(buildEnvironment(gfx.renderer));
  const world = new World(16, 6);
  const arena = buildArena(gfx.scene, world, mats);
  const fx = new Fx(gfx.scene, mats.M, mats.T);
  const sound = new Sound(); sound.on = store.get('cc.sound', '1') === '1';
  const hud = new Hud();
  const player = new Player({ gfx, world, rifle: buildRifle(mats.M, mats.T), fx, sound, hud, M: mats.M });
  player.autoFire = player.assist = coarse;
  const enemies = new Enemies({ scene: gfx.scene, camera: gfx.camera, world, M: mats.M, T: mats.T, fx, sound });
  enemies.onHurt = n => player.hurt(n);
  enemies.onKill = () => { if (state === 'play') player.kills++; };
  enemies.onShake = a => fx.shake(a);

  let state = 'title', time = 0, spawnCd = 1.2, crawlCd = 0, best = +store.get('cc.best', '0') || 0, deadAt = 0, paintPaused = false;
  const cam = gfx.camera, dummy = { x: 0, z: 5, vx: 0, vz: 0, harmless: true };
  player.onDie = die;

  const KEYS = coarse
    ? '<span>MOVE</span><span>Left thumb</span><span>AIM</span><span>Right thumb</span><span>FIRE</span><span>Automatic when a bug is in your sights</span>'
    : '<span>MOVE</span><span>W A S D</span><span>AIM</span><span>Mouse</span><span>FIRE</span><span>Click or Space</span><span>MORE</span><span>P pause · G quality · M sound · T auto-fire</span>';
  const titleHtml = () => `<div class="title">CAFFEINE<br>COMMANDO</div><div class="tag">M1 · LOOK TEST</div><div class="keys">${KEYS}</div><div class="go">${coarse ? 'TAP' : 'CLICK'} TO START</div>`;

  // ---- state changes
  function attract() {
    enemies.clear();
    enemies.spawn('crawler', 5, 6); enemies.spawn('crawler', -6, -5);
    for (let i = 0; i < 5; i++) enemies.spawn('glitch', -5 + i * 0.8, 6 + (i & 1) * 0.6);
  }
  function start() {
    enemies.clear(); player.reset(0, 11.5, 0); time = 0; spawnCd = 1.0; crawlCd = 9;
    state = 'play'; hud.hideOverlay(); hud.show(true); input.reset(); input.enabled = true;
  }
  function pause() {
    if (state !== 'play') return;
    state = 'pause'; paintPaused = true; input.enabled = false; input.reset(); input.unlock();
    hud.overlay(`<div class="big cyan">PAUSED</div><div class="keys">${KEYS}</div><div class="go">${coarse ? 'TAP' : 'CLICK'} TO RESUME</div>`);
  }
  function resume() { if (state !== 'pause') return; state = 'play'; hud.hideOverlay(); input.enabled = true; }
  function die() {
    state = 'dead'; deadAt = performance.now(); input.enabled = false; input.reset(); input.unlock(); sound.die();
    const nb = player.kills > best; if (nb) { best = player.kills; store.set('cc.best', best); }
    setTimeout(() => {
      if (state !== 'dead') return;
      hud.show(false);
      hud.overlay(`<div class="big">OUT OF COFFEE</div><div class="tag">BUGS SQUASHED <b>${player.kills}</b>${nb ? ' · NEW BEST' : ' · BEST ' + best}</div><div class="go">${coarse ? 'TAP' : 'CLICK'} TO RESTART</div>`);
    }, 900);
  }
  function primary(e) {
    sound.unlock();
    if (state === 'title') start();
    else if (state === 'pause') resume();
    else if (state === 'dead') { if (performance.now() - deadAt < 1400) return; start(); }
    if (state === 'play' && e && e.pointerType === 'mouse') input.lock();
  }
  function cycleQuality() {
    const q = QUALITY_ORDER[(QUALITY_ORDER.indexOf(gfx.quality) + 1) % QUALITY_ORDER.length];
    gfx.setQuality(q); store.set('cc.quality', q); hud.el.q.textContent = QUALITY[q].label; hud.toast('Quality: ' + QUALITY[q].label); paintPaused = true;
  }
  function toggleSound() { sound.setOn(!sound.on); store.set('cc.sound', sound.on ? '1' : '0'); hud.el.snd.classList.toggle('off', !sound.on); hud.toast(sound.on ? 'Sound on' : 'Sound off'); }

  const input = new Input(canvas, coarse, {
    gesture: () => sound.unlock(),
    blur: () => pause(),
    lockLost: () => pause(),
    key: k => {
      if (k === 'KeyP' || k === 'Escape') { state === 'play' ? pause() : resume(); return true; }
      if ((k === 'Enter' || k === 'Space') && state !== 'play') { primary(); return true; }
      if (k === 'KeyG') { cycleQuality(); return true; }
      if (k === 'KeyM') { toggleSound(); return true; }
      if (k === 'KeyT') { player.autoFire = !player.autoFire; hud.toast(player.autoFire ? 'Auto-fire on' : 'Auto-fire off'); return true; }
      return false;
    }
  });
  $('overlay').addEventListener('pointerdown', e => { e.preventDefault(); primary(e); });
  hud.el.q.addEventListener('click', cycleQuality);
  hud.el.snd.addEventListener('click', () => { sound.unlock(); toggleSound(); });
  hud.el.pause.addEventListener('click', () => state === 'play' ? pause() : resume());
  hud.el.q.textContent = QUALITY[gfx.quality].label; hud.el.snd.classList.toggle('off', !sound.on);
  addEventListener('resize', () => { gfx.resize(); paintPaused = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.ccPause = pause;                                    // hooks for the Android wrapper
  window.ccBack = () => { if (state === 'play') { pause(); return true; } if (state === 'pause') { resume(); return true; } return false; };

  // ---- spawning: enemies come through the doors farthest from you
  function director(dt) {
    time += dt; spawnCd -= dt; crawlCd -= dt;
    const want = Math.min(3 + Math.floor(time / 14), 12);
    const crawlMax = time < 8 ? 0 : Math.min(1 + Math.floor(time / 40), 3);
    const far = arena.doors.filter(d => Math.hypot(d.spawn.x - player.x, d.spawn.z - player.z) > 9);
    const pick = () => { const list = far.length ? far : arena.doors, d = list[Math.random() * list.length | 0]; d.t = 1.1; sound.door(d.spawn.x, d.spawn.z); return d.spawn; };
    if (crawlCd <= 0 && enemies.countOf('crawler') < crawlMax) {            // crawlers keep their own schedule
      const s = pick(); enemies.spawn('crawler', s.x, s.z); crawlCd = 12 + Math.random() * 6;
    }
    if (enemies.countOf('glitch') >= want || spawnCd > 0) return;
    const s = pick(), n = Math.min(want - enemies.countOf('glitch'), 1 + (Math.random() * 3 | 0));
    for (let i = 0; i < n; i++) enemies.spawn('glitch', s.x + (Math.random() - 0.5) * 1.2, s.z + (Math.random() - 0.5) * 1.2);
    spawnCd = Math.max(0.55, 1.2 - time / 180);
  }

  // ---- loop
  let last = performance.now(), fpsN = 0, fpsT = last, fps = 0;
  function logic(dt, t) {
    arena.update(t, dt);
    if (state === 'play') {
      const inp = input.read();
      director(dt);
      player.update(dt, inp, enemies, true);
      enemies.update(dt, t, { x: player.x, z: player.z, vx: player.vx, vz: player.vz, harmless: false });
    } else if (state === 'title') {
      dummy.x = Math.sin(t * 0.35) * 5.5; dummy.z = Math.cos(t * 0.35) * 5.5;
      enemies.update(dt, t, dummy);
      const a = t * 0.06; cam.position.set(Math.sin(a) * 11.5, 2.0, Math.cos(a) * 11.5); cam.lookAt(0, 1.3, 0);
    } else if (state === 'dead') {
      enemies.update(dt, t, { x: player.x, z: player.z, harmless: true });
      cam.position.y += (0.45 - cam.position.y) * Math.min(1, dt * 2.5); cam.rotation.z += (0.45 - cam.rotation.z) * Math.min(1, dt * 2.5);
    }
    if (state !== 'pause') fx.update(dt);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (state === 'pause' && !paintPaused) return;
    gfx.renderer.info.reset();
    logic(dt, now / 1000);
    gfx.render(state === 'play');
    paintPaused = false;
    hud.set(player.hp, player.kills, best, state === 'play' && !!player.target, player.hurtT);
    fpsN++;
    if (now - fpsT > 500) {
      fps = Math.round(fpsN * 1000 / (now - fpsT)); fpsN = 0; fpsT = now;
      const i = gfx.renderer.info.render;
      hud.stats(`${fps} FPS · ${i.calls} DRAWS · ${(i.triangles / 1000).toFixed(0)}K TRIS · ${QUALITY[gfx.quality].label}`);
    }
  }

  attract(); hud.show(false); hud.overlay(titleHtml());
  requestAnimationFrame(frame);

  if (DEBUG) window.__cc = {
    get state() { return state; }, get fps() { return fps; }, get time() { return time; }, player, enemies, gfx, world, arena, start, pause, die,
    spawn: (type, x, z) => enemies.spawn(type, x, z), setAuto: v => { player.autoFire = v; }, setDirector: v => { spawnCd = v ? 0 : 1e9; crawlCd = v ? 9 : 1e9; },
    freeze: v => { enemies.frozen = v; }, sim: sec => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) logic(1 / 60, performance.now() / 1000 + i / 60); }, input,
    info: () => ({ ...gfx.renderer.info.render })
  };
}

try { boot(); }
catch (err) {
  console.error(err);
  const ov = $('ov'); if (ov) ov.innerHTML = `<div class="big">CAN'T START</div><div class="tag">This device or browser couldn't start WebGL 2.</div><div class="err">${String(err && err.message || err).replace(/[<>&]/g, '')}</div>`;
}
