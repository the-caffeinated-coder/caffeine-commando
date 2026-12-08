// Procedural models: Glitch, Web Crawler, Bean Rifle. No model files; every shape is built here.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Baker, xf } from './bake.js';

const mesh = (g, m, p) => { const o = new THREE.Mesh(g, m); if (p) p.add(o); return o; };
// tapered limb segment from the origin along +X
function seg(r0, r1, len, sides = 10) {
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1); g.rotateZ(-Math.PI / 2); g.translate(len / 2, 0, 0); return g;
}
const additive = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false });

// ------------------------------------------------------------------ Glitch: small chrome beetle
// Body parts are merged per material once and shared by every Glitch; legs are bones that drive instanced meshes.
let G = null;
function glitchGeo() {
  if (G) return G;
  const b = new Baker();
  b.add(new THREE.SphereGeometry(0.2, 28, 16), 'chrome', xf(0, 0, 0, 0, 0.82, 0.48, 1.25));
  b.add(new THREE.SphereGeometry(0.1, 24, 14), 'chrome', xf(0, 0, 0.3, 0, 1.15, 0.78, 1));
  b.add(new THREE.SphereGeometry(0.1, 24, 14), 'ghost', xf(0, 0, 0.3, 0, 1.15, 0.78, 1));
  const mand = new THREE.ConeGeometry(0.016, 0.09, 8); mand.rotateX(Math.PI / 2);
  const ant = seg(0.006, 0.002, 0.16, 6);
  for (const s of [-1, 1]) {
    b.add(new THREE.SphereGeometry(0.026, 12, 8), 'eye', xf(s * 0.052, 0.035, 0.385));
    b.add(mand, 'chrome', xf(s * 0.04, -0.03, 0.42, -s * 0.35));
    b.add(ant, 'chrome', new THREE.Matrix4().makeTranslation(s * 0.035, 0.06, 0.34).multiply(new THREE.Matrix4().makeRotationY(s > 0 ? -1.2 : Math.PI + 1.2)).multiply(new THREE.Matrix4().makeRotationZ(0.6)));
    const half = new THREE.SphereGeometry(0.22, 28, 14, s < 0 ? -Math.PI / 2 : Math.PI / 2, Math.PI, 0, Math.PI / 2);
    const m = xf(s * 0.014, 0.01, -0.02, 0, 1, 0.6, 1.36, 0, -s * 0.07);
    b.add(half, 'shell', m); b.add(half, 'ghost', m);
  }
  b.add(new THREE.BoxGeometry(0.014, 0.012, 0.52), 'seam', xf(0, 0.128, -0.03));
  const geos = b.geometries();
  const ub = new Baker(); ub.add(seg(0.017, 0.012, 0.17), 'u', xf()); ub.add(new THREE.SphereGeometry(0.019, 10, 8), 'u', xf(0.17, 0, 0));
  G = { chrome: geos.get('chrome'), shell: geos.get('shell'), eye: geos.get('eye'), seam: geos.get('seam'), ghost: geos.get('ghost'),
        up: ub.geometries().get('u'), lo: seg(0.012, 0.003, 0.21) };
  return G;
}
export function glitchLegGeometry() { const g = glitchGeo(); return { up: g.up, lo: g.lo }; }
const ghostMats = [0xff2040, 0x20e0ff].map(c => additive(new THREE.Color(c).multiplyScalar(1.0), 0.45));
export function buildGlitch(M) {
  const g = glitchGeo();
  const root = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.17; root.add(body);
  const shellMat = M.shell.clone();                       // own copy so hits can flash it
  const seamMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x38e8ff).multiplyScalar(2.5) });
  mesh(g.chrome, M.chrome, body); mesh(g.shell, shellMat, body); mesh(g.eye, M.eRed, body); mesh(g.seam, seamMat, body);
  const ghosts = ghostMats.map(m => { const o = mesh(g.ghost, m, body); o.visible = false; return o; });
  const legs = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const hip = new THREE.Group(); hip.position.set(s * 0.12, -0.02, 0.13 - k * 0.13); body.add(hip);
    const baseYaw = (s > 0 ? 0 : Math.PI) + s * (k - 1) * 0.55;    // front legs splay forward, rear legs back
    const lift = new THREE.Group(); hip.add(lift);
    const knee = new THREE.Group(); knee.position.x = 0.17; lift.add(knee);
    legs.push({ hip, lift, knee, s, k, baseYaw });
  }
  return { root, body, legs, shellMat, seamMat, ghosts };
}

