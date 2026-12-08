// Merge many static pieces into one mesh per material (keeps draw calls low on phones).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

export function xf(x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  return new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(sx, sy, sz));
}

export class Baker {
  constructor() { this.buckets = new Map(); }
  add(geo, mat, matrix, parent = null) {
    const g = geo.index ? geo.clone() : geo.clone();
    g.clearGroups();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(parent ? _m.multiplyMatrices(parent, matrix) : matrix);
    const list = this.buckets.get(mat) || []; list.push(g.index ? g : g); this.buckets.set(mat, list);
    return this;
  }
  // returns {material: BufferGeometry}
  geometries() {
    const out = new Map();
    for (const [mat, list] of this.buckets) {
      const indexed = list.filter(g => g.index), flat = list.filter(g => !g.index);
      const parts = [];
      if (indexed.length) parts.push(mergeGeometries(indexed, false));
      if (flat.length) parts.push(mergeGeometries(flat, false));
      out.set(mat, parts.length === 1 ? parts[0] : mergeGeometries(parts.map(p => p.index ? p.toNonIndexed() : p), false));
    }
    return out;
  }
  build(parent) {
    const meshes = [];
    for (const [mat, geo] of this.geometries()) { const m = new THREE.Mesh(geo, mat); parent.add(m); meshes.push(m); }
    return meshes;
  }
}
