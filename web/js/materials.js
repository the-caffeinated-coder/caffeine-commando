// Materials for the 3D models that get baked into sprites.
import * as THREE from 'three';

const glow = (hex, k) => new THREE.Color(hex).multiplyScalar(k);
export function makeMaterials() {
  return {
    gunmetal: new THREE.MeshStandardMaterial({ color: 0x3a404a, roughness: 0.35, metalness: 0.85 }),
    graphite: new THREE.MeshStandardMaterial({ color: 0x23272e, roughness: 0.35, metalness: 0.7 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdfe5ee, roughness: 0.12, metalness: 1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0x8a939f, roughness: 0.35, metalness: 0.9 }),
    copper: new THREE.MeshStandardMaterial({ color: 0xd07a3e, roughness: 0.25, metalness: 1 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85, metalness: 0.1 }),
    wood: new THREE.MeshStandardMaterial({ color: 0x6b4022, roughness: 0.6, metalness: 0.05 }),
    glass: new THREE.MeshStandardMaterial({ color: 0xbfe8ff, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.45 }),
    coffee: new THREE.MeshStandardMaterial({ color: 0x3a1c0c, roughness: 0.2, metalness: 0.1 }),
    cream: new THREE.MeshStandardMaterial({ color: 0xf2e6cf, roughness: 0.5, metalness: 0 }),
    cupRed: new THREE.MeshStandardMaterial({ color: 0xb8302a, roughness: 0.45, metalness: 0.1 }),
    paper: new THREE.MeshStandardMaterial({ color: 0xe9dcc2, roughness: 0.8, metalness: 0 }),
    burlap: new THREE.MeshStandardMaterial({ color: 0x9a7448, roughness: 0.9, metalness: 0 }),
    bean: new THREE.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.35, metalness: 0.1 }),
    plastic: new THREE.MeshStandardMaterial({ color: 0xd8dbe0, roughness: 0.45, metalness: 0.05 }),
    shell: new THREE.MeshStandardMaterial({ color: 0x1d2a38, roughness: 0.2, metalness: 0.75 }),
    plate: new THREE.MeshStandardMaterial({ color: 0x5a1218, roughness: 0.3, metalness: 0.6 }),
    eRed: new THREE.MeshBasicMaterial({ color: glow(0xff2a2a, 1.6) }),
    eCyan: new THREE.MeshBasicMaterial({ color: glow(0x38e8ff, 1.4) }),
    eCopper: new THREE.MeshBasicMaterial({ color: glow(0xff9a4d, 1.4) }),
    eAmber: new THREE.MeshBasicMaterial({ color: glow(0xffb040, 1.4) }),
    eGreen: new THREE.MeshBasicMaterial({ color: glow(0x5cff7a, 1.3) }),
    flash: new THREE.MeshBasicMaterial({ color: glow(0xfff0c0, 1.6), transparent: true, opacity: 0.95 }),
    // Level 2
    dialog: new THREE.MeshStandardMaterial({ color: 0xc3c7cc, roughness: 0.55, metalness: 0.05 }),
    eTitle: new THREE.MeshBasicMaterial({ color: glow(0x2f8fb0, 1.2) }),
    ePaper: new THREE.MeshBasicMaterial({ color: glow(0xf2efe6, 1.0) }),
    eScreen: new THREE.MeshBasicMaterial({ color: glow(0x2a9a48, 1.0) }),
    grounds: new THREE.MeshStandardMaterial({ color: 0x2e1a0d, roughness: 0.95, metalness: 0 }),
    foil: new THREE.MeshStandardMaterial({ color: 0xb9c0c8, roughness: 0.3, metalness: 0.9 }),
    // Level 3
    ooze: new THREE.MeshStandardMaterial({ color: 0x3fbf5a, roughness: 0.14, metalness: 0.05, emissive: 0x0b3a14 }),
    oozeDark: new THREE.MeshStandardMaterial({ color: 0x1d6a2e, roughness: 0.25, metalness: 0.05 }),
    pcb: new THREE.MeshStandardMaterial({ color: 0x2f6aa8, roughness: 0.45, metalness: 0.1 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xe0b040, roughness: 0.25, metalness: 1 }),
    drum: new THREE.MeshStandardMaterial({ color: 0xd8a020, roughness: 0.45, metalness: 0.3 }),
    eYellow: new THREE.MeshBasicMaterial({ color: glow(0xffe04a, 1.4) }),
    // Level 5: the Code Breaker, the hooks and what hangs on them
    apron: new THREE.MeshStandardMaterial({ color: 0xa39c8c, roughness: 0.55, metalness: 0.05 }),
    suit: new THREE.MeshStandardMaterial({ color: 0x141b26, roughness: 1, metalness: 0, envMapIntensity: 0 }),   // flat and cool, so the palette doesn't turn its shadows brown
    blood: new THREE.MeshStandardMaterial({ color: 0x6a0c10, roughness: 0.25, metalness: 0.1 }),
    flesh: new THREE.MeshStandardMaterial({ color: 0x8c9088, roughness: 0.7, metalness: 0.02 }),
    crt: new THREE.MeshStandardMaterial({ color: 0xb3a98f, roughness: 0.5, metalness: 0.05 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0b100e, roughness: 0.06, metalness: 0.4 }),
    meat: new THREE.MeshStandardMaterial({ color: 0xa3262a, roughness: 0.45, metalness: 0.05 }),
    fat: new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 0.6, metalness: 0 }),
    cableRed: new THREE.MeshStandardMaterial({ color: 0x8a1416, roughness: 0.35, metalness: 0.05 }),
    cableBlue: new THREE.MeshStandardMaterial({ color: 0x2a5ea0, roughness: 0.4, metalness: 0.05 }),
    eWhite: new THREE.MeshBasicMaterial({ color: glow(0xffffff, 1.2) })
  };
}
