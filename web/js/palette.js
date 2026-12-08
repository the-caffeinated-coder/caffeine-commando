// One fixed palette for every texture and sprite, so the whole game reads as one retro look.
export const P = {
  k0: '#07080a', k1: '#0f1114', k2: '#181b20', k3: '#22262d', k4: '#2d323a', k5: '#3a4049', k6: '#4a515c',
  k7: '#5c6470', k8: '#717a86', k9: '#8c95a0', k10: '#aab2bb', k11: '#c9cfd6', k12: '#eceff2',
  s1: '#1a2533', s2: '#26374b', s3: '#365066', s4: '#4d6c86',
  b0: '#1c120b', b1: '#2b1b10', b2: '#3f2816', b3: '#56371d', b4: '#704a27', b5: '#8f5f31', b6: '#b27a40', b7: '#d39b58', b8: '#ecc285',
  y1: '#6e4c00', y2: '#a87200', y3: '#dca100', y4: '#ffd23a',
  r1: '#3a0b0b', r2: '#6a1212', r3: '#a11a1a', r4: '#dc2b2b', r5: '#ff6b5c',
  g1: '#0a2611', g2: '#124a20', g3: '#1d8434', g4: '#4ccc68', g5: '#a6ffb5',
  c1: '#0d3e48', c2: '#167f90', c3: '#3fd0e4',
  t1: '#2c3a3a', t2: '#3e5251', t3: '#56706d',
  w0: '#fff2d9', w1: '#ffffff'
};
export const LIST = Object.values(P).map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);

const cache = new Map();
// nearest palette colour (weighted RGB distance), cached on 5-bit keys
export function nearest(r, g, b) {
  const key = (r >> 3) << 10 | (g >> 3) << 5 | (b >> 3);
  let c = cache.get(key);
  if (c) return c;
  let best = 1e9;
  for (const p of LIST) {
    const dr = r - p[0], dg = g - p[1], db = b - p[2], d = dr * dr * 0.3 + dg * dg * 0.59 + db * db * 0.11;
    if (d < best) { best = d; c = p; }
  }
  cache.set(key, c);
  return c;
}
