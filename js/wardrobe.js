// Hair and clothes every character can wear: each function adds one piece to a Sculpt.
// `rig` holds the springy bones a character has; colours are [r, g, b].
import { add, clamp, lerp, norm, scale, smooth, sub } from './math.js';
import { MAT, cone, ellipsoid, reach, smin } from './sculpt.js';
import { B, BONES, HEAD, W, arm, armDir, leg, shoulder, skull, stature, torso } from './body.js';

const { sin, cos, PI } = Math;

// ---------- Springy bones ----------

export class Rig {
  constructor() { this.chains = []; this.by = {}; this.count = BONES.length; }
  // Every chain segment is one bone; the last point is only a tip
  chain(name, parent, points, o) {
    const c = { name, parent, points, ...o, first: this.count };
    this.count += points.length - 1; this.chains.push(c); this.by[name] = c;
    return c;
  }
  // Weights along one chain, by height
  along(name, y, share = 1) {
    const c = this.by[name], p = c.points, n = p.length - 1, mid = i => (p[i][1] + p[i + 1][1]) / 2;
    for (let i = 0; i < n - 1; i++) if (y > mid(i + 1)) { const t = clamp((mid(i) - y) / (mid(i) - mid(i + 1))); return [c.first + i, share * (1 - t), c.first + i + 1, share * t]; }
    return [c.first + n - 1, share];
  }

  backHair() {
    for (let k = 0; k < 3; k++) {
      const x = (k - 1) * 0.062;
      this.chain(`back${k}`, 'head', [[x, 1.53, -0.105], [x * 1.15, 1.41, -0.125], [x * 1.25, 1.28, -0.14], [x * 1.3, 1.15, -0.15], [x * 1.3, 1.01, -0.155]], { stiff: 0.9, drag: 0.16, gravity: 0.9, hair: true, limit: 0.3 });
    }
  }
  frontHair() { for (const s of [1, -1]) this.chain(`front${s}`, 'head', [[s * 0.084, 1.58, 0.045], [s * 0.093, 1.48, 0.062], [s * 0.098, 1.38, 0.09], [s * 0.095, 1.26, 0.118]], { stiff: 1.6, drag: 0.2, gravity: 0.7, hair: true }); }
  skirt(n = 10, points = [[0.12, 0.98, 0.095], [0.185, 0.85, 0.16], [0.235, 0.69, 0.215]], o = { stiff: 3.2, drag: 0.3, gravity: 0.7 }) {
    this.ring = n; this.falls = points.map(p => p[1]);
    for (let k = 0; k < n; k++) { const a = k / n * PI * 2, x = sin(a), z = cos(a); this.chain(`skirt${k}`, 'hips', points.map(p => [x * p[0], p[1], z * p[2]]), o); }
  }

  // A cloak on the shoulders; points are [across, height, back]
  cape(points = [[0.135, 1.36, 0.1], [0.19, 1.16, 0.16], [0.215, 0.95, 0.2], [0.225, 0.72, 0.225]], o = { stiff: 1.0, drag: 0.2, gravity: 0.9, hair: true }, n = 4) {
    this.folds = n;
    for (let k = 0; k < n; k++) { const a = lerp(-1.15, 1.15, k / (n - 1)), x = sin(a), z = -cos(a); this.chain(`cape${k}`, 'chest', points.map(p => [x * p[0], p[1], z * p[2] - 0.025]), o); }
  }
  capeWeights() {
    const n = this.folds, top = this.by.cape0.points[0][1];
    return p => {
      const h = smooth(top - 0.06, top + 0.02, p[1]), a = Math.atan2(p[0], -(p[2] + 0.03)), x = clamp((a + 1.15) / 2.3 * (n - 1), 0, n - 1.001), i = Math.floor(x), t = x - i;
      if (h > 0.99) return [B.chest, 1];
      const [near, far, share] = t > 0.5 ? [i + 1, i, t] : [i, i + 1, 1 - t], A = this.along(`cape${near}`, p[1], (1 - h) * share);
      return h > 0 ? [B.chest, h, A[0], 1 - h] : [...A, ...this.along(`cape${far}`, p[1], (1 - h) * (1 - share))];
    };
  }

  backWeights() {
    return p => {
      const h = smooth(1.46, 1.56, p[1]), k = clamp(p[0] / 0.075 + 1, 0, 1.999), a = Math.floor(k), t = k - a;
      if (h > 0.999) return [B.head, 1];
      const near = this.along(`back${t > 0.5 ? a + 1 : a}`, p[1], (1 - h) * Math.max(t, 1 - t)), far = this.along(`back${t > 0.5 ? a : a + 1}`, p[1], (1 - h) * Math.min(t, 1 - t));
      return h > 0 ? [B.head, h, near[0], 1 - h] : [...near, ...far];
    };
  }
  frontWeights(s) { return p => { const h = smooth(1.52, 1.6, p[1]); return [B.head, h, ...this.along(`front${s}`, p[1], 1 - h)]; }; }
  // u runs around the waist
  skirtWeights(u, y) {
    const n = this.ring, x = ((u % 1) + 1) % 1 * n, a = Math.floor(x) % n, b = (a + 1) % n, t = x - Math.floor(x), hip = smooth(0.93, 1.0, y), at = k => this.by[`skirt${k}`].first;
    if (hip > 0) return [B.hips, hip, at(a), (1 - hip) * (1 - t), at(b), (1 - hip) * t];
    let i = 0, low = 1 - smooth(0.76, 0.88, y);
    if (this.falls.length > 3) { // long skirts have more joints
      const f = this.falls, m = k => (f[k] + f[k + 1]) / 2; low = 0; i = f.length - 2;
      for (let k = 0; k < f.length - 2; k++) if (y > m(k + 1)) { i = k; low = clamp((m(k) - y) / (m(k) - m(k + 1))); break; }
    }
    const j = Math.min(i + 1, this.falls.length - 2);
    return [at(a) + i, (1 - t) * (1 - low), at(b) + i, t * (1 - low), at(a) + j, (1 - t) * low, at(b) + j, t * low];
  }
  // Hangs from the hips on a named chain
  hung(name) { return p => { const h = smooth(0.95, 1.0, p[1]); return [B.hips, h, ...this.along(name, p[1], 1 - h)]; }; }
}

