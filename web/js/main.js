// Caffeine Commando · Episode 1: Night Shift. Boot, menus, level flow, main loop.
import { Gfx, coarse, PIXEL, PIXEL_ORDER } from './gfx.js';
import { makeTextures, GORE } from './textures.js';
import { makeMaterials } from './materials.js';
import { SpriteBaker } from './sprites.js';
import { Level } from './level.js';
import { Enemies } from './enemies.js';
import { Things } from './things.js';
import { Player, WEAPONS } from './player.js';
import { Fx } from './fx.js';
import { Sound } from './audio.js';
import { Input } from './input.js';
import { Hud } from './hud.js';
import { Roast } from './roast.js';
import LEVEL1 from './levels/level1.js';
import LEVEL2 from './levels/level2.js';
import LEVEL3 from './levels/level3.js';
import LEVEL4 from './levels/level4.js';
import LEVEL5 from './levels/level5.js';
import { paintSunrise, endFor } from './ending.js';

const LEVELS = [LEVEL1, LEVEL2, LEVEL3, LEVEL4, LEVEL5];
const FOG = [0x020203, 6, 42];                    // the default fog; a level can set its own (def.fog)
const DIFFS = [
  { id: 0, name: 'DECAF', note: 'Fewer bugs. A gentle start.' },
  { id: 1, name: 'REGULAR', note: 'The way it is meant to be brewed.' },
  { id: 2, name: 'ESPRESSO', note: 'More bugs. No mercy.' }
];
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) {} }
};
const DEBUG = /debug/.test(location.hash);
const $ = id => document.getElementById(id);
const fmt = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function boot() {
  let pixel = store.get('cc.pixel', 'classic'); if (!PIXEL[pixel]) pixel = 'classic';
  const gfx = new Gfx($('game'), pixel);
  const tex = makeTextures(), M = makeMaterials(), baker = new SpriteBaker(gfx.renderer);
  const sheets = { enemies: baker.bakeEnemies(M), pickups: { ...baker.bakePickups(M), ...baker.bakeDecor(M) }, weapons: baker.bakeWeapons(M) };
  // GORE (off by default): Level 5's blood and carcasses. The gore set swaps in each texture's ...Gore twin.
  let gore = store.get('cc.gore', '0') === '1';
  const texSets = { clean: tex, gore: Object.assign({}, tex, Object.fromEntries(GORE.map(k => [k, tex[k + 'Gore']]))) };
  const texNow = () => gore ? texSets.gore : texSets.clean;
  const bossSheets = {};                          // the Code Breaker is baked the first time Level 5 loads (once per GORE setting)
  const bossSheet = () => { const k = gore ? 'gore' : 'clean'; return bossSheets[k] || (bossSheets[k] = baker.bakeBoss(M, gore)); };
  const fx = new Fx(gfx.scene), sound = new Sound(), hud = new Hud();
  sound.on = store.get('cc.sound', '1') === '1';
  const player = new Player({ gfx, sheets: sheets.weapons, fx, sound });
  player.assist = player.flat = coarse; player.autoFire = store.get('cc.auto', '0') === '1';   // touch: Doom-style aiming; desktop: full mouselook
  document.body.classList.toggle('touch', coarse);
  const roast = new Roast({ scene: gfx.scene, camera: gfx.camera, fx, sound });
  player.onLaunch = (o, d) => roast.launch(o, d);
  roast.onBlast = at => fx.shake(Math.max(0, 0.35 - Math.hypot(at.x - player.x, at.z - player.z) * 0.03));

  let state = 'title', level = null, enemies = null, things = null, levelIndex = 0, diff = 1, levelTime = 0, deadAt = 0, paintPaused = false, attract = true;
  let levelKit = null, pickDiff = 1;            // levelKit: what you carried into this level (health, weapons, ammo); restarts go back to it
  let hazT = 0.2, warned = new Set();            // hurt zones (coolant, the firewall): time to the next tick, and which warnings have shown
  // Level 5: the ride down (descent), the lights coming up when the boss is down (lightsUp), the ride up (ascendT, whiteOut)
  let descent = null, lightsUp = null, ascendT = 0, whiteOut = 0, typer = 0;
  const cam = gfx.camera;

  function loadLevel(i, d, isAttract, quick = false) {
    if (level) { level.dispose(); enemies.dispose(); things.dispose(); }
    if (descent && descent.stop) descent.stop();
    descent = null; lightsUp = null; whiteOut = 0;
    levelIndex = i; diff = d; attract = isAttract;
    const def = LEVELS[i], fog = def.fog || FOG;
    gfx.scene.fog.color.setHex(fog[0]); gfx.scene.fog.near = fog[1]; gfx.scene.fog.far = fog[2];
    if (def.things.some(t => t[0] === 'V')) sheets.enemies.boss = bossSheet();
    level = new Level(def, texNow(), gfx.scene, d);
    enemies = new Enemies({ scene: gfx.scene, camera: cam, level, sheets: sheets.enemies, fx, sound });
    enemies.gore = gore;
    enemies.spawnAll(level.spawns);
    things = new Things({ scene: gfx.scene, level, sheets: sheets.pickups, sound, gore });
    level.onMessage = (t, warn) => { hud.message(t); if (warn) sound.locked(); };
    level.onSecret = () => { hud.message('A SECRET IS REVEALED!'); sound.secret(); };
    level.onExit = finishLevel;
    level.onDoor = g => { if (!attract) { const c = g.cells[0]; sound.doorOpen(c.x + 0.5, c.z + 0.5); } };
    enemies.onHurt = n => player.hurt(n);
    enemies.onShake = a => fx.shake(a);
    enemies.onRaceDown = () => { if (!warned.has('twin')) { warned.add('twin'); hud.message('KILL ITS TWIN!'); } };
    roast.reset(level, enemies);
    level.onTeleport = ([x, z, a]) => {             // a router pad: out in a ring of sparks, in at the other end
      if (attract) return;
      fx.sparks({ x: player.x, y: player.y + 1, z: player.z }, { x: 0, y: 1, z: 0 }, 30, 0x3fd0e4, 3, 0.5); fx.ring(player.x, player.y, player.z, 1.4);
      player.x = x; player.z = z; player.yaw = a; player.vx = player.vz = 0; player.y = level.groundAt(x, z, 0.32, 99); player.camY = player.y + 1.6;
      fx.ring(x, player.y, z, 1.6); fx.sparks({ x, y: player.y + 1, z }, { x: 0, y: 1, z: 0 }, 30, 0x3fd0e4, 3, 0.5);
      sound.route(); hud.pickupFlash(); if (!warned.has('routed')) { warned.add('routed'); hud.message('ROUTED!'); }
    };
    level.onCycle = cy => { if (!attract && Math.hypot(cy.x - player.x, cy.z - player.z) < 14) sound.zap(cy.x, cy.z); };
    if (def.arena) {                                // Level 5: in you go, the gate drops behind you and he wakes
      level.onArena = () => {
        if (attract) return;
        level.closeDoors(def.arena.gate); const g = level.doors.find(q => q.type === def.arena.gate);
        if (g) sound.gateDrop(g.cells[0].x + 0.5, g.cells[0].z + 0.5);
        enemies.wakeBoss(); hud.message('THE CODE BREAKER');
      };
      level.onExit = ascend;
      enemies.onBossRage = () => hud.message("NOW HE'S MAD.");
      enemies.onKill = e => { if (e.type === 'boss') lightsUp = { t: 0, open: false, sound: false }; };
    }
    if (def.descent && !isAttract) {                // the ride down: the gate stays shut until the bottom
      descent = { t: 0, floor: 0, step: quick ? 0.5 : 1.5, flick: -1, stop: sound.drone() };
      level.dim = 2.6; level.shaft = -3;
    }
    things.onPickup = (k, label) => {
      hud.message(label); hud.pickupFlash();
      for (const tr of def.triggers || []) if (tr.pickup === k) { level.openDoors(tr.open); if (tr.message) setTimeout(() => hud.message(tr.message), 400); }
    };
    player.reset(level.start, level.at(level.start.x, level.start.z).floor, false);
    player.onNoise = () => enemies.noise(player.x, player.z);
    player.onDie = die;
    levelTime = 0; hazT = 0.2; warned = new Set(); hud.clearMessages();
  }

  // ---- menus
  const KEYS = coarse ? '<b>LEFT THUMB</b> MOVE &nbsp; <b>RIGHT THUMB</b> TURN &nbsp; AIM UP/DOWN IS AUTOMATIC<br><b>HOLD FIRE</b> SHOOT (DRAG IT TO TURN) &nbsp; <b>TAP AMMO</b> SWITCH WEAPON &nbsp; <b>AUTO</b> AUTO-FIRE'
    : '<b>WASD</b> MOVE &nbsp; <b>MOUSE</b> AIM &nbsp; <b>CLICK</b> FIRE<br><b>1 2 3 4 Q</b> WEAPONS &nbsp; <b>P</b> PAUSE &nbsp; <b>T</b> AUTO-FIRE';
  function showTitle() {
    state = 'title'; hud.show(false); input.enabled = false; input.unlock();
    hud.overlay(`<div class="logo">CAFFEINE<b>COMMANDO</b></div><div class="sub">EPISODE 1: NIGHT SHIFT</div>
      <div class="menu"><button data-a="new">NEW GAME</button></div><div class="keys">${KEYS}</div>`);
  }
  function showDifficulty() {
    hud.overlay(`<div class="head">HOW DO YOU TAKE IT?</div><div class="menu">${DIFFS.map(d => `<button data-a="diff" data-v="${d.id}">${d.name}<small>${d.note}</small></button>`).join('')}</div>
      <div class="row" style="margin-top:14px"><button data-a="title">BACK</button></div>`);
    const b = $('ov').querySelector(`[data-v="${store.get('cc.diff', '1')}"]`); if (b) b.focus({ preventScroll: true });
  }
  // after a difficulty pick: straight into Level 1, or a floor list once you've reached Level 2
  function showLevels(d) {
    pickDiff = d; store.set('cc.diff', d);
    const reached = Math.min(LEVELS.length - 1, +store.get('cc.reached', '0') || 0);
    if (reached < 1) { startLevel(0, d); return; }
    hud.overlay(`<div class="head">WHICH FLOOR?</div><div class="menu">${LEVELS.slice(0, reached + 1).map((L, i) => {
      const best = +store.get('cc.best.' + L.id + '.' + d, '0');
      return `<button data-a="level" data-v="${i}">${i + 1}. ${L.name}<small>${i ? 'Start with the Single Shot.' : 'From the top.'}${best ? ' Best ' + fmt(best) + '.' : ''}</small></button>`;
    }).join('')}</div><div class="row" style="margin-top:14px"><button data-a="new">BACK</button></div>`);
  }
  function startLevel(i, d, kit = null, quick = false) {
    store.set('cc.diff', d);
    if (i > (+store.get('cc.reached', '0') || 0)) store.set('cc.reached', i);
    loadLevel(i, d, false, quick);
    levelKit = kit; if (kit) player.setKit(kit);
    state = 'play'; hud.hideOverlay(); hud.show(true); input.reset(); input.enabled = true;
    if (!descent) hud.message(LEVELS[i].name);       // a level that starts with a ride down names itself at the bottom
  }
  // Level 5's ride down: five floors, a step darker on each, a few flickers (only here, never in the fight), a drone
  function updateDescent(dt) {
    const D = descent, def = LEVELS[levelIndex], n = def.descent.floors, total = n * D.step;
    D.t += dt;
    const fl = Math.min(n, Math.floor(D.t / D.step));
    if (fl > D.floor) { D.floor = fl; sound.liftFloor(); if (fl < n) hud.toast('SUB-LEVEL ' + fl); }
    const ph = (D.t % D.step) / D.step, f1 = fl >= 1 && ph > 0.55 && ph < 0.6, f2 = fl >= 3 && ph > 0.72 && ph < 0.75;
    if ((f1 || f2) && D.flick !== fl * 2 + (f2 ? 1 : 0)) { D.flick = fl * 2 + (f2 ? 1 : 0); sound.flicker(); }
    level.dim = (2.6 - 1.6 * fl / n) * (f1 || f2 ? 0.25 : 1);
    level.shaft = -3 * Math.min(1, Math.max(0, (total - D.t) / 0.6));
    if (D.t >= total) {
      level.dim = 1; level.shaft = 0; if (D.stop) D.stop(); descent = null;
      sound.liftStop(); level.openDoors(def.descent.door); hud.toast('SUB-LEVEL ' + n); hud.message(def.name);
    }
  }
  // the boss is down: the lights come up, then the exit lift opens
  function updateLightsUp(dt) {
    const L = lightsUp, def = LEVELS[levelIndex]; L.t += dt;
    const k = Math.min(1, Math.max(0, (L.t - 1.4) / 2.0));
    level.dim = 1 + k * 2.4; gfx.scene.fog.far = (def.fog || FOG)[2] + k * 40;
    if (L.t > 1.4 && !L.sound) { L.sound = true; sound.lightsUp(); }
    if (L.t > 2.6 && !L.open) { L.open = true; level.openDoors(def.arena.exit); hud.message('THE WAY UP IS OPEN'); }
  }
  // into the exit lift: it rises, the light gets brighter until it whites out, then the score screen
  function ascend() {
    if (state !== 'play') return;
    state = 'ascend'; ascendT = 0; input.enabled = false; input.reset(); input.unlock(); sound.ascend();
  }
  function updateAscend(dt) {
    ascendT += dt;
    level.shaft = Math.min(4, ascendT * 3);
    whiteOut = Math.min(1, Math.max(0, (ascendT - 0.9) / 2.2));
    if (ascendT > 3.3) { whiteOut = 0.25; finishLevel(); }
  }
  const pauseMenu = () => hud.overlay(`<div class="head">PAUSED</div><div class="menu"><button data-a="resume">RESUME</button><button data-a="restart">RESTART LEVEL</button>
      <button data-a="gore">GORE: ${gore ? 'ON' : 'OFF'}<small>${gore ? 'Blood and carcasses on the last floor.' : 'The last floor without the blood.'}</small></button><button data-a="title">QUIT TO TITLE</button></div><div class="keys">${KEYS}</div>`);
  function pause() {
    if (state !== 'play') return;
    state = 'pause'; paintPaused = true; input.enabled = false; input.reset(); input.unlock();
    if (descent && descent.stop) { descent.stop(); descent.stop = null; }
    pauseMenu();
  }
  function resume() { if (state !== 'pause') return; state = 'play'; hud.hideOverlay(); input.enabled = true; if (descent && !descent.stop) descent.stop = sound.drone(); }
  // GORE on or off, live: the level's textures, the hooks' decorations, the boss's sprite and his death
  function setGore(v) {
    gore = v; store.set('cc.gore', gore ? '1' : '0');
    if (level) level.retexture(texNow());
    if (things) things.setGore(gore);
    if (enemies) {
      enemies.gore = gore;
      const b = enemies.boss; if (b) { const sh = bossSheet(); sheets.enemies.boss = sh; b.sh = sh; b.m.material.map = sh.tex.clone(); b.m.material.map.needsUpdate = true; b.m.material.needsUpdate = true; }
    }
    paintPaused = true;
  }
  function die() {
    state = 'dead'; deadAt = performance.now(); input.enabled = false; input.reset(); input.unlock(); sound.die();
    setTimeout(() => { if (state === 'dead') hud.overlay(`<div class="head red">OUT OF COFFEE</div><div class="menu"><button data-a="restart">TRY AGAIN</button><button data-a="title">QUIT TO TITLE</button></div>`); }, 1200);
  }
  function finishLevel() {
    if (state !== 'play' && state !== 'ascend') return;
    state = 'tally'; input.enabled = false; input.reset(); input.unlock(); sound.complete(); hud.show(false);
    const def = LEVELS[levelIndex], k = enemies.kills, n = enemies.total, s = level.secretsFound, sn = level.secretAreas.length;
    const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '--';
    const best = +store.get('cc.best.' + def.id + '.' + diff, '0');
    if (!best || levelTime < best) store.set('cc.best.' + def.id + '.' + diff, levelTime.toFixed(1));
    const rows = [['KILLS', `${pct(k, n)}`], ['SECRETS', `${pct(s, sn)}`], ['TIME', fmt(levelTime)], ['PAR', fmt(def.par)]];
    hud.overlay(`<div class="head">${def.name}<br>COMPLETE</div><div class="tally">${rows.map(([a, b], i) => `<span style="animation-delay:${0.3 + i * 0.35}s">${a}</span><span style="animation-delay:${0.45 + i * 0.35}s">${b}</span>`).join('')}</div>
      <div class="row"><button data-a="next">CONTINUE</button></div>`);
  }
  function afterTally() {
    if (levelIndex + 1 < LEVELS.length) { startLevel(levelIndex + 1, diff, player.kit()); return; }
    showSunrise();
  }
  // the end of the episode (first pass; Charles still means to refine it): the sunrise, then the end text
  function showSunrise() {
    state = 'end'; whiteOut = 0; sound.sunrise(); store.set('cc.done.' + diff, '1');
    hud.overlay(`<canvas id="sun" class="sun" width="320" height="150"></canvas><div class="head">NIGHT SHIFT<br>COMPLETE</div>
      <div class="note">EPISODE 1, ALL FIVE FLOORS, ON ${DIFFS[diff].name}.</div><div class="row"><button data-a="endtext">CONTINUE</button></div>`, true);
    paintSunrise($('sun'));
  }
  // typed out a few letters at a time; a tap shows it all. Each difficulty has its own stinger, which shows once the text is done.
  function showEndText(d = diff) {
    const E = endFor(d);
    hud.overlay(`<div id="endtext" class="endtext"></div><div id="stinger" class="stinger"></div><div class="row"><button data-a="title">TITLE</button></div>`, true);
    const el = $('endtext'), st = $('stinger'); let n = 0; clearInterval(typer);
    const done = () => {
      clearInterval(typer); el.textContent = E.text;
      if (E.stinger && !st.textContent) setTimeout(() => { if (st.isConnected) { st.textContent = E.stinger; st.classList.add('on'); sound.flicker(); } }, 900);
    };
    typer = setInterval(() => { if (!el.isConnected) { clearInterval(typer); return; } n += 3; el.textContent = E.text.slice(0, n); if (E.text[n] !== ' ') sound.typeKey(); if (n >= E.text.length) done(); }, 45);
    el.addEventListener('click', done);
  }
  $('ov').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    sound.unlock();
    const a = b.dataset.a;
    if (a === 'new') showDifficulty();
    else if (a === 'diff') showLevels(+b.dataset.v);
    else if (a === 'level') startLevel(+b.dataset.v, pickDiff);
    else if (a === 'title') { loadLevel(0, 1, true); showTitle(); }
    else if (a === 'resume') resume();
    else if (a === 'restart') startLevel(levelIndex, diff, levelKit, true);
    else if (a === 'next') afterTally();
    else if (a === 'endtext') showEndText();
    else if (a === 'gore') { setGore(!gore); pauseMenu(); }
    if (state === 'play' && e.pointerType === 'mouse') input.lock();
  });
  $('overlay').addEventListener('pointerdown', () => sound.unlock());

  function cyclePixel() {
    const p = PIXEL_ORDER[(PIXEL_ORDER.indexOf(gfx.pixel) + 1) % PIXEL_ORDER.length];
    gfx.setPixel(p); store.set('cc.pixel', p); hud.e.px.textContent = PIXEL[p].label; hud.toast('PIXELS: ' + PIXEL[p].label); paintPaused = true;
  }
  function toggleSound() { sound.setOn(!sound.on); store.set('cc.sound', sound.on ? '1' : '0'); hud.e.snd.classList.toggle('off', !sound.on); hud.toast(sound.on ? 'SOUND ON' : 'SOUND OFF'); }
  function toggleAuto() { player.autoFire = !player.autoFire; store.set('cc.auto', player.autoFire ? '1' : '0'); hud.e.auto.classList.toggle('off', !player.autoFire); hud.toast(player.autoFire ? 'AUTO-FIRE ON' : 'AUTO-FIRE OFF'); }
  hud.e.px.addEventListener('click', cyclePixel);
  hud.e.auto.addEventListener('click', toggleAuto);
  hud.e.snd.addEventListener('click', () => { sound.unlock(); toggleSound(); });
  hud.e.pause.addEventListener('click', () => state === 'play' ? pause() : resume());
  hud.e.weapon.addEventListener('pointerdown', e => { e.stopPropagation(); if (state === 'play') player.cycle(1); });
  hud.e.px.textContent = PIXEL[gfx.pixel].label; hud.e.snd.classList.toggle('off', !sound.on); hud.e.auto.classList.toggle('off', !player.autoFire);

  const input = new Input($('game'), coarse, {
    gesture: () => sound.unlock(),
    blur: () => pause(),
    lockLost: () => pause(),
    key: k => {
      if (k === 'KeyP' || k === 'Escape') { state === 'play' ? pause() : resume(); return true; }
      if (state !== 'play') return false;
      if (k === 'Digit1') { player.switchTo('single'); return true; }
      if (k === 'Digit2') { player.switchTo('press'); return true; }
      if (k === 'Digit3') { player.switchTo('grinder'); return true; }
      if (k === 'Digit4') { player.switchTo('roast'); return true; }
      if (k === 'KeyQ' || k === 'NextWeapon') { player.cycle(1); return true; }
      if (k === 'PrevWeapon') { player.cycle(-1); return true; }
      if (k === 'KeyT') { toggleAuto(); return true; }
      if (k === 'KeyM') { toggleSound(); return true; }
      if (k === 'KeyG') { cyclePixel(); return true; }
      return false;
    }
  });
  addEventListener('resize', () => { gfx.resize(); paintPaused = true; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.ccPause = pause;
  window.ccBack = () => { if (state === 'play') { pause(); return true; } if (state === 'pause') { resume(); return true; } return false; };

  // ---- loop
  const dead = { x: 0, z: 0, y: 0, vx: 0, vz: 0, alive: false };
  function logic(dt, t) {
    if (state === 'play') {
      levelTime += dt;
      if (descent) updateDescent(dt);
      if (lightsUp) updateLightsUp(dt);
      const inp = input.read();
      player.update(dt, inp, enemies, level, things, true);
      roast.update(dt);
      level.updateDoors(dt, player);
      level.checkTriggers(player);
      enemies.update(dt, player);
      things.update(dt, t, player, cam, player.flash * 0.4);
      const hz = player.alive ? level.hazard(player) : 0;     // standing in hot coolant or a live firewall: a tick of damage every half second
      if (hz) {
        hazT -= dt;
        if (hazT <= 0) {
          const msg = level.at(player.x, player.z).zone.hurtMsg || 'HOT COOLANT!';
          hazT = 0.5; player.hurt(hz); msg === 'HOT COOLANT!' ? sound.sizzle() : sound.zap(player.x, player.z);
          if (!warned.has(msg)) { warned.add(msg); hud.message(msg); }
        }
      } else hazT = 0.2;
    } else if (state === 'ascend') {
      updateAscend(dt); enemies.update(dt, player); things.update(dt, t, player, cam, 0);
      if (lightsUp) updateLightsUp(dt);
    } else if (state === 'title' || state === 'end') {
      const a = t * 0.08;                                    // slow pan across the dock for the title screen
      cam.position.set(22 + Math.sin(a) * 9, 3.2 + Math.sin(a * 0.7) * 0.4, 21.5); cam.rotation.set(-0.05, 0.25 + Math.sin(a) * 0.5, 0); cam.updateMatrixWorld();
      enemies._render(cam.position); things.update(dt, t, dead, cam, 0);
    } else if (state === 'dead') {
      enemies.update(dt, player); roast.update(dt); things.update(dt, t, dead, cam, 0);
      player.camY += (player.y + 0.35 - player.camY) * Math.min(1, dt * 3);
      cam.position.y = player.camY; cam.rotation.z += (0.5 - cam.rotation.z) * Math.min(1, dt * 3); cam.updateMatrixWorld();
    }
    if (state !== 'pause') { level.updateDoors(state === 'play' ? 0 : dt, null); fx.update(dt); level.animate(dt); }
    const f = player.flash * 0.35; level.setFlash(f); enemies.flash = f; gfx.post.uniforms.flash.value = player.flash * 0.06 + whiteOut * 2.6;
  }
  function paintHud() {
    if (state !== 'play' && state !== 'dead') return;
    const W = WEAPONS[player.weapon], b = enemies.boss;
    hud.set(player, enemies.kills, enemies.total, W.name, W.ammo ? player.ammo[W.ammo] : '--', !!player.target);
    hud.boss(b && b.awake && b.alive ? b.hp / b.maxHp : null);
  }
  let last = performance.now(), fpsN = 0, fpsT = last, held = false;     // held (#debug only): frames draw but game time stands still, so tests step it with sim()
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (held) { gfx.renderer.info.reset(); gfx.render(state === 'play' || state === 'dead' || state === 'ascend'); paintHud(); return; }
    if (state === 'pause' && !paintPaused) return;
    gfx.renderer.info.reset();
    logic(dt, now / 1000);
    gfx.render(state === 'play' || state === 'dead' || state === 'ascend');
    paintPaused = false;
    paintHud();
    fpsN++;
    if (now - fpsT > 500) { const i = gfx.renderer.info.render; hud.stats(`${Math.round(fpsN * 1000 / (now - fpsT))} FPS  ${i.calls} DRAWS  ${gfx.W}x${gfx.H}`); fpsN = 0; fpsT = now; }
  }
  gfx.renderer.info.autoReset = false;
  loadLevel(0, 1, true); showTitle();
  requestAnimationFrame(frame);

  if (DEBUG) window.__cc = {
    get state() { return state; }, get level() { return level; }, get enemies() { return enemies; }, get things() { return things; }, get time() { return levelTime; },
    get descent() { return descent; }, get lightsUp() { return lightsUp; }, get gore() { return gore; }, get whiteOut() { return whiteOut; },
    player, gfx, hud, input, roast, startLevel, pause, resume, setGore, tex: texSets, endText: d => { state = 'end'; showEndText(d); },
    sim: sec => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) logic(1 / 60, performance.now() / 1000 + i / 60); },
    freeze: v => { enemies.frozen = v; }, hold: v => { held = v; }, info: () => ({ ...gfx.renderer.info.render }),
    tp: (x, z, yaw = player.yaw) => { player.x = x; player.z = z; player.yaw = yaw; player.y = level.groundAt(x, z, 0.32, 99); player.camY = player.y + 1.6; player.vx = player.vz = 0; }
  };
}

try { boot(); }
catch (err) {
  console.error(err);
  const ov = $('ov');
  const off = /WebGL|context/i.test(String(err && err.message));
  if (ov) ov.innerHTML = `<div class="head red">CAN'T START</div><div class="note">${off ? 'THIS BROWSER HAS 3D GRAPHICS (WEBGL) SWITCHED OFF. IN LIBREWOLF OR FIREFOX, OPEN ABOUT:CONFIG AND SET WEBGL.DISABLED TO FALSE, THEN RELOAD.' : 'SOMETHING WENT WRONG WHILE STARTING.'}</div><div class="note">${String(err && err.message || err).replace(/[<>&]/g, '')}</div>`;
}
