// Light and sky colours over the day, in linear colour.
import { lerp, norm, smooth } from './math.js';

const NIGHT = { sun: [0.24, 0.36, 0.56], sky: [0.11, 0.17, 0.3], ground: [0.06, 0.09, 0.13], fog: [0.06, 0.13, 0.21], top: [0.008, 0.022, 0.07], night: 1 };
const KEYS = [
  [0, NIGHT], [4.6, NIGHT],
  [6.2, { sun: [1.5, 0.78, 0.46], sky: [0.34, 0.33, 0.46], ground: [0.22, 0.18, 0.18], fog: [0.88, 0.58, 0.46], top: [0.17, 0.28, 0.52], night: 0.12 }],
  [8.5, { sun: [1.62, 1.3, 0.94], sky: [0.33, 0.42, 0.57], ground: [0.22, 0.22, 0.18], fog: [0.62, 0.77, 0.86], top: [0.09, 0.3, 0.68], night: 0 }],
  [13, { sun: [1.62, 1.48, 1.26], sky: [0.35, 0.46, 0.62], ground: [0.23, 0.24, 0.2], fog: [0.56, 0.77, 0.91], top: [0.06, 0.26, 0.68], night: 0 }],
  [16.5, { sun: [1.68, 1.26, 0.82], sky: [0.35, 0.41, 0.54], ground: [0.24, 0.22, 0.18], fog: [0.78, 0.74, 0.7], top: [0.1, 0.28, 0.6], night: 0 }],
  [18.4, { sun: [1.6, 0.66, 0.32], sky: [0.34, 0.29, 0.43], ground: [0.22, 0.16, 0.17], fog: [0.96, 0.5, 0.35], top: [0.17, 0.2, 0.46], night: 0.08 }],
  [20.2, NIGHT], [24, NIGHT],
];
const DAWN = 5.4, DUSK = 19.2;

export function daylight(hour) {
  hour = ((hour % 24) + 24) % 24;
  const k = Math.max(1, KEYS.findIndex(([h]) => h > hour)), [h0, a] = KEYS[k - 1], [h1, b] = KEYS[k], t = smooth(0, 1, (hour - h0) / (h1 - h0)), out = {};
  for (const n of ['sun', 'sky', 'ground', 'fog', 'top']) out[n] = a[n].map((v, i) => lerp(v, b[n][i], t));
  out.night = lerp(a.night, b.night, t);
  // By night the moon takes over as the light; both fade out while they change places
  const day = hour > DAWN && hour < DUSK, u = day ? (hour - DAWN) / (DUSK - DAWN) : ((hour - DUSK + 24) % 24) / (24 - DUSK + DAWN), arc = u * Math.PI;
  out.dir = norm([Math.cos(arc) * 0.85, Math.sin(arc) * 0.95 + 0.13, 0.45]);
  const power = smooth(0, 0.16, Math.sin(arc));
  out.sun = out.sun.map(v => v * power);
  return out;
}
export const clock = hour => `${String(Math.floor(hour) % 24).padStart(2, '0')}:${String(Math.floor(hour % 1 * 60)).padStart(2, '0')}`;
