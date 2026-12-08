// Renderer, scenes, cameras, post-processing and quality tiers.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const coarse = matchMedia('(pointer: coarse)').matches;

export const QUALITY = {
  low:    { label: 'LOW',  pr: 1,   bloom: false, samples: 0 },
  medium: { label: 'MED',  pr: 1.5, bloom: true,  samples: 0 },
  high:   { label: 'HIGH', pr: 2,   bloom: true,  samples: 4 }
};
export const QUALITY_ORDER = ['low', 'medium', 'high'];

export class Gfx {
  constructor(canvas, quality) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.1;
    r.autoClear = false;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020306);
    this.scene.fog = new THREE.FogExp2(0x03050a, 0.013);
    this.camera = new THREE.PerspectiveCamera(74, 1, 0.05, 90);
    this.camera.rotation.order = 'YXZ';

    // first-person weapon lives in its own scene so it never clips into walls
    this.vScene = new THREE.Scene();
    this.vCam = new THREE.PerspectiveCamera(52, 1, 0.01, 10);

    this.quality = quality;
    this.composer = null;
    this.size = new THREE.Vector2();
    this._buildComposer();
    this.resize();
  }

  setEnvironment(tex) {
    this.scene.environment = tex; this.scene.environmentIntensity = 0.75;
    this.vScene.environment = tex; this.vScene.environmentIntensity = 1.0;
  }

  setQuality(q) { this.quality = q; this._buildComposer(); this.resize(); }

  _buildComposer() {
    if (this.composer) { this.composer.dispose(); this.composer = null; }
    const q = QUALITY[this.quality];
    if (!q.bloom) return;
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: q.samples });
    const c = this.composer = new EffectComposer(this.renderer, rt);
    c.addPass(new RenderPass(this.scene, this.camera));
    const vp = new RenderPass(this.vScene, this.vCam); vp.clear = false; vp.clearDepth = true;
    c.addPass(vp);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.35, 0.92);
    c.addPass(this.bloom);
    c.addPass(new OutputPass());
  }

  resize() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    const pr = Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].pr);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = this.vCam.aspect = w / h;
    // keep a sane horizontal view on very wide or tall screens
    const aspect = w / h;
    this.camera.fov = aspect > 1 ? THREE.MathUtils.clamp(74 / Math.max(1, aspect / 1.78) ** 0.35, 60, 74) : 80;
    this.camera.updateProjectionMatrix(); this.vCam.updateProjectionMatrix();
    if (this.composer) { this.composer.setPixelRatio(pr); this.composer.setSize(w, h); }
    this.size.set(w, h);
  }

  render(showWeapon) {
    if (this.composer) {
      this.composer.passes[1].enabled = showWeapon;
      this.composer.render();
    } else {
      const r = this.renderer;
      r.setRenderTarget(null); r.clear();
      r.render(this.scene, this.camera);
      if (showWeapon) { r.clearDepth(); r.render(this.vScene, this.vCam); }
    }
  }

  // screen-space muzzle point of the weapon model -> world point in the main view
  viewToWorld(vLocal, depth, out) {
    const p = vLocal.clone().project(this.vCam);           // NDC through the weapon camera
    out.set(p.x, p.y, 0.5).unproject(this.camera);         // same NDC in the main camera
    out.sub(this.camera.position).normalize().multiplyScalar(depth).add(this.camera.position);
    return out;
  }
}

// Environment map: a dark hall with the same light strips as the arena, prefiltered for reflections.
export function buildEnvironment(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x030409);
  const room = new THREE.Mesh(new THREE.BoxGeometry(30, 8, 30), new THREE.MeshBasicMaterial({ color: 0x06080e, side: THREE.BackSide }));
  room.position.y = 3; env.add(room);
  const lamp = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfeaff).multiplyScalar(4) });
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(4, 0.1, 0.5), lamp); m.position.set(j * 8, 6.9, i * 5.5); env.add(m);
  }
  const cyan = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x30e0ff).multiplyScalar(3) });
  for (const [x, z, ry] of [[0, -14.9, 0], [0, 14.9, 0], [-14.9, 0, Math.PI / 2], [14.9, 0, Math.PI / 2]]) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(30, 0.08, 0.05), cyan); s.position.set(x, 1, z); s.rotation.y = ry; env.add(s);
  }
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.03);
  pm.dispose();
  return rt.texture;
}
