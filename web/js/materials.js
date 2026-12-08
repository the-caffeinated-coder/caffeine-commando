// Shared materials and procedurally drawn textures (no image files).
import * as THREE from 'three';

const glow = (hex, k) => new THREE.Color(hex).multiplyScalar(k);

function canvasTex(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (repeat) t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  return t;
}
// deterministic noise so textures look the same every run
let seed = 1337;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function noise(g, w, h, amount, alpha) {
  for (let i = 0; i < w * h * amount; i++) {
    const v = rnd() * 255 | 0; g.fillStyle = `rgba(${v},${v},${v},${alpha})`;
    g.fillRect(rnd() * w | 0, rnd() * h | 0, 1 + (rnd() * 2 | 0), 1);
  }
}

// ---- floor: 2x2 raised-floor tiles per texture repeat (1.2 m), one perforated
function drawFloor(g, w, h, rough) {
  const t = w / 2;
  g.fillStyle = rough ? '#5a5a5a' : '#10141c'; g.fillRect(0, 0, w, h);
  for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
    const x0 = tx * t, y0 = ty * t;
    if (!rough) {
      const gr = g.createLinearGradient(x0, y0, x0 + t, y0 + t);
      gr.addColorStop(0, '#131823'); gr.addColorStop(1, '#0c1018'); g.fillStyle = gr; g.fillRect(x0 + 3, y0 + 3, t - 6, t - 6);
    }
    if (tx === 1 && ty === 0) {               // perforated tile
      g.fillStyle = rough ? '#c8c8c8' : '#06080c';
      for (let py = 18; py < t - 12; py += 12) for (let px = 18; px < t - 12; px += 12) { g.beginPath(); g.arc(x0 + px, y0 + py, 2.6, 0, 7); g.fill(); }
    }
    g.strokeStyle = rough ? '#ffffff' : '#030407'; g.lineWidth = 4; g.strokeRect(x0 + 1, y0 + 1, t - 2, t - 2);
    if (!rough) { g.strokeStyle = 'rgba(120,150,190,.10)'; g.lineWidth = 1; g.strokeRect(x0 + 4.5, y0 + 4.5, t - 9, t - 9); }
  }
  noise(g, w, h, rough ? 0.08 : 0.04, rough ? 0.25 : 0.05);
}

function drawWall(g, w, h, bump) {
  g.fillStyle = bump ? '#808080' : '#0e121a'; g.fillRect(0, 0, w, h);
  // two panels per tile with seams, a recessed band and fasteners
  g.fillStyle = bump ? '#202020' : '#06080c';
  g.fillRect(0, 0, w, 4); g.fillRect(0, 0, 4, h); g.fillRect(w / 2 - 2, 0, 4, h);
  g.fillStyle = bump ? '#5a5a5a' : '#0b0e15'; g.fillRect(10, h * 0.62, w - 20, h * 0.08);
  g.fillStyle = bump ? '#d0d0d0' : '#1b2230';
  for (const x of [14, w / 2 - 14, w / 2 + 14, w - 14]) for (const y of [14, h - 14]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.fill(); }
  noise(g, w, h, 0.03, bump ? 0.15 : 0.04);
}

function drawRackDoor(g, w, h, bump) {
  g.fillStyle = bump ? '#7a7a7a' : '#2a3242'; g.fillRect(0, 0, w, h);
  g.fillStyle = bump ? '#1a1a1a' : '#06080c';
  for (let y = 22; y < h - 22; y += 7) for (let x = 14 + ((y / 7) & 1) * 3.5; x < w - 26; x += 7) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
  g.fillStyle = bump ? '#e0e0e0' : '#5d6878'; g.fillRect(w - 16, h * 0.38, 5, h * 0.24);   // handle
  g.strokeStyle = bump ? '#303030' : '#0a0c11'; g.lineWidth = 6; g.strokeRect(3, 3, w - 6, h - 6);
}

function drawScreen(g, w, h) {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(80,230,255,.35)'; g.lineWidth = 1;
  for (let y = 0.5; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  for (let i = 0; i < 46; i++) {                       // columns of readout bars
    const x = 8 + (i % 6) * 20, y = 10 + (i / 6 | 0) * 30, len = 6 + rnd() * 12;
    g.fillStyle = rnd() < 0.15 ? 'rgba(255,170,60,.95)' : 'rgba(90,235,255,.9)'; g.fillRect(x, y, len, 3);
  }
  g.strokeStyle = 'rgba(90,235,255,.8)'; g.lineWidth = 2; g.strokeRect(2, 2, w - 4, h - 4);
  g.beginPath(); for (let x = 0; x < w; x += 4) g.lineTo(x, h - 40 + Math.sin(x * 0.12) * 10 + rnd() * 6); g.stroke();
}

function drawHazard(g, w, h) {
  g.fillStyle = '#0b0b0b'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffae2b';
  for (let x = -h; x < w + h; x += 40) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 20, h); g.lineTo(x + 20 + h, 0); g.lineTo(x + h, 0); g.fill(); }
}

function drawRadial(g, w, h, stops) {
  const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
}