// ------------------------------------------------------------------ Web Crawler: spider mech
let C = null;
export const CRAWLER = { L1: 0.64, L2: 0.8, hipY: -0.02 };
const LEG_ANGLES = [0.5, 1.15, 1.85, 2.5];               // radians from forward, per side
function crawlerGeo() {
  if (C) return C;
  const prof = [[0, -0.15], [0.2, -0.14], [0.32, -0.07], [0.36, 0.0], [0.33, 0.07], [0.22, 0.14], [0.08, 0.175], [0, 0.18]].map(([x, y]) => new THREE.Vector2(x, y));
  const b = new Baker();
  b.add(new THREE.LatheGeometry(prof, 40), 'graphite', xf(0, 0, 0, 0, 1, 1, 1.12));
  b.add(new THREE.SphereGeometry(0.4, 32, 20), 'graphite', xf(0, 0.1, -0.56, 0, 0.82, 0.6, 1.12));
  const plate = new THREE.SphereGeometry(0.3, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.4);
  b.add(plate, 'plate', xf(0, 0.09, 0, 0, 1.0, 0.42, 1.22)); b.add(plate, 'plate', xf(0, 0.15, -0.56, 0, 1.12, 0.62, 1.5));
  const ring = new THREE.TorusGeometry(1, 0.03, 8, 48);
  for (const dz of [-0.12, 0.08, 0.26]) { const k = Math.sqrt(Math.max(0, 1 - (dz / 0.45) ** 2)); b.add(ring, 'ring', xf(0, 0.1, -0.56 - dz, 0, 0.33 * k + 0.004, 0.245 * k + 0.004, 1)); }
  const fang = new THREE.ConeGeometry(0.025, 0.16, 10); fang.rotateX(Math.PI / 2);
  for (const s of [-1, 1]) {
    b.add(new THREE.SphereGeometry(0.018, 10, 8), 'pip', xf(s * 0.15, 0.09, 0.3));
    b.add(fang, 'chrome', xf(s * 0.08, -0.1, 0.36, -s * 0.25, 1, 1, 1, 0.5));
  }
  const hips = [];
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const a = LEG_ANGLES[k] * s, hp = new THREE.Vector3(Math.sin(a) * 0.3, CRAWLER.hipY, Math.cos(a) * 0.33 - (k > 1 ? 0.08 : 0));
    hips.push(hp); b.add(new THREE.SphereGeometry(0.055, 14, 10), 'chrome', xf(hp.x, hp.y, hp.z));
  }
  b.add(new THREE.TorusGeometry(0.085, 0.02, 12, 32), 'chrome', xf(0, 0.03, 0.37));
  const geos = b.geometries();
  C = { graphite: geos.get('graphite'), plate: geos.get('plate'), ring: geos.get('ring'), pip: geos.get('pip'), chrome: geos.get('chrome'), hips,
        eye: new THREE.SphereGeometry(0.066, 20, 14), up: seg(0.05, 0.034, CRAWLER.L1, 12), lo: seg(0.034, 0.006, CRAWLER.L2, 12),
        stripe: new THREE.BoxGeometry(CRAWLER.L1 * 0.8, 0.012, 0.012).translate(CRAWLER.L1 * 0.45, 0.042, 0),
        knee: new THREE.SphereGeometry(0.045, 14, 10), laser: new THREE.BoxGeometry(0.012, 0.012, 1).translate(0, 0, 0.5), dot: new THREE.PlaneGeometry(0.22, 0.22) };
  return C;
}
export function crawlerLegGeometry() { const c = crawlerGeo(); return { up: c.up, lo: c.lo, knee: c.knee, stripe: c.stripe }; }
let crawlerShared = null;
export function buildCrawler(M, T) {
  const g = crawlerGeo();
  if (!crawlerShared) crawlerShared = {
    ring: new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff3030).multiplyScalar(1.8) }),
    laser: additive(new THREE.Color(0xff2020).multiplyScalar(2.5), 0.85)
  };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const plateMat = new THREE.MeshPhysicalMaterial({ color: 0x3a0b10, roughness: 0.25, metalness: 0.6, clearcoat: 1, clearcoatRoughness: 0.06 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2a2a).multiplyScalar(4) });
  mesh(g.graphite, M.graphite, body); mesh(g.plate, plateMat, body); mesh(g.ring, crawlerShared.ring, body); mesh(g.pip, M.eRed, body); mesh(g.chrome, M.chrome, body);
  const eyePivot = new THREE.Group(); eyePivot.position.set(0, 0.03, 0.37); body.add(eyePivot);
  mesh(g.eye, eyeMat, eyePivot).position.z = -0.01;
  const laserMat = crawlerShared.laser.clone();
  const laser = mesh(g.laser, laserMat, eyePivot);
  const dot = new THREE.Mesh(g.dot, new THREE.MeshBasicMaterial({ map: T.soft, color: new THREE.Color(0xff3030).multiplyScalar(4), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  root.add(dot);
  const legs = [];
  let i = 0;
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) {
    const a = LEG_ANGLES[k] * s;
    legs.push({ a, s, k, hipLocal: g.hips[i++], home: new THREE.Vector3(Math.sin(a) * 1.08, 0, Math.cos(a) * 1.0 - (k > 1 ? 0.15 : 0)),
      foot: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, step: false,
      upP: new THREE.Vector3(), upQ: new THREE.Quaternion(), loP: new THREE.Vector3(), loQ: new THREE.Quaternion(), loS: 1, knP: new THREE.Vector3() });
  }
  const order = [0, 1, 2, 3, 7, 6, 5, 4];                 // ring order for the gait: neighbours never lift together
  order.forEach((li, j) => { legs[li].nb = [order[(j + 7) % 8], order[(j + 1) % 8]]; });
  return { root, body, legs, eyePivot, eyeMat, plateMat, laser, laserMat, dot };
}

// ------------------------------------------------------------------ Bean Rifle (first-person)
export function buildRifle(M, T) {
  const root = new THREE.Group();
  const gun = new THREE.Group(); gun.scale.setScalar(0.9); root.add(gun);
  const shape = (pts, depth, bevel) => {
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) { const p = pts[i]; if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); }
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 });
    geo.translate(0, 0, -depth / 2); geo.rotateY(Math.PI / 2);   // profile x -> -z (forward), extrude -> x
    return geo;
  };
  // receiver: sleek wedge, forward is +x in the profile
  const receiver = mesh(shape([[0, 0.0], [0.0, 0.045], [0.04, 0.072, 0.1, 0.075], [0.3, 0.075], [0.4, 0.07, 0.44, 0.045], [0.44, 0.0], [0.3, -0.018], [0.08, -0.018], [0.02, -0.014, 0, 0]], 0.052, 0.008), M.graphite, gun);
  const grip = mesh(shape([[0.1, -0.012], [0.16, -0.012], [0.13, -0.14], [0.075, -0.14], [0.07, -0.08, 0.1, -0.012]], 0.04, 0.008), M.rubber, gun);
  const stock = mesh(shape([[0.0, 0.04], [-0.12, 0.03], [-0.13, -0.035], [0.0, -0.012]], 0.044, 0.007), M.gunmetal, gun);
  // copper accents along both flanks
  for (const s of [-1, 1]) {
    const a = mesh(new THREE.BoxGeometry(0.003, 0.004, 0.26), M.copper, gun); a.position.set(s * 0.034, 0.035, -0.2);
    const b = mesh(new THREE.BoxGeometry(0.003, 0.03, 0.08), M.copper, gun); b.position.set(s * 0.034, 0.0, -0.36);
  }
  // shroud with glowing vents
  const shroud = mesh(new RoundedBoxGeometry(0.05, 0.048, 0.16, 3, 0.012), M.gunmetal, gun); shroud.position.set(0, 0.03, -0.5);
  const vents = [];
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const v = mesh(new THREE.BoxGeometry(0.003, 0.026, 0.012), M.eCopper, gun); v.position.set(s * 0.0262, 0.03, -0.45 - i * 0.03); vents.push(v);
  }
  const barrel = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 16), M.chrome, gun); barrel.rotation.x = Math.PI / 2; barrel.position.set(0, 0.03, -0.63);
  const brake = mesh(new THREE.CylinderGeometry(0.019, 0.017, 0.045, 20), M.copper, gun); brake.rotation.x = Math.PI / 2; brake.position.set(0, 0.03, -0.71);
  const ring = mesh(new THREE.TorusGeometry(0.019, 0.003, 8, 24), M.eCopper, gun); ring.position.set(0, 0.03, -0.735);
  // coffee chamber on top: glass capsule with sloshing coffee
  const capGeo = new THREE.CylinderGeometry(0.019, 0.019, 0.01, 20);
  const glass = mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.12, 24, 1, true), M.glass, gun); glass.rotation.x = Math.PI / 2; glass.position.set(0, 0.098, -0.21);
  const liquid = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.11, 20), M.coffee, gun); liquid.rotation.x = Math.PI / 2; liquid.position.set(0, 0.095, -0.21);
  for (const z of [-0.15, -0.27]) { const c = mesh(capGeo, M.chrome, gun); c.rotation.x = Math.PI / 2; c.position.set(0, 0.098, z); }
  const glowBean = mesh(new THREE.SphereGeometry(0.006, 10, 8), M.eCopper, gun); glowBean.position.set(0, 0.1, -0.21);
  // holo sight
  const sight = new THREE.Group(); sight.position.set(0, 0.098, -0.36); gun.add(sight);
  for (const s of [-1, 1]) { const p = mesh(new THREE.BoxGeometry(0.004, 0.034, 0.01), M.gunmetal, sight); p.position.set(s * 0.02, 0.02, 0); }
  mesh(new THREE.BoxGeometry(0.044, 0.004, 0.01), M.gunmetal, sight).position.y = 0.038;
  const reticle = mesh(new THREE.PlaneGeometry(0.006, 0.006), M.eCyan, sight); reticle.position.set(0, 0.02, 0);

  const muzzle = new THREE.Object3D(); muzzle.position.set(0, 0.03, -0.75); gun.add(muzzle);
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshBasicMaterial({ map: T.flash, color: new THREE.Color(0xffc890).multiplyScalar(3), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  flash.position.set(0, 0.03, -0.8); flash.visible = false; gun.add(flash);
  return { root, gun, muzzle, flash, liquid, vents };
}
