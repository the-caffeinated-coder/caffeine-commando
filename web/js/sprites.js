// Sprite baker: photographs the code-built models into palette-limited, outlined pixel sprites.
// Enemies: 8 view angles per frame (death frames from the front). Pickups: one 3/4 view. Weapons: first-person frames.
import * as THREE from 'three';
import { nearest, P } from './palette.js';
import { glitchRig, poseGlitch, crawlerRig, poseCrawler, popupRig, posePopup, leakRig, poseLeak, raceRig, poseRace, singleShotModel, poseSingleShot, frenchPressModel, poseFrenchPress, grinderModel, poseGrinder,
  darkRoastModel, poseDarkRoast, pickupModels, hangingModels, bossRig, poseBoss } from './models.js';

const OUTLINE = [7, 8, 10];
const toSRGB = c => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

function studioEnvironment(renderer) {
  const env = new THREE.Scene(); env.background = new THREE.Color(0x0a0c10);
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfeaff).multiplyScalar(3) });
  for (let i = -2; i <= 2; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(6, 0.2, 0.6), lamp); m.position.set(0, 6, i * 3); env.add(m); }
  const warm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffa060).multiplyScalar(1.5) });
  const w = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4, 8), warm); w.position.set(-7, 2, 0); env.add(w);
  const pm = new THREE.PMREMGenerator(renderer); const tex = pm.fromScene(env, 0.04).texture; pm.dispose(); return tex;
}