// ---------- Hair ----------

const dir = (az, el) => { const a = az * PI / 180, e = el * PI / 180; return [sin(a) * cos(e), sin(e), cos(a) * cos(e)]; };
export const CROWN = add(HEAD, [0, 0.012, -0.012]);
// A point on the scalp: degrees around the head from the front, degrees up, metres out
export const scalp = (az, el, off = 0.012) => { const d = dir(az, el); return add(CROWN, d, reach(skull, CROWN, d, 0, 0.16) + off); };
export const rigid = W.bone('head');
const away = () => CROWN;
const side = p => [0, Math.min(p[1], CROWN[1]), 0];

export function cap(m, { hair, deep }) {
  const hairline = az => { const a = Math.abs(az); return a < 62 ? lerp(38, 26, (a / 62) ** 2) : a < 100 ? lerp(26, -22, smooth(62, 100, a)) : lerp(-22, -42, smooth(100, 150, a)); };
  m.sheet({
    nu: 56, nv: 18, closed: true, mat: MAT.HAIR, w: rigid, ref: CROWN, round: 0.4,
    f: (u, v) => { const az = u * 360 - 180; return scalp(az, lerp(89.5, hairline(az), v), 0.0125 * (1 - v ** 6 * 0.9)); },
    color: (u, v) => (v < 0.5 ? hair : deep),
  });
}
// Rounded volume under long hair
export function volume(m, rig, { hair, deep }, low = 1.05) {
  m.sheet({
    nu: 34, nv: 30, mat: MAT.HAIR, ref: [0, 1.35, 0.1], thick: 0.012, color: (u, v) => deep.map((c, k) => lerp(c, hair[k], v)),
    f: (u, v) => {
      const a = lerp(-1, 1, u), y = lerp(1.68, low, v), fall = smooth(1.66, 1.46, y), wide = lerp(0.074, 0.094, smooth(1.66, 1.5, y)) * (1 - smooth(1.3, 1.0, y) * 0.5);
      return [sin(a * 1.45) * wide, y + Math.abs(a) * 0.05 * v, lerp(-0.05, -0.022, fall) - cos(a * 1.4) * lerp(0.045, 0.078, smooth(1.69, 1.56, y)) - 0.02 * smooth(1.4, 1.1, y)];
    },
    w: rig.backWeights(),
  });
}
// Long hair down the back. layers: [locks, degrees covered, height of the tips, distance from the scalp, width]
export function longHair(m, rig, { hair, light, tip }, layers, { curl = 1, wide = 1 } = {}) {
  let i = 0;
  for (const [count, spread, drop, o, width] of layers) for (let k = 0; k < count; k++, i++) {
    const q = k / (count - 1) * 2 - 1, az = 180 + q * spread / 2, r = sin(i * 12.9) * 0.5 + 0.5, x = sin(q * 1.32) * wide, z = -cos(q * 1.32), wave = sin(i * 2.4) * 0.012 * curl;
    const len = drop + 0.13 * r + Math.abs(q) * 0.06, nape = scalp(az, -8, o + 0.004); // falls straight from here, then gathers behind the shoulders
    m.lock([
      scalp(az, 62, 0.012), scalp(az, 28, o), nape, [nape[0] * 1.02, 1.505, nape[2] * 0.84 - 0.02],
      [x * 0.121 + wave, 1.38, z * 0.092 - 0.042 - o * 0.7], [x * 0.123 - wave * 1.6, 1.25, z * 0.073 - 0.066 - o * 0.7], [x * 0.112 + wave * 2.4, lerp(1.25, len, 0.55), z * 0.06 - 0.088 - o * 0.6], [x * 0.1 - wave * 2.6 + (k % 2 ? 0.012 : -0.012), len, z * 0.045 - 0.1 - o * 0.4 - r * 0.02],
    ], { width: width * (1.12 + r * 0.42), thick: 0.42, root: r > 0.6 ? light : hair, tip, away: p => [0, Math.min(p[1], CROWN[1]), Math.min(0, p[2] + 0.1)], n: 30, w: rig.backWeights(), sharp: 2.7 });
  }
}
// Short hair that ends around the jaw or neck. flick turns the tips out (+) or in (-)
export function shortHair(m, { hair, light, tip }, { spread = 250, low = 1.5, flick = 0.01, count = 15, width = 0.026, ragged = 0.03 }) {
  for (const [layer, o] of [[0, 0.009], [1, 0.017]]) for (let k = 0; k < count - layer; k++) {
    const q = (k + layer * 0.5) / (count - 1) * 2 - 1, az = 180 + q * spread / 2, r = sin((k + layer * 31) * 12.9) * 0.5 + 0.5, a = az * PI / 180, end = low - r * ragged + layer * 0.02, R = 0.098 + o;
    const at = (y, f) => [sin(a) * (R + f), y, cos(a) * (R + f) * 1.02 - 0.016];
    m.lock([scalp(az, 64, 0.011), scalp(az, 34, o), scalp(az, 4, o + 0.004), at(lerp(1.58, end, 0.45), 0.004), at(end + 0.012, 0), at(end - 0.012, flick)],
      { width: width * (0.9 + r * 0.25), thick: 0.42, root: r > 0.6 ? light : hair, tip, away: side, n: 18, w: rigid, sharp: 3 });
  }
}
// rows: [azimuth, elevation, azimuth and elevation of the tip, width, lift]
export function fringe(m, { hair, light }, part, rows) {
  for (const [az, el, tipAz, tipEl, width, lift] of rows) {
    m.lock([scalp(lerp(part, az, 0.25), 80, 0.01), scalp(lerp(part, az, 0.8), 58, lift), scalp(az, el - 4, lift + 0.002), scalp(lerp(az, tipAz, 0.6), lerp(el, tipEl - 5, 0.6), lift * 0.85), scalp(tipAz, tipEl - 5, 0.012)],
      { width: width * 1.08, thick: 0.4, root: hair, tip: light, away, n: 20, w: rigid, sharp: 2.3 });
  }
}
// Locks framing the face, falling over the collarbones
export function faceLocks(m, rig, { hair, light, tip }) {
  for (const s of [1, -1]) {
    const w = rig.frontWeights(s);
    m.lock([scalp(s * 46, 62, 0.011), scalp(s * 70, 36, 0.013), scalp(s * 78, 4, 0.011), [s * 0.09, 1.52, 0.052], [s * 0.1, 1.43, 0.074], [s * 0.091, 1.35, 0.108], [s * 0.104, 1.255, 0.116]], { width: 0.0245, thick: 0.42, root: hair, tip, away: side, n: 30, w, sharp: 2.6 });
    m.lock([scalp(s * 50, 58, 0.014), scalp(s * 73, 32, 0.017), scalp(s * 80, 0, 0.015), [s * 0.094, 1.515, 0.05], [s * 0.1, 1.44, 0.07], [s * 0.086, 1.385, 0.1]], { width: 0.0125, thick: 0.5, root: light, tip, away: side, n: 24, w, sharp: 2.4 });
    m.lock([scalp(s * 62, 58, 0.011), scalp(s * 88, 30, 0.013), scalp(s * 93, 0, 0.012), [s * 0.1, 1.51, 0.022], [s * 0.112, 1.43, 0.04], [s * 0.106, 1.36, 0.076], [s * 0.122, 1.3, 0.084]], { width: 0.024, thick: 0.42, root: light, tip, away: side, n: 28, w, sharp: 2.6 });
    m.lock([scalp(s * 58, 40, 0.014), scalp(s * 67, 16, 0.016), scalp(s * 65, -14, 0.011), [s * 0.079, 1.525, 0.066], [s * 0.074, 1.475, 0.078]], { width: 0.013, thick: 0.5, root: hair, tip, away: side, n: 18, w: p => { const h = smooth(1.49, 1.57, p[1]); return [B.head, h, rig.by[`front${s}`].first, 1 - h]; } });
  }
}
// Hair in front of the ears that ends at the jaw
export function sideLocks(m, { hair, light, tip }, low = 1.49, width = 0.017) {
  for (const s of [1, -1]) {
    m.lock([scalp(s * 48, 60, 0.012), scalp(s * 70, 34, 0.015), scalp(s * 76, 2, 0.013), [s * 0.091, lerp(1.56, low, 0.6), 0.05], [s * 0.08, low, 0.062]], { width, thick: 0.46, root: hair, tip, away: side, n: 18, w: rigid, sharp: 2.8 });
    m.lock([scalp(s * 66, 54, 0.013), scalp(s * 88, 28, 0.017), scalp(s * 92, -4, 0.015), [s * 0.098, lerp(1.56, low, 0.7), 0.018], [s * 0.09, low - 0.02, 0.03]], { width, thick: 0.46, root: light, tip, away: side, n: 18, w: rigid, sharp: 2.8 });
  }
}
// Hair gathered at `knot` that follows the named chain down to the height `end`
export function tail(m, rig, name, { hair, light, tip }, knot, { count = 20, fat = 0.06, end = 1.1, ragged = 0.15, wave = 0.012, width = 0.022, lift = 0.02 } = {}) {
  const pts = rig.by[name].points, top = pts[0][1], out = norm(sub(knot, CROWN));
  const line = y => { for (let i = 0; i < pts.length - 1; i++) if (y > pts[i + 1][1]) return [0, 1, 2].map(k => lerp(pts[i][k], pts[i + 1][k], clamp((pts[i][1] - y) / (pts[i][1] - pts[i + 1][1])))); return pts.at(-1); };
  const w = p => { const h = smooth(top - 0.07, top - 0.005, p[1]); return h > 0.99 ? [B.head, 1] : [B.head, h, ...rig.along(name, p[1], 1 - h)]; };
  for (let k = 0; k < count; k++) {
    const a = k * 2.4, r = Math.sqrt((k + 0.5) / count), x = sin(a) * r, z = cos(a) * r, low = end + ragged * ((k * 0.618) % 1), s = sin(k * 1.7) * wave;
    const at = (v, full, q) => { const y = lerp(top - 0.02, low, v), c = line(y); return [c[0] + x * fat * full + s * q, y, c[2] + z * fat * 0.85 * full]; };
    m.lock([add(knot, [x * 0.01, z * 0.01, 0]), add(add(knot, out, lift), [x * fat * 0.4, z * 0.02 + 0.006, z * fat * 0.4]), at(0.12, 0.85, 0), at(0.36, 1, 1), at(0.6, 0.95, -1), at(0.82, 0.7, 1.5), at(1, 0.35, -0.5)],
      { width: width * (0.9 + 0.2 * ((k * 0.37) % 1)), thick: 0.5, root: k % 4 ? hair : light, tip, away: p => { const c = line(p[1]); return [c[0], Math.min(p[1], top), c[2] + 1e-4]; }, n: 22, w, sharp: 3 });
  }
}
// Three strands wound around any path; at(v, up, out) gives a point beside it
export function braid(m, { hair, light }, at, { turns = 7.5, wide = 4.6, fat = 4.4, deep = 0.0035, round = 0.0075, w = rigid, nv = 90, taper = () => 1 }) {
  for (const strand of [0, 1, 2]) m.sheet({
    nu: 8, nv, closed: true, mat: MAT.HAIR, w, color: strand === 1 ? hair : light,
    f: (u, v) => { const ph = v * PI * 2 * turns + strand * PI * 2 / 3, a = u * PI * 2, k = taper(v); return at(v, (sin(ph) * wide + sin(a) * fat) * k, (sin(ph * 2) * deep + cos(a) * round) * k); },
  });
}
// Ribbon bow on a knot; tails are optional
export function bow(m, rig, knot, { main, trim }, { size = 1, tails = 0.29, chain = 'back1' } = {}) {
  for (const s of [1, -1]) {
    m.sheet({
      nu: 14, nv: 5, closed: true, thick: 0.003, w: rigid, color: (u, v) => (v <= 0.12 || v >= 0.88 ? trim : main), vs: [0, 0.12, 0.121, 0.5, 0.879, 0.88, 1],
      f: (u, v) => { const a = u * PI * 2, r = (1 - cos(a)) / 2; return add(knot, scale([s * r * 0.075, sin(a) * 0.022 * (0.4 + r) + r * 0.016 + (v - 0.5) * 0.004, -(v - 0.5) * 0.04 * (0.35 + r) - 0.004 - r * 0.012], size)); },
    });
    if (tails) m.sheet({
      nu: 4, nv: 12, thick: 0.003, ref: [0, 1.4, 0], vs: [0, 0.2, 0.4, 0.6, 0.8, 0.92, 0.921, 1], color: (u, v) => (v > 0.92 ? trim : main), w: p => { const h = smooth(1.5, 1.6, p[1]); return [B.head, h, ...rig.along(chain, p[1], 1 - h)]; },
      f: (u, v) => { const wide = lerp(0.008, 0.021, v), cut = v === 1 ? Math.abs(u - 0.5) * 0.03 : 0; return [s * (0.006 + v * 0.045) + (u - 0.5) * wide * 2, knot[1] - v * tails - cut, knot[2] - 0.006 - 0.036 * smooth(0, 0.6, v) + sin(v * 5) * 0.007]; },
    });
  }
}
export function gem(m, p, r, color, w, mat = MAT.GEM, cell = Math.min(...r) * 0.42) { const pad = r.map(v => v + cell * 1.6); m.solid(q => ellipsoid(q, p, r), sub(p, pad), add(p, pad), cell, { color, mat, w }); }

