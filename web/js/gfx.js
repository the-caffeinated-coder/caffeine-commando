// Retro renderer: the scene draws at a low internal resolution, a dither pass limits the colours,
// and the canvas is scaled up with hard pixel edges. The weapon sprite draws in an overlay pass.
import * as THREE from 'three';

export const coarse = matchMedia('(pointer: coarse)').matches;
export const PIXEL = {
  chunky:  { label: 'CHUNKY',  h: 240 },
  classic: { label: 'CLASSIC', h: 320 },
  sharp:   { label: 'SHARP',   h: 480 }
};
export const PIXEL_ORDER = ['chunky', 'classic', 'sharp'];

const POST_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const POST_FS = `
precision highp float;
varying vec2 vUv; uniform sampler2D tDiffuse; uniform float levels; uniform float flash;
const mat4 BAYER = mat4(0., 8., 2., 10., 12., 4., 14., 6., 3., 11., 1., 9., 15., 7., 13., 5.);
vec3 toSRGB(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  vec3 c = clamp(texture2D(tDiffuse, vUv).rgb * (1.0 + flash), 0.0, 1.0);
  c = toSRGB(c);
  ivec2 p = ivec2(mod(gl_FragCoord.xy, 4.0));
  float d = BAYER[p.x][p.y] / 16.0 - 0.47;
  c = floor(c * levels + d + 0.5) / levels;
  gl_FragColor = vec4(c, 1.0);
}`;

export class Gfx {
  constructor(canvas, pixel) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false });
    r.setPixelRatio(1); r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NoToneMapping; r.autoClear = false;
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x000000);
    this.scene.fog = new THREE.Fog(0x020203, 6, 42);
    this.camera = new THREE.PerspectiveCamera(68, 1, 0.05, 120); this.camera.rotation.order = 'YXZ';
    // weapon overlay: orthographic, y from -1 (bottom) to 1 (top)
    this.overlay = new THREE.Scene(); this.oCam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true });
    this.post = new THREE.ShaderMaterial({ vertexShader: POST_VS, fragmentShader: POST_FS, depthTest: false, depthWrite: false,
      uniforms: { tDiffuse: { value: this.rt.texture }, levels: { value: 22 }, flash: { value: 0 } } });
    this.postScene = new THREE.Scene(); this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post));
    this.pixel = pixel; this.aspect = 1; this.W = 4; this.H = 4;
    this.resize();
  }
  setPixel(p) { this.pixel = p; this.resize(); }
  resize() {
    const cw = Math.max(1, innerWidth), ch = Math.max(1, innerHeight);
    const H = PIXEL[this.pixel].h, W = Math.round(H * cw / ch);
    this.W = W; this.H = H; this.aspect = W / H;
    this.renderer.setSize(W, H, false);
    this.rt.setSize(W, H);
    this.camera.aspect = this.aspect;
    this.camera.fov = this.aspect >= 1 ? THREE.MathUtils.clamp(68 / Math.max(1, this.aspect / 1.78) ** 0.3, 58, 68) : 80;
    this.camera.updateProjectionMatrix();
    Object.assign(this.oCam, { left: -this.aspect, right: this.aspect }); this.oCam.updateProjectionMatrix();
  }
  render(showOverlay) {
    const r = this.renderer;
    r.setRenderTarget(this.rt); r.clear();
    r.render(this.scene, this.camera);
    if (showOverlay) { r.clearDepth(); r.render(this.overlay, this.oCam); }
    r.setRenderTarget(null); r.clear();
    r.render(this.postScene, this.oCam);
  }
}
