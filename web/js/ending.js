// The end of Episode 1: a sunrise painted in code (palette only, no image files) and Charles's end text.
import { P } from './palette.js';

// The end text, typed out after the sunrise, then a stinger in red once it's done. Decaf and Regular share the text
// but not the stinger: each says there's more to find on a harder setting (Charles, 12-16). Espresso has the real ending,
// with its own text. Charles's lines (12-12) are kept word for word, in sentence case, with more around them.
const SHIFT = [
  'Four floors of bugs. One floor of meat hooks. One very tall man with a cleaver and a monitor for a face.',
  '',
  'You beat them all with kitchen appliances.',
  '',
  'The Glitches are squashed. Every Pop-up has been closed, unread. The Web Crawlers will never leap again. And under the building, a cracked screen shows one red dot, then nothing at all.',
  '',
  'Nobody will ever know. The changelog will say "Minor fixes."',
  '',
  'Upstairs, the day shift is badging in. Someone wants to know why the coffee machine is empty, why the French Press smells like smoke, and who left a grinder in the UPS room. You say nothing.',
  '',
  'You have earned a rest. HR says half a rest.',
  '',
  'Your next shift starts in nine hours.'
].join('\n');
export const END = {
  decaf: { text: SHIFT, stinger: 'You wake up, as if from a bad dream. Was this all real? Maybe you should increase the difficulty for the real ending.' },
  regular: { text: SHIFT, stinger: 'You wake up, as if from a bad dream. This one felt a little more real. You are getting closer to the real ending.' },
  espresso: { text: [
    'Four floors of bugs, double strength. One floor of meat hooks. One very tall man with a cleaver, a monitor for a face and a very bad attitude about both.',
    '',
    'You took it espresso: no milk, no sugar, no mercy. You beat them all with kitchen appliances.',
    '',
    'Every Glitch, every Pop-up, every pair of twins, twice over. The Code Breaker went down swinging, and you were still standing when the lights came up.',
    '',
    'For once, somebody noticed. The changelog will say "Major fixes." Just this once.',
    '',
    'HR has reviewed your timesheet. HR is impressed. HR says a whole rest.',
    '',
    'Your next shift starts in nine hours. You will be early.'
  ].join('\n'), stinger: 'Down in cold storage, on a shelf of forgotten backups, a small red light blinks on.' }
};
export const endFor = diff => diff >= 2 ? END.espresso : diff === 1 ? END.regular : END.decaf;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// the data centre at dawn: sky bands dithered into each other, the sun on the horizon, the building, the cooling
// towers from the plant and the uplink mast as silhouettes, and the commando in the car park with a mug
export function paintSunrise(c) {
  const W = c.width = 320, H = c.height = 150, g = c.getContext('2d'), HZ = 104;
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  const rect = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const sky = [P.s1, P.s1, P.s2, P.s3, P.s4, P.b4, P.b5, P.b6, P.b7, P.b8, P.y4, P.w0];
  for (let y = 0; y < HZ; y++) for (let x = 0; x < W; x++) {
    const t = y / HZ * (sky.length - 1), i = Math.floor(t), f = t - i;
    px(x, y, f * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? sky[Math.min(sky.length - 1, i + 1)] : sky[i]);
  }
  for (const [x, y, w, col] of [[18, 22, 90, P.s3], [40, 26, 60, P.s2], [150, 38, 120, P.s4], [190, 42, 70, P.b5], [60, 58, 110, P.b6], [230, 64, 80, P.b7]]) { rect(x, y, w, 1, col); rect(x + 8, y + 1, w - 20, 1, col); }
  const sx = 214, sr = 24;                                  // the sun, half up, with streaks across it
  for (let y = -sr; y <= 0; y++) for (let x = -sr; x <= sr; x++) { const d = Math.hypot(x, y); if (d <= sr) px(sx + x, HZ + y, d > sr - 3 ? P.y4 : d > sr - 8 ? P.w0 : P.w1); }
  for (const y of [HZ - 6, HZ - 11, HZ - 15]) rect(sx - sr, y, sr * 2 + 1, 1, P.b8);
  for (const [x, len] of [[sx - 48, 30], [sx + 30, 40]]) rect(x, HZ - 3, len, 1, P.y4);
  // silhouettes
  const ink = P.k0;
  rect(0, HZ, W, H - HZ, P.k1);
  rect(26, HZ - 30, 150, 30, ink); rect(40, HZ - 36, 40, 6, ink); rect(96, HZ - 34, 24, 4, ink); rect(150, HZ - 40, 16, 10, ink);   // the building, roof plant, the lift tower
  for (let i = 0; i < 18; i++) if ((i * 7) % 5 < 2) px(34 + i * 8, HZ - 20 + (i % 3) * 6, P.y4);                                   // lights left on
  rect(124, HZ - 66, 2, 36, ink); for (let i = 0; i < 6; i++) { px(122 + (i & 1) * 5, HZ - 62 + i * 5, ink); px(123 + (i & 1) * 3, HZ - 61 + i * 5, ink); } px(124, HZ - 67, P.r4); px(125, HZ - 67, P.r5);  // the uplink mast
  for (const tx of [184, 236]) for (let y = 0; y < 34; y++) { const k = y / 33, w = 9 + Math.round(4 * (k - 0.55) ** 2 * 6); rect(tx - w, HZ - 34 + y, w * 2, 1, ink); }                     // cooling towers
  for (let i = 0; i < 9; i++) px(236 + ((i * 5) % 7) - 3, HZ - 36 - i * 2, i % 2 ? P.b8 : P.w0);                                     // steam off a tower
  rect(0, HZ + 1, W, 1, P.k2); for (let x = 16; x < W; x += 22) rect(x, HZ + 14, 10, 1, P.k3); for (let x = 6; x < W; x += 30) rect(x, HZ + 30, 14, 1, P.k3);   // the car park
  for (let x = 0; x < W; x++) if (BAYER[(x & 3) * 4 + 1] > 9) px(x, HZ + 2, P.b3);
  const fx = 272, fy = HZ + 22;                              // the commando: legs, body, head, a raised mug, steam
  rect(fx, fy - 10, 2, 10, ink); rect(fx + 3, fy - 10, 2, 10, ink); rect(fx - 1, fy - 19, 7, 10, ink); rect(fx, fy - 24, 5, 5, ink);
  rect(fx + 6, fy - 20, 2, 2, ink); rect(fx + 7, fy - 24, 2, 5, ink); rect(fx + 6, fy - 27, 4, 4, P.k2); px(fx + 7, fy - 25, P.r3);
  px(fx + 7, fy - 29, P.w0); px(fx + 8, fy - 31, P.k10); px(fx + 7, fy - 33, P.w0);
  rect(fx - 8, fy, 24, 1, P.k0); rect(fx + 16, fy, 30, 1, P.k2);                                                                     // a long shadow
}