// ---------- Clothes for the trunk ----------

export const turn = u => Math.abs(((u + 0.5) % 1) - 0.5) * 360; // 0 at the front, 180 at the back
const LOW = [0, 0.98, -0.006], HIGH = [0, 1.45, -0.012];
export const level = y => (y - LOW[1]) / (HIGH[1] - LOW[1]);
export const blouse = (m, color, from = 1.26) => m.wrap(torso, [0, from, -0.009], HIGH, { off: 0.0035, nu: 56, nv: from < 1.1 ? 38 : 20, color, w: W.torso });
// Fitted bodice with trimmed edge; `panel` is a strip down the front, as a share of the way around
export function bodice(m, { main, trim, inner }, edge, { panel = 0.045, seam = 0.012, off = 0.0105 } = {}) {
  const a = panel, b = panel + seam, us = Array.from({ length: 49 }, (_, i) => i / 48).concat(panel ? [a, a + 0.0001, b, b + 0.0001, 1 - b - 0.0001, 1 - b, 1 - a - 0.0001, 1 - a] : []).sort((x, y) => x - y);
  m.wrap(torso, LOW, HIGH, {
    off: (u, v) => off - 0.003 * smooth(0.96, 1, v), to: u => level(edge(turn(u))), us, vs: [...Array.from({ length: 27 }, (_, i) => i / 28), 0.955, 0.9551, 1], thick: 0.006, w: W.torso,
    color: (u, v) => { const q = Math.min(u, 1 - u); return v > 0.955 ? trim : panel && q <= a + 0.00005 ? inner : panel && q < b + 0.00005 ? trim : main; },
  });
}
export const chest = (x, y, off = 0) => [x, y, reach(torso, [x, y, 0], [0, 0, 1], 0, 0.2) + off];
export function buttons(m, color, n = 4, y0 = 1.1, step = 0.052) {
  for (let k = 0; k < n; k++) { const y = y0 + k * step, z = reach(torso, [0, y, 0], [0, 0, 1], 0.011, 0.2); m.solid(p => ellipsoid(p, [0, y, z], [0.0062, 0.0062, 0.004]), [-0.01, y - 0.01, z - 0.008], [0.01, y + 0.01, z + 0.008], 0.0024, { color, mat: MAT.METAL, w: W.torso }); }
}
// Distance from the axis of the trunk to its surface at height y, in direction d
export const around = (y, d) => reach(torso, [0, y, -0.004], d, 0, 0.3);
// Tufts along a ring; at(u, r) gives [point, direction], r is a random number from 0 to 1
export function fur(m, at, { color, tip, count = 70, long = 0.035, width = 0.0145, w }) {
  for (let k = 0; k < count; k++) { const r = (k * 0.618) % 1, [p, o] = at(k / count, r), l = long * (0.8 + 0.4 * ((k * 0.37) % 1)); m.lock([p, add(p, o, l * 0.55), add(add(p, o, l), [0, -0.009, 0])], { width, thick: 0.75, root: color, tip, away: () => sub(p, o), n: 6, blunt: 0.75, sharp: 2.6, mat: MAT.CLOTH, w }); }
}
// Cloak hanging from both shoulders; needs rig.cape()
export function cape(m, rig, { main, trim, lining }, { low = 0.72, dip = 0.05, wide = [2.1, 1.42], reach: [rx, rz] = [0.235, 0.24] } = {}) {
  m.sheet({
    us: [0, 0.03, 0.0301, 0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.9699, 0.97, 1], vs: [0, 0.06, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 0.96, 0.9601, 1], thick: 0.005, lining, ref: [0, 1.1, 0.1], w: rig.capeWeights(),
    color: (u, v) => (u <= 0.03 || u >= 0.97 || v > 0.96 ? trim : main),
    f: (u, v) => {
      const a = lerp(-1, 1, u) * lerp(wide[0], wide[1], smooth(0, 0.35, v)), y = lerp(1.437, low + dip * Math.abs(u * 2 - 1), v), x = sin(a), z = -cos(a), top = smooth(0.13, 0, v), fold = 1 + 0.06 * smooth(0.2, 1, v) * cos(u * PI * 12);
      return [x * lerp(lerp(0.18, rx, v), 0.078, top) * fold, y, z * lerp(lerp(0.135, rz, v), 0.072, top) * fold - 0.025];
    },
  });
}
// Standing collar, open at the throat by `gap` radians on each side
export function collar(m, { main, trim, inner }, { gap = 0.42, top = 1.458, flare = 0.007 } = {}) {
  m.sheet({
    nu: 30, thick: 0.005, lining: inner, ref: [0, 1.43, -0.012], w: W.torso, vs: [0, 0.25, 0.5, 0.75, 0.84, 0.8401, 1], color: (u, v) => (v > 0.84 ? trim : main),
    f: (u, v) => {
      const a = lerp(gap, PI * 2 - gap, u), d = [sin(a), 0, cos(a)], y = lerp(1.398, top + 0.012 * cos(a + PI), v), c = [0, Math.max(1.425, y), -0.012];
      return add([0, y, -0.012], d, reach(torso, c, d, 0, 0.2) + 0.007 + flare * v + (1 - v) * 0.012);
    },
  });
}
export function belt(m, { main, trim }, { y = 1.032, tall = 0.04, off = 0.017, buckle = true } = {}) {
  m.wrap(torso, [0, y - tall / 2, -0.004], [0, y + tall / 2, -0.004], { off, nu: 36, thick: 0.007, vs: [0, 0.16, 0.161, 0.5, 0.839, 0.84, 1], color: (u, v) => (v <= 0.16 || v >= 0.84 ? trim : main), mat: MAT.LEATHER, w: W.torso });
  const z = reach(torso, [0, y, 0], [0, 0, 1], 0, 0.2) + off + 0.002;
  if (buckle) m.solid(p => { const q = Math.hypot(p[0], (p[1] - y) * 1.15); return Math.max(Math.abs(q - 0.022) - 0.0055, Math.abs(p[2] - z) - 0.005); }, [-0.034, y - 0.034, z - 0.012], [0.034, y + 0.034, z + 0.012], 0.0028, { color: trim, mat: MAT.METAL, w: W.torso });
}
// Cloth over the top of both shoulders, between collar and sleeve
export function yoke(m, color, off = 0.012) {
  for (const s of [1, -1]) m.solid(p => Math.max(torso(p) - off, 0.052 - s * p[0], s * p[0] - 0.15, 1.35 - p[1]), [Math.min(s * 0.045, s * 0.157), 1.34, -0.09], [Math.max(s * 0.045, s * 0.157), 1.46, 0.08], 0.0055, { color, mat: MAT.CLOTH, w: W.torso });
}
const WAIST = 1.03;
// The surface of a skirt: a is the angle around the body, v runs from the waist to the hem
export const skirtAt = ({ hem, flare, off, pleats = 20, fold = 0.085, power = 0.8 }) => (a, v, lift = 0) => {
  const y = lerp(WAIST - 0.005, hem(a), v), d = [sin(a), 0, cos(a)], r0 = reach(torso, [0, WAIST, -0.004], d, 0, 0.3) + off, body = reach(torso, [0, Math.max(0.9, y), -0.004], d, 0, 0.3) + off, r = Math.max(body, r0 + flare * v ** power) * (1 + fold * v * cos(a * pleats)) + lift;
  return [d[0] * r, y, -0.004 + d[2] * r];
};
// hem(a): height of the edge around the body; `open` leaves a slit of that many radians at angle `at`
export function skirt(m, rig, { main, trim, inner }, { open = 0, at = 0, rows = [0, 0.08, 0.18, 0.3, 0.42, 0.54, 0.66, 0.78, 0.88, 0.881, 0.915, 0.9151, 0.95, 0.9501, 1], shade, ...cut }) {
  const at3 = skirtAt(cut);
  const angle = u => (open ? at + open / 2 + u * (PI * 2 - open) : u * PI * 2);
  m.sheet({
    nu: 96, closed: !open, thick: 0.004, lining: inner, vs: rows, ref: open ? [0, 0.9, 0] : undefined,
    color: (u, v) => ((v > 0.88 && v < 0.9151) || v > 0.95 ? trim : shade ? shade(v) : main),
    f: (u, v) => at3(angle(u), v),
    w: (p, u) => rig.skirtWeights(angle(u) / (PI * 2), p[1]),
  });
}