export class SpriteBaker {
  constructor(renderer) {
    this.r = renderer;
    this.scene = new THREE.Scene();
    this.scene.environment = studioEnvironment(renderer); this.scene.environmentIntensity = 0.8;
    this.scene.add(new THREE.HemisphereLight(0xb8c8e0, 0x2a2018, 1.1));
    const key = new THREE.DirectionalLight(0xfff2e0, 2.4); key.position.set(-2, 3, 4); this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x8fb8ff, 1.2); rim.position.set(3, 2, -4); this.scene.add(rim);
    this.ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
    this.persp = new THREE.PerspectiveCamera(50, 4 / 3, 0.01, 10);
    let type = THREE.FloatType;
    if (!renderer.extensions.has('EXT_color_buffer_float')) type = THREE.UnsignedByteType;
    this.type = type;
    this.rts = new Map();
  }
  _rt(w, h) {
    const k = w + 'x' + h; let rt = this.rts.get(k);
    if (!rt) { rt = new THREE.WebGLRenderTarget(w, h, { type: this.type, depthBuffer: true }); this.rts.set(k, rt); }
    return rt;
  }
  // render the current scene to (2w x 2h), shrink 2:1, quantise to the palette, outline; returns RGBA rows top-down
  _shoot(camera, w, h, outline) {
    const W = w * 2, H = h * 2, rt = this._rt(W, H), r = this.r;
    const prevTarget = r.getRenderTarget(), prevClear = r.getClearAlpha(); const cc = new THREE.Color(); r.getClearColor(cc);
    r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(); r.render(this.scene, camera);
    const buf = this.type === THREE.FloatType ? new Float32Array(W * H * 4) : new Uint8Array(W * H * 4);
    r.readRenderTargetPixels(rt, 0, 0, W, H, buf);
    r.setRenderTarget(prevTarget); r.setClearColor(cc, prevClear);
    const scale = this.type === THREE.FloatType ? 1 : 1 / 255;
    const out = new Uint8ClampedArray(w * h * 4), solid = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let R = 0, G = 0, B = 0, A = 0;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
        const k = ((y * 2 + j) * W + x * 2 + i) * 4, a = Math.min(1, buf[k + 3] * scale);
        R += buf[k] * scale * a; G += buf[k + 1] * scale * a; B += buf[k + 2] * scale * a; A += a;
      }
      const ty = h - 1 - y, o = (ty * w + x) * 4;          // GL rows are bottom-up
      if (A / 4 < 0.45) continue;
      const c = nearest(toSRGB(Math.min(1, R / A)) * 255 | 0, toSRGB(Math.min(1, G / A)) * 255 | 0, toSRGB(Math.min(1, B / A)) * 255 | 0);
      out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; solid[ty * w + x] = 1;
    }
    if (outline) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (solid[y * w + x]) continue;
      if ((x > 0 && solid[y * w + x - 1]) || (x < w - 1 && solid[y * w + x + 1]) || (y > 0 && solid[(y - 1) * w + x]) || (y < h - 1 && solid[(y + 1) * w + x])) {
        const o = (y * w + x) * 4; out[o] = OUTLINE[0]; out[o + 1] = OUTLINE[1]; out[o + 2] = OUTLINE[2]; out[o + 3] = 255;
      }
    }
    return out;
  }
  _sheet(cols, rows, cw, ch) {
    const c = document.createElement('canvas'); c.width = cols * cw; c.height = rows * ch;
    const g = c.getContext('2d'); return { c, g, cols, rows, cw, ch };
  }
  _put(sheet, px, col, row) { sheet.g.putImageData(new ImageData(px, sheet.cw, sheet.ch), col * sheet.cw, row * sheet.ch); }
  _texture(sheet) {
    const t = new THREE.CanvasTexture(sheet.c);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  }
  // ortho camera looking at the model from slightly above; returns the pixel row of the ground point
  _frameOrtho(size, elev, cyFrac = 0.33) {           // cyFrac: the height the camera looks at, as a share of size
    const c = this.ortho, hs = size / 2;
    Object.assign(c, { left: -hs, right: hs, top: hs, bottom: -hs }); c.updateProjectionMatrix();
    const cy = size * cyFrac, d = 10;
    c.position.set(0, cy + Math.sin(elev) * d, Math.cos(elev) * d); c.lookAt(0, cy, 0); c.updateMatrixWorld();
    const g = new THREE.Vector3(0, 0, 0).project(c);
    return (1 - (g.y * 0.5 + 0.5));                         // 0 = top, 1 = bottom
  }

  // enemy: frames = [[anim, frameIndex, allAngles]]
  bakeEnemy(rig, pose, { px, size, elev, frames, cy }) {
    this.scene.add(rig.root);
    const rows = frames.length, sheet = this._sheet(8, rows, px, px), anchor = this._frameOrtho(size, elev, cy), index = {};
    frames.forEach(([anim, f, all], row) => {
      for (let a = 0; a < 8; a++) {
        if (!all && a > 0) break;
        rig.root.rotation.y = -a * Math.PI / 4;
        pose(rig, anim, f); rig.root.updateMatrixWorld(true);
        this._put(sheet, this._shoot(this.ortho, px, px, true), a, row);
      }
      (index[anim] || (index[anim] = []))[f] = row;
    });
    this.scene.remove(rig.root);
    return { tex: this._texture(sheet), rows, index, size, anchor };
  }
  bakeEnemies(M) {
    const glitch = this.bakeEnemy(glitchRig(M), poseGlitch, { px: 48, size: 0.9, elev: 0.3,
      frames: [['walk', 0, 1], ['walk', 1, 1], ['walk', 2, 1], ['walk', 3, 1], ['attack', 0, 1], ['attack', 1, 1], ['die', 0, 0], ['die', 1, 0], ['die', 2, 0], ['die', 3, 0]] });
    const crawler = this.bakeEnemy(crawlerRig(M), poseCrawler, { px: 112, size: 2.6, elev: 0.22,
      frames: [['walk', 0, 1], ['walk', 1, 1], ['walk', 2, 1], ['walk', 3, 1], ['aim', 0, 1], ['leap', 0, 1], ['strike', 0, 1], ['die', 0, 0], ['die', 1, 0], ['die', 2, 0], ['die', 3, 0]] });
    const popup = this.bakeEnemy(popupRig(M), posePopup, { px: 88, size: 2.3, elev: 0.12,
      frames: [['idle', 0, 1], ['aim', 0, 1], ['fire', 0, 1], ['die', 0, 0], ['die', 1, 0], ['die', 2, 0], ['die', 3, 0]] });
    const leak = this.bakeEnemy(leakRig(M), poseLeak, { px: 72, size: 1.5, elev: 0.3,
      frames: [['walk', 0, 1], ['walk', 1, 1], ['walk', 2, 1], ['walk', 3, 1], ['attack', 0, 1], ['attack', 1, 1], ['spit', 0, 1], ['die', 0, 0], ['die', 1, 0], ['die', 2, 0], ['die', 3, 0]] });
    const race = { px: 72, size: 1.8, elev: 0.22,
      frames: [['fly', 0, 1], ['fly', 1, 1], ['aim', 0, 1], ['down', 0, 1], ['down', 1, 1], ['die', 0, 0], ['die', 1, 0], ['die', 2, 0], ['die', 3, 0]] };
    const raceA = this.bakeEnemy(raceRig(M, M.eCyan), poseRace, race), raceB = this.bakeEnemy(raceRig(M, M.eAmber), poseRace, race);
    return { glitch, crawler, popup, leak, raceA, raceB };
  }
  bakePickups(M) {
    const models = pickupModels(M), keys = Object.keys(models), px = 56;
    const sheet = this._sheet(keys.length, 1, px, px), out = {};
    keys.forEach((k, i) => {
      const { g, size } = models[k];
      this.scene.add(g); g.rotation.y = 0.65;
      const anchor = this._frameOrtho(size, 0.32); g.updateMatrixWorld(true);
      this._put(sheet, this._shoot(this.ortho, px, px, true), i, 0);
      this.scene.remove(g);
      out[k] = { col: i, size, anchor };
    });
    const tex = this._texture(sheet);
    for (const k of keys) out[k].tex = tex, out[k].cols = keys.length;
    return out;
  }
  // Level 5's hanging decorations: tall (the chain runs up to 4.6 m), so a bigger cell, framed round the middle.
  // Same shape as bakePickups' entries, so things.js treats them alike.
  bakeDecor(M) {
    const models = hangingModels(M), keys = Object.keys(models), px = 224;
    const sheet = this._sheet(keys.length, 1, px, px), out = {};
    keys.forEach((k, i) => {
      const { g, size } = models[k];
      this.scene.add(g); g.rotation.y = 0.5;
      const anchor = this._frameOrtho(size, 0.1, 0.5); g.updateMatrixWorld(true);
      this._put(sheet, this._shoot(this.ortho, px, px, true), i, 0);
      this.scene.remove(g);
      out[k] = { col: i, size, anchor };
    });
    const tex = this._texture(sheet);
    for (const k of keys) out[k].tex = tex, out[k].cols = keys.length;
    return out;
  }
  // the Code Breaker: baked when Level 5 first loads (and again for the other GORE setting), not at boot
  bakeBoss(M, gore) {
    return this.bakeEnemy(bossRig(M, gore), poseBoss, { px: 160, size: 4.4, elev: 0.12, cy: 0.42,
      frames: [['idle', 0, 1], ['walk', 0, 1], ['walk', 1, 1], ['walk', 2, 1], ['walk', 3, 1], ['windup', 0, 1], ['swing', 0, 1], ['throwWind', 0, 1], ['throw', 0, 1],
        ['slamWind', 0, 1], ['slam', 0, 1], ['roar', 0, 1], ['die', 0, 0], ['die', 1, 0], ['die', 2, 0], ['die', 3, 0]] });
  }
  // first-person weapon frames, drawn bottom-anchored in the overlay
  bakeWeapons(M) {
    const W = 200, H = 150, cam = this.persp; cam.aspect = W / H; cam.fov = 50; cam.position.set(0, 0, 0); cam.rotation.set(0, 0, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const defs = [['single', singleShotModel(M), poseSingleShot, ['idle', 'fire']], ['press', frenchPressModel(M), poseFrenchPress, ['idle', 'fire', 'pump1', 'pump2']],
      ['grinder', grinderModel(M), poseGrinder, ['idle', 'fire', 'spin']], ['roast', darkRoastModel(M), poseDarkRoast, ['idle', 'fire', 'load']]];
    const out = {};
    for (const [id, model, pose, frames] of defs) {
      const sheet = this._sheet(frames.length, 1, W, H);
      this.scene.add(model.root);
      frames.forEach((fr, i) => { pose(model, fr); model.root.updateMatrixWorld(true); this._put(sheet, this._shoot(cam, W, H, false), i, 0); });
      this.scene.remove(model.root);
      out[id] = { tex: this._texture(sheet), frames, w: W, h: H };
    }
    return out;
  }
}

// a camera-facing (yaw only) sprite quad, feet at its origin
export function spriteMesh(sheet, worldSize, anchor) {
  const geo = new THREE.PlaneGeometry(worldSize, worldSize);
  geo.translate(0, worldSize * (anchor - 0.5), 0);             // put the ground point of the image at y = 0
  const tex = sheet.clone(); tex.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, transparent: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 2;
  return m;
}
export function setFrame(mesh, cols, rows, col, row) {
  const t = mesh.material.map; t.repeat.set(1 / cols, 1 / rows); t.offset.set(col / cols, 1 - (row + 1) / rows);
}