function drawFlash(g, w, h) {
  drawRadial(g, w, h, [[0, 'rgba(255,255,255,1)'], [0.18, 'rgba(255,220,170,.9)'], [0.45, 'rgba(255,140,60,.25)'], [1, 'rgba(255,120,40,0)']]);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    g.save(); g.translate(w / 2, h / 2); g.rotate(i * Math.PI / 3 + 0.3);
    const gr = g.createLinearGradient(0, 0, w / 2, 0); gr.addColorStop(0, 'rgba(255,230,190,.9)'); gr.addColorStop(1, 'rgba(255,140,60,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -3); g.lineTo(w / 2, 0); g.lineTo(0, 3); g.fill(); g.restore();
  }
}

export function makeMaterials() {
  const T = {
    floor: canvasTex(256, 256, (g, w, h) => drawFloor(g, w, h, false), { repeat: [32 / 1.2, 32 / 1.2] }),
    floorRough: canvasTex(256, 256, (g, w, h) => drawFloor(g, w, h, true), { srgb: false, repeat: [32 / 1.2, 32 / 1.2] }),
    wall: canvasTex(256, 256, (g, w, h) => drawWall(g, w, h, false)),
    wallBump: canvasTex(256, 256, (g, w, h) => drawWall(g, w, h, true), { srgb: false }),
    rack: canvasTex(128, 448, (g, w, h) => drawRackDoor(g, w, h, false)),
    rackBump: canvasTex(128, 448, (g, w, h) => drawRackDoor(g, w, h, true), { srgb: false }),
    hazard: canvasTex(256, 64, drawHazard),
    screen: canvasTex(128, 256, drawScreen),
    blob: canvasTex(64, 64, (g, w, h) => drawRadial(g, w, h, [[0, 'rgba(0,0,0,.85)'], [0.55, 'rgba(0,0,0,.45)'], [1, 'rgba(0,0,0,0)']])),
    soft: canvasTex(64, 64, (g, w, h) => drawRadial(g, w, h, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']])),
    flash: canvasTex(128, 128, drawFlash)
  };
  T.blob.wrapS = T.blob.wrapT = T.soft.wrapS = T.soft.wrapT = T.flash.wrapS = T.flash.wrapT = THREE.ClampToEdgeWrapping;

  const M = {
    floor: new THREE.MeshStandardMaterial({ map: T.floor, roughnessMap: T.floorRough, roughness: 0.55, metalness: 0.55, envMapIntensity: 1.2 }),
    wall: new THREE.MeshStandardMaterial({ map: T.wall, bumpMap: T.wallBump, bumpScale: 1.5, roughness: 0.55, metalness: 0.6 }),
    ceiling: new THREE.MeshStandardMaterial({ color: 0x07090e, roughness: 0.9, metalness: 0.2 }),
    rackFront: new THREE.MeshStandardMaterial({ map: T.rack, bumpMap: T.rackBump, bumpScale: 1.2, roughness: 0.38, metalness: 0.7, envMapIntensity: 1.4 }),
    rackSide: new THREE.MeshStandardMaterial({ color: 0x1c222d, roughness: 0.28, metalness: 0.85 }),
    gunmetal: new THREE.MeshStandardMaterial({ color: 0x262b34, roughness: 0.32, metalness: 0.9 }),
    graphite: new THREE.MeshPhysicalMaterial({ color: 0x16191f, roughness: 0.38, metalness: 0.7, clearcoat: 1, clearcoatRoughness: 0.15 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdfe5ee, roughness: 0.1, metalness: 1 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xd07a3e, roughness: 0.22, metalness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0d0f13, roughness: 0.85, metalness: 0.1 }),
    unit: new THREE.MeshStandardMaterial({ color: 0x9aa3b2, roughness: 0.35, metalness: 0.7 }),
    vent: new THREE.MeshStandardMaterial({ color: 0x0a0c10, roughness: 0.6, metalness: 0.5 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xbfe8ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, clearcoat: 1, depthWrite: false }),
    coffee: new THREE.MeshStandardMaterial({ color: 0x3a1c0c, roughness: 0.15, metalness: 0.1, emissive: 0x2a1004, emissiveIntensity: 0.6 }),
    shell: new THREE.MeshPhysicalMaterial({ color: 0x0f1620, roughness: 0.22, metalness: 0.65, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.9, iridescenceIOR: 1.45 }),
    hazard: new THREE.MeshStandardMaterial({ map: T.hazard, roughness: 0.6, metalness: 0.2, emissive: 0xffffff, emissiveMap: T.hazard, emissiveIntensity: 0.08 }),
    blob: new THREE.MeshBasicMaterial({ map: T.blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, fog: false }),
    // emissives: colours above 1.0 feed the bloom pass
    eCyan: new THREE.MeshBasicMaterial({ color: glow(0x38e8ff, 3.2) }),
    eCyanSoft: new THREE.MeshBasicMaterial({ color: glow(0x38e8ff, 1.4) }),
    eRed: new THREE.MeshBasicMaterial({ color: glow(0xff2a2a, 3) }),
    eAmber: new THREE.MeshBasicMaterial({ color: glow(0xffa040, 3.2) }),
    eLamp: new THREE.MeshBasicMaterial({ color: glow(0xe6efff, 2.6) }),
    eCopper: new THREE.MeshBasicMaterial({ color: glow(0xff8a3d, 3.5) }),
    eWhite: new THREE.MeshBasicMaterial({ color: glow(0xffffff, 2.5) }),
    screen: new THREE.MeshBasicMaterial({ map: T.screen, color: glow(0xffffff, 1.6) }),
    led: new THREE.MeshBasicMaterial({ color: 0xffffff })
  };
  return { T, M, glow };
}