// ---------- Limbs; s is +1 for her left ----------

const limb = s => { const a0 = shoulder(s), d = armDir(s); return { f: arm(s), pt: t => add(a0, d, t), w: W.arm(s), a0 }; };
export function puff(m, s, { main, inner }, { size = 0.017, to = 0.135 } = {}) {
  const { f, pt, w, a0 } = limb(s);
  m.wrap(p => Math.min(f(p), cone(p, add(a0, [-s * 0.045, 0.004, 0]), a0, 0.036, 0.036)), pt(-0.03), pt(to), {
    nu: 40, nv: 20, max: 0.14, w, color: main, thick: 0.004, lining: inner,
    off: (u, v) => 0.004 - 0.02 * smooth(0.16, 0, v) + size * sin(PI * clamp(v * 0.93 + 0.04)) ** 0.7 * (1 + 0.1 * cos(u * PI * 24) * v),
  });
}
export function armband(m, s, { main, trim }, from = 0.125, to = 0.148) { const { f, pt, w } = limb(s); m.wrap(f, pt(from), pt(to), { off: 0.007, thick: 0.004, vs: [0, 0.3, 0.301, 0.7, 0.701, 1], color: (u, v) => (v <= 0.3 || v >= 0.701 ? trim : main), w, max: 0.1 }); }
export function glove(m, s, { main, trim }, from = 0.225) { const { f, pt, w } = limb(s); m.wrap(f, pt(from), pt(0.478), { off: (u, v) => 0.004 + 0.006 * (1 - smooth(0, 0.12, v)), vs: [0, 0.03, 0.0301, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1], thick: 0.003, color: (u, v) => (v <= 0.03 ? trim : main), mat: MAT.LEATHER, w, max: 0.1 }); }
export function bracer(m, s, { main, trim }, from = 0.335, to = 0.445) {
  const { f, pt, w } = limb(s);
  m.wrap(f, pt(from), pt(to), {
    off: (u, v) => 0.008 + 0.005 * (1 - v), from: u => 0.22 * (0.5 + 0.5 * cos(u * PI * 2 + s * PI / 2)), thick: 0.004, vs: [0, 0.1, 0.101, 0.35, 0.6, 0.9, 0.901, 1],
    color: (u, v) => (v <= 0.1 || v >= 0.901 ? trim : main), mat: MAT.LEATHER, w, max: 0.1,
  });
}
// A sleeve of any cut: off(v) is its distance from the arm
export function sleeve(m, s, { main, trim, inner }, { from, to, off, edge = 0.93, wave = 0, waves = 8 }) {
  const { f, pt, w, a0 } = limb(s);
  m.wrap(from < 0 ? p => Math.min(f(p), cone(p, add(a0, [-s * 0.045, 0.004, 0]), a0, 0.036, 0.036)) : f, pt(from < 0 ? from + 0.015 : from), pt(to), {
    nu: 40, max: 0.14, w, thick: 0.004, lining: inner, vs: [0, 0.035, 0.07, 0.11, 0.15, 0.2, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, edge, edge + 0.0001, 1], color: (u, v) => (v > edge ? trim : main), off: (u, v) => (from < 0 ? -0.02 * smooth(0.16, 0, v) : 0) + off(v) * (1 + wave * v * cos(u * PI * 2 * waves)),
  });
}

const HIP = s => [s * 0.085, 0.93, 0], ANKLE = s => [s * 0.073, 0.085, -0.018], down = y => (0.93 - y) / 0.845;
export const tights = (m, s, color, low = 0.085, high = 0.93) => m.wrap(leg(s), HIP(s), ANKLE(s), { from: down(high), to: down(low), off: 0.002, nu: 24, nv: 40, color, w: W.leg(s), max: 0.16 });
export function boot(m, s, { main, trim, cuff, sole }, { top = 0.435, strap = true, dip = 0.022 } = {}) {
  const l = leg(s), w = W.leg(s);
  m.wrap(l, HIP(s), ANKLE(s), {
    from: u => down(top + dip * cos(u * PI * 2)), to: down(0.075), nu: 28, max: 0.16, thick: 0.005, mat: MAT.LEATHER, w, off: (u, v) => 0.007 + 0.009 * (1 - smooth(0, 0.2, v)) + 0.004 * smooth(0.8, 1, v),
    vs: [0, 0.035, 0.0351, 0.15, 0.1501, 0.185, 0.1851, 0.3, 0.42, 0.54, 0.66, 0.78, 0.86, 0.92, 1], color: (u, v) => (v <= 0.035 || (v > 0.15 && v < 0.1851) ? trim : v < 0.151 ? cuff : main),
  });
  shoe(m, s, { main, sole });
  if (strap) m.wrap(l, HIP(s), ANKLE(s), { from: down(0.135), to: down(0.112), off: 0.016, max: 0.16, thick: 0.004, vs: [0, 1], color: trim, mat: MAT.METAL, w });
}
export function shoe(m, s, { main, sole }) {
  // The foot slopes down from the heel to the ball; the heel itself is a small tapered block
  const x = s * 0.073, w = W.bone(s > 0 ? 'footL' : 'footR'), H = stature.heel, wide = 1 + stature.broad * 0.15, rise = z => 0.009 + H * smooth(0.062, -0.012, z);
  const f = p => { const q = [x + (p[0] - x) / wide, p[1], p[2]]; return Math.max(smin(smin(cone(q, [x, 0.036 + H, -0.034], [x + s * 0.004, 0.032, 0.084], 0.0295, 0.0235), cone(q, [x + s * 0.004, 0.03, 0.08], [x, 0.021, 0.128], 0.0235, 0.0105), 0.025), cone(q, [x, 0.11, -0.02], [x, 0.05 + H * 0.6, -0.024], 0.0305, 0.031), 0.03), rise(p[2]) - p[1]); };
  m.solid(f, [x - 0.06, 0, -0.09], [x + 0.06, 0.15, 0.16], 0.0046, { color: main, mat: MAT.LEATHER, w });
  m.solid(p => { const y = rise(p[2]), q = f([p[0], Math.max(y + 0.012, p[1]), p[2]]) - 0.0032, plate = Math.max(q, p[1] - y - 0.003, y - 0.0085 - p[1]), k = clamp(p[1] / (y + 0.004)), heel = Math.max(q, Math.hypot((p[0] - x) / wide, p[2] + 0.038) - lerp(0.0165, 0.029, k), p[1] - y); return Math.max(Math.min(plate, heel), 0.0005 - p[1]); }, [x - 0.06, -0.008, -0.09], [x + 0.06, 0.055, 0.16], 0.0042, { color: sole, mat: MAT.LEATHER, w });
}
// A band around the thigh or shin between two heights
export const legband = (m, s, color, y0, y1, off = 0.008, mat = MAT.LEATHER) => m.wrap(leg(s), HIP(s), ANKLE(s), { from: down(y0), to: down(y1), off, max: 0.16, thick: 0.004, vs: [0, 1], color, mat, w: W.leg(s) });

// ---------- Ornaments ----------

// A scroll of fine metal; place(x, y) turns metres on the cloth into a point just above it
export function scroll(m, place, w, color, { size = 0.03, flip = 1, width = 0.0024, mat = MAT.METAL } = {}) {
  const curl = (x0, y0, r, from, turns, dir) => Array.from({ length: 7 }, (_, i) => { const t = i / 6, a = from + dir * turns * t, q = r * (1 - 0.72 * t); return place(flip * (x0 + cos(a) * q), y0 + sin(a) * q); });
  const under = p => add(p, norm([p[0], 0, p[2]]), -0.05), o = { width, thick: 0.75, root: color, tip: color, away: under, blunt: 0.35, sharp: 7, mat, w };
  m.lock(curl(size * 0.45, size * 0.35, size * 0.5, PI * 1.25, 4.6, 1), { ...o, n: 18 });
  m.lock(curl(size * 1.15, size * -0.05, size * 0.36, PI * 0.9, 4.4, -1), { ...o, n: 16 });
  m.lock([place(0, 0), place(flip * size * 0.5, -size * 0.3), place(flip * size * 1.1, -size * 0.42), place(flip * size * 1.85, -size * 0.12)], { ...o, n: 12, sharp: 3 });
  m.lock([place(flip * size * 0.1, size * 0.1), place(flip * size * -0.02, size * 0.55), place(flip * size * 0.1, size * 1.05)], { ...o, width: width * 1.5, n: 8, sharp: 2.4 });
}
// Pairs of scrolls around the hem of a skirt, each with a small stone between them. cut: the measures the skirt was made with
export function hemwork(m, rig, cut, angles, { metal, gem: stone }, { size = 0.03, at = 0.72 } = {}) {
  const f = skirtAt(cut), w = p => rig.skirtWeights(Math.atan2(p[0], p[2] + 0.004) / (PI * 2), p[1]);
  for (const a of angles) {
    const c = f(a, at), r = Math.hypot(c[0], c[2]), tall = WAIST - cut.hem(a), place = (x, y) => f(a + x / r, at - y / tall, 0.0045);
    for (const flip of [1, -1]) scroll(m, (x, y) => place(x + flip * 0.006, y), w, metal, { size, flip });
    gem(m, place(0, 0.004), [0.0062, 0.0085, 0.0062], stone, w);
  }
}
// Pointed panels that hang from the belt over a skirt
export function petals(m, rig, { main, trim, lining }, cut, list, { sharp = 1, rim = 0.09 } = {}) {
  const f = skirtAt(cut);
  list.forEach(([a0, wide, long], k) => m.sheet({
    us: [0, rim, rim + 0.0001, 0.3, 0.5, 0.7, 1 - rim - 0.0001, 1 - rim, 1], vs: [0, 0.1, 0.22, 0.34, 0.46, 0.58, 0.7, 0.8, 0.88, 0.94, 1], thick: 0.004, lining, ref: [0, 0.85, 0],
    color: (u, v) => (u <= rim || u >= 1 - rim ? trim : main.map((c, i) => c * lerp(1, 0.78, v))),
    f: (u, v) => { const q = u * 2 - 1, half = wide * (0.62 + 0.38 * sin(PI * Math.min(1, v * 0.9 + 0.1))) * (1 - smooth(0.55, 1, v) ** sharp * 0.98), a = a0 + q * half, y = long * v; return f(a, clamp(y / (WAIST - cut.hem(a))), 0.007 + 0.0025 * (k % 2) + 0.014 * v + 0.006 * (1 - q * q)); },
    w: p => rig.skirtWeights(Math.atan2(p[0], p[2] + 0.004) / (PI * 2), p[1]),
  }));
}
// Scrolls on the chest, mirrored
export function chestwork(m, metal, { x = 0.03, y = 1.15, off = 0.017, size = 0.024 } = {}) {
  for (const flip of [1, -1]) scroll(m, (a, b) => chest(flip * x + a, y + b, off), W.torso, metal, { size, flip, width: 0.0021 });
}
// Metal plate with a ridge on the front of a boot, and a scroll below it
export function greave(m, s, { metal, gem: stone, main }, { top = 0.45, low = 0.3, off = 0.02 } = {}) {
  const l = leg(s), w = W.leg(s), at = (a, y, o) => { const c = [s * 0.077, y, lerp(-0.012, 0.004, smooth(0.15, 0.5, y))], d = [sin(a), 0, cos(a)]; return add(c, d, reach(l, c, d, 0, 0.16) + o); };
  m.sheet({
    us: [0, 0.1, 0.1001, 0.3, 0.5, 0.7, 0.8999, 0.9, 1], nv: 12, thick: 0.004, mat: MAT.METAL, w, ref: [s * 0.077, 0.4, -0.05], color: u => (u <= 0.1 || u >= 0.9 ? metal : main),
    f: (u, v) => { const q = u * 2 - 1, half = 1.05 * (0.35 + 0.65 * sin(PI * lerp(0.28, 1, v) ** 0.9)) * (v > 0.98 ? 0.1 : 1); return at(q * half, lerp(top + 0.022 * (1 - q * q), low, v), off + 0.006 * (1 - Math.abs(q)) - 0.004 * v); },
  });
  gem(m, at(0, lerp(top, low, 0.2), off + 0.006), [0.0085, 0.011, 0.0065], stone, w);
}
// Straps around the thigh with a stone at the side
export function garter(m, s, { main, metal, gem: stone }, y = 0.67) {
  const l = leg(s), w = W.leg(s);
  legband(m, s, main, y + 0.012, y - 0.012, 0.006); legband(m, s, metal, y + 0.016, y + 0.012, 0.0075, MAT.METAL); legband(m, s, metal, y - 0.012, y - 0.016, 0.0075, MAT.METAL);
  const a = s * 0.55, c = [s * 0.082, y, 0.004], d = [sin(a), 0, cos(a)], p = add(c, d, reach(l, c, d, 0, 0.16) + 0.01);
  gem(m, p, [0.011, 0.011, 0.008], metal, w, MAT.METAL); gem(m, add(p, d, 0.004), [0.007, 0.007, 0.006], stone, w);
}
export function earring(m, s, metal, stone, long = 0.03) {
  const p = [s * 0.0885, 1.572, 0.004]; gem(m, p, [0.004, 0.004, 0.004], metal, rigid, MAT.METAL);
  m.lock([p, add(p, [s * 0.002, -long * 0.5, 0]), add(p, [s * 0.002, -long, 0])], { width: 0.0016, thick: 1, root: metal, tip: metal, away: () => CROWN, n: 5, blunt: 1, sharp: 30, mat: MAT.METAL, w: rigid });
  gem(m, add(p, [s * 0.002, -long - 0.006, 0]), [0.0048, 0.0085, 0.0048], stone, rigid);
}