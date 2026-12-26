// How the people of Weathervale look. They share the body, hair and clothing tools of the playable cast.
import { add, lerp, smooth } from './math.js';
import { MAT, Sculpt, cone, ellipsoid, hex, reach, smin } from './sculpt.js';
import { B, W, addHands, addSkin, leg, skull, stature, torso } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

const { sin, cos, PI } = Math;
const side = p => [0, Math.min(p[1], CROWN[1]), 0];
const front = (x, y, off = 0) => [x, y, reach(skull, [x, y, 0], [0, 0, 1], 0, 0.2) + off];

// ---------- Pieces only townspeople wear ----------

export function trousers(m, color, { low = 0.1, off = 0.013, high = 1.03 } = {}) {
  const l = leg(1), r = leg(-1), f = p => Math.max(smin(Math.min(l(p), r(p)), Math.max(torso(p), 0.86 - p[1]), 0.03) - off, low - p[1], p[1] - high);
  m.solid(f, [-0.22, low - 0.02, -0.17], [0.22, high + 0.02, 0.15], 0.0085, {
    color, mat: MAT.CLOTH,
    w: p => { if (p[1] < 0.8) return W.leg(p[0] > 0 ? 1 : -1)(p); const h = smooth(0.84, 0.97, p[1]), t = smooth(-0.04, 0.04, p[0]); return [B.hips, h, B.thighL, (1 - h) * t, B.thighR, (1 - h) * (1 - t)]; },
  });
}
export function apron(m, { main, trim }, { top = 1.27, low = 0.62, wide = 1.05, off = 0.024 } = {}) {
  m.sheet({
    nu: 22, thick: 0.004, ref: [0, 0.95, -0.1], vs: [0, 0.03, 0.0301, 0.12, 0.22, 0.32, 0.42, 0.52, 0.64, 0.76, 0.88, 0.96, 0.9601, 1], color: (u, v) => (v <= 0.03 || v > 0.96 ? trim : main), w: p => (p[1] > 0.98 ? W.torso(p) : [B.hips, 1]),
    f: (u, v) => { const y = lerp(top, low, v), a = (u * 2 - 1) * wide * lerp(0.62, 1, smooth(0.1, 0.45, v)), d = [sin(a), 0, cos(a)], hip = reach(torso, [0, 0.93, -0.004], d, 0, 0.3), body = reach(torso, [0, Math.max(0.93, y), -0.004], d, 0, 0.3), r = (y < 0.93 ? hip + (0.93 - y) * 0.13 : body) + off + 0.004 * cos(a * 9) * v; return [d[0] * r, y, d[2] * r - 0.004]; },
  });
  for (const s of [1, -1]) m.lock([wear.chest(s * 0.06, top - 0.01, off), wear.chest(s * 0.066, 1.35, 0.024), [s * 0.06, 1.428, 0.012], [s * 0.05, 1.418, -0.075]], { width: 0.0095, thick: 0.35, root: trim, tip: trim, away: () => [0, 1.3, -0.02], n: 12, blunt: 0.9, sharp: 30, mat: MAT.CLOTH, w: W.torso });
}
const tube = (m, at, r, color, { nv = 20, mat = MAT.METAL } = {}) => m.sheet({ nu: 6, nv, closed: true, mat, w: rigid, color, f: (u, v) => { const [p, x, y] = at(v), a = u * PI * 2; return add(add(p, x, sin(a) * r), y, cos(a) * r); } });
function glasses(m, color) {
  for (const s of [1, -1]) {
    const c = front(s * 0.034, 1.594, 0.013); c[2] = Math.max(c[2], 0.092);
    tube(m, v => { const a = v * PI * 2, d = [cos(a), sin(a), 0]; return [add(c, d, 0.0215), d, [0, 0, 1]]; }, 0.0015, color, { nv: 30 });
    const from = add(c, [s * 0.0215, 0.004, 0]), to = [s * 0.0885, 1.603, 0.0]; tube(m, v => [[0, 1, 2].map(k => lerp(from[k], to[k], v) + (k ? 0 : s * 0.006 * sin(v * PI))), [0, 1, 0], [1, 0, 0]], 0.0013, color, { nv: 6 });
  }
  const z = front(0.034, 1.594, 0.013)[2]; tube(m, v => [[lerp(-0.0125, 0.0125, v), 1.597 + 0.004 * sin(v * PI), Math.max(z, 0.092)], [0, 1, 0], [0, 0, 1]], 0.0014, color, { nv: 6 });
}
// long: metres below the chin
export function beard(m, { hair, light, tip = light }, long = 0.03, { moustache = true, width = 0.014 } = {}) {
  for (const [row, up] of [[0, 9], [1, 0]]) for (let k = 0; k < 15 - row; k++) {
    const az = lerp(-92, 92, (k + row * 0.5) / 14), a = Math.abs(az), el = -56 + a * 0.33 + up * (1 - a / 120), r = sin((k + row * 9) * 7.7) * 0.5 + 0.5, p = scalp(az, el - 8, 0.012), drop = long * (1 - (a / 105) ** 1.6) * (0.8 + r * 0.4) + 0.012;
    m.lock([scalp(az, el + 10, 0.002), scalp(az, el, 0.009), p, [p[0] * 0.86, p[1] - drop * 0.5, p[2] + 0.004], [p[0] * 0.62, p[1] - drop, p[2] - 0.002 - long * 0.12]], { width: width * (0.9 + r * 0.3), thick: 0.5, root: r > 0.6 ? light : hair, tip, away: q => [0, q[1], 0], n: 12, w: rigid, sharp: 2.6 });
  }
  if (moustache) for (const s of [1, -1]) for (const [y, x, d] of [[1.5605, 0.03, 0.017], [1.558, 0.024, 0.02]]) m.lock([front(s * 0.0015, y, 0.003), front(s * 0.013, y - 0.002, 0.006), front(s * x, y - d, 0.004)], { width: 0.0062, thick: 0.55, root: light, tip: hair, away: () => CROWN, n: 9, w: rigid });
}
// Lathe-turned hat; rows of [radius, height]
export function hat(m, { main, band }, rows, { tilt = -0.12, at = [0, 0, -0.014], bandAt = [] } = {}) {
  const n = rows.length - 1;
  m.sheet({
    nu: 40, vs: rows.map((_, i) => i / n), closed: true, thick: 0.004, w: rigid, color: (u, v) => (bandAt.includes(Math.round(v * n)) ? band : main), ref: [0, 1.6, 0],
    f: (u, v) => { const [r, y] = rows[Math.round(v * n)], a = u * PI * 2, z = cos(a) * r * 1.12, h = y - 1.67; return [sin(a) * r + at[0], 1.67 + h * cos(tilt) - z * sin(tilt) * -1 + (r > 0.13 ? 0.006 * cos(a * 2) : 0), z * cos(tilt) + h * sin(tilt) + at[2]]; },
  });
}
export const ball = (m, p, r, color) => m.solid(q => ellipsoid(q, p, r), p.map((v, k) => v - r[k] * 1.4), p.map((v, k) => v + r[k] * 1.4), Math.min(...r) * 0.24, { color, mat: MAT.HAIR, w: rigid });
export const skirtRig = (n, points, o) => { const r = new Rig(); if (n) r.skirt(n, points, o); return r; };
export const LONG = [[0.12, 0.98, 0.095], [0.18, 0.76, 0.16], [0.215, 0.5, 0.2], [0.245, 0.2, 0.235]];

export function begin(look, size = {}) { Object.assign(stature, { bust: 1, belly: 0, broad: 0, ...size }); const m = new Sculpt(); m.coarse = 1.4; addSkin(m, { skin: hex(look.skin) }); return m; }
export const end = m => { Object.assign(stature, { bust: 1, belly: 0, broad: 0 }); return m.finish(); };

// ---------- The people ----------

export const PEOPLE = {
  // The Weatherwarden: silver hair pinned up, a long storm-blue coat
  hesper: {
    look: { skin: '#f0cdb8', blush: '#dd9488', eye: '#5d7f8c', eyeLight: '#c9e6e6', eyeDark: '#26383f', lash: '#4a464c', crease: '#a37a70aa', brow: '#9a969a', lip: '#c07a74', mouth: '#7c4440', plain: 0.5, lines: 1 },
    rig: skirtRig(9, LONG, { stiff: 2.2, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = PEOPLE.hesper, H = { hair: hex('#c9c8cf'), deep: hex('#9a98a4'), tip: hex('#efeef2'), light: hex('#dedde4') }, COAT = hex('#2d5468'), DEEP = hex('#1e3a4a'), BRASS = hex('#d3a24a'), CREAM = hex('#ece2cd'), m = begin(look);
      wear.cap(m, H);
      for (let k = 0; k < 17; k++) { const az = lerp(-150, 150, k / 16), r = sin(k * 5.3) * 0.5 + 0.5, low = Math.abs(az) < 60 ? 32 - Math.abs(az) * 0.12 : lerp(24, -20, smooth(60, 120, Math.abs(az))); m.lock([scalp(az, low, 0.011), scalp(lerp(az, 180 * Math.sign(az || 1), 0.12), lerp(low, 70, 0.45), 0.024), scalp(lerp(az, 180 * Math.sign(az || 1), 0.4), 72, 0.027)], { width: 0.021, thick: 0.4, root: r > 0.5 ? H.light : H.hair, tip: H.tip, away: () => CROWN, n: 12, w: rigid, sharp: 5 }); }
      const bun = scalp(180, 72, 0.034); ball(m, bun, [0.045, 0.036, 0.042], H.hair);
      for (let k = 0; k < 6; k++) { const a = k * 1.05; m.lock([add(bun, [sin(a) * 0.044, -0.012, cos(a) * 0.04]), add(bun, [sin(a + 0.6) * 0.041, 0.018, cos(a + 0.6) * 0.038]), add(bun, [sin(a + 1.4) * 0.016, 0.037, cos(a + 1.4) * 0.014])], { width: 0.014, thick: 0.45, root: H.light, tip: H.tip, away: () => bun, n: 9, w: rigid, sharp: 5 }); }
      m.lock([add(bun, [-0.085, 0.022, 0.004]), bun, add(bun, [0.09, -0.02, 0.004])], { width: 0.0045, thick: 1, root: BRASS, tip: BRASS, away: () => CROWN, n: 10, blunt: 0.8, sharp: 30, mat: MAT.METAL, w: rigid }); wear.gem(m, add(bun, [-0.088, 0.023, 0.004]), [0.009, 0.009, 0.009], hex('#5cc4ff'), rigid);
      wear.sideLocks(m, H, 1.535, 0.0085);
      wear.blouse(m, CREAM, 1.02); wear.bodice(m, { main: COAT, trim: BRASS, inner: CREAM }, t => 1.33 + 0.08 * smooth(20, 70, t), { panel: 0.03, seam: 0.008, off: 0.014 }); wear.buttons(m, BRASS, 5, 1.08, 0.05);
      wear.collar(m, { main: CREAM, trim: CREAM, inner: CREAM }, { gap: 0.3, top: 1.465 }); wear.belt(m, { main: hex('#5b3a26'), trim: BRASS });
      wear.skirt(m, rig, { main: hex('#6b5a4a'), trim: hex('#6b5a4a'), inner: hex('#4a3d32') }, { hem: () => 0.13, flare: 0.13, off: 0.008, pleats: 16, fold: 0.05 });
      wear.skirt(m, rig, { main: COAT, trim: BRASS, inner: DEEP }, { hem: a => 0.3 - 0.1 * (0.5 - 0.5 * cos(a)), flare: 0.155, off: 0.015, pleats: 10, fold: 0.05, open: 0.6 });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: COAT, trim: BRASS, inner: DEEP }, { from: -0.045, to: 0.44, off: v => 0.011 + 0.01 * v, edge: 0.93 }); wear.shoe(m, s, { main: hex('#3c2a22'), sole: hex('#241a16') }); wear.tights(m, s, hex('#3c2a22'), 0.085, 0.4); }
      const pin = wear.chest(0.052, 1.33, 0.013); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + 0.4; m.lock([pin, add(pin, [sin(a) * 0.02, cos(a) * 0.02, 0.004])], { width: 0.0045, thick: 0.6, root: BRASS, tip: BRASS, away: p => add(p, [0, 0, -1]), n: 5, blunt: 1, sharp: 3, mat: MAT.METAL, w: () => [B.chest, 1] }); }
      addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
  // The innkeeper: broad, bearded, sleeves rolled up
  bram: {
    look: { skin: '#e3a988', blush: '#d9775f', eye: '#6b4a2c', eyeLight: '#c99a62', eyeDark: '#2c1c10', lash: '#33221a', crease: '#9a5f45aa', brow: '#5a3620', lip: '#b9705c', mouth: '#7a3d30', plain: 1, heavy: 1.7 }, height: 1.05,
    rig: skirtRig(0),
    build() {
      const { look } = PEOPLE.bram, H = { hair: hex('#6e4326'), deep: hex('#4b2c18'), tip: hex('#97643c'), light: hex('#855230') }, WHITE = hex('#ece4d4'), VEST = hex('#8c3b34'), m = begin(look, { bust: 0, belly: 1, broad: 1 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 215, low: 1.565, flick: 0.006, count: 13, width: 0.024, ragged: 0.02 });
      wear.fringe(m, H, 20, [[-48, 46, -66, 14, 0.019, 0.018], [-30, 48, -46, 24, 0.019, 0.022], [-10, 50, -26, 30, 0.019, 0.026], [10, 50, -4, 32, 0.019, 0.028], [28, 48, 44, 26, 0.019, 0.024], [46, 46, 66, 14, 0.019, 0.018]]); beard(m, H, 0.045, { width: 0.016 });
      wear.blouse(m, WHITE, 1.0); wear.bodice(m, { main: VEST, trim: hex('#6b2a26'), inner: WHITE }, t => 1.27 + 0.14 * smooth(8, 60, t), { panel: 0, off: 0.012 }); trousers(m, hex('#5a4a3c')); apron(m, { main: WHITE, trim: hex('#d8ccb4') }, { top: 1.2, low: 0.56, wide: 1.2, off: 0.03 });
      m.wrap(torso, [0, 1.4, -0.012], [0, 1.455, -0.01], { off: (u, v) => 0.008 + 0.012 * sin(v * PI), nu: 30, nv: 6, thick: 0.004, color: hex('#d9a441'), w: W.torso });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: WHITE, trim: hex('#d8ccb4'), inner: WHITE }, { from: -0.045, to: 0.24, off: v => 0.012 + 0.012 * sin(PI * v), edge: 0.8 }); wear.boot(m, s, { main: hex('#4c3324'), trim: hex('#6b4a33'), cuff: hex('#5b3d2a'), sole: hex('#241a16') }, { top: 0.3 }); }
      addHands(m, hex(look.skin), MAT.SKIN, 0.0014);
      return end(m);
    },
  },
  // The smith: copper hair tied back, leather apron, bare arms
  tamsin: {
    look: { skin: '#d99d78', blush: '#cf6d50', eye: '#4a8a5a', eyeLight: '#bfe8a8', eyeDark: '#1c3a24', lash: '#3a1f14', crease: '#925a3caa', brow: '#8a4322', lip: '#c4705a', mouth: '#7d3b2d', plain: 0.35, freckles: '#9a5534' }, height: 1.02,
    rig: (() => { const r = new Rig(); r.chain('tail', 'head', [[0, 1.66, -0.135], [0, 1.58, -0.185], [0, 1.48, -0.19], [0, 1.37, -0.175]], { stiff: 1.2, drag: 0.2, gravity: 1, hair: true, limit: 0.5 }); return r; })(),
    build() {
      const { look, rig } = PEOPLE.tamsin, H = { hair: hex('#b8542a'), deep: hex('#7f3519'), tip: hex('#e58a48'), light: hex('#cf6a35') }, HIDE = hex('#6d472f'), DARK = hex('#3f2a20'), SHIRT = hex('#c9b48e'), BLUE = hex('#3d6a78'), m = begin(look, { broad: 0.6 });
      wear.cap(m, H);
      for (let k = 0; k < 15; k++) { const az = lerp(-140, 140, k / 14), a = Math.abs(az), low = a < 60 ? 34 - a * 0.12 : lerp(24, -16, smooth(60, 120, a)), r = sin(k * 3.1) * 0.5 + 0.5; m.lock([scalp(az, low, 0.011), scalp(lerp(az, 180 * Math.sign(az || 1), 0.3), lerp(low, 40, 0.6), 0.021), scalp(lerp(az, 180 * Math.sign(az || 1), 0.85), 36, 0.024)], { width: 0.021, thick: 0.4, root: r > 0.5 ? H.light : H.hair, tip: H.hair, away: () => CROWN, n: 12, w: rigid, sharp: 6 }); }
      const w = p => { const h = smooth(1.6, 1.68, p[1]) * smooth(-0.17, -0.12, p[2]); return [B.head, h, ...rig.along('tail', p[1], 1 - h)]; };
      for (let k = 0; k < 9; k++) { const a = k * 0.7, x = sin(a) * 0.02, z = cos(a) * 0.016, r = sin(k * 4.4) * 0.5 + 0.5; m.lock([[x * 0.4, 1.665, -0.128 + z * 0.3], [x, 1.635, -0.17 + z], [x * 1.6, 1.54, -0.19 + z * 1.4], [x * 1.3, 1.45 - r * 0.02, -0.188 + z], [x * 0.5, 1.37 - r * 0.05, -0.17]], { width: 0.017, thick: 0.5, root: r > 0.5 ? H.light : H.hair, tip: H.tip, away: p => [0, p[1], -0.17], n: 14, w, sharp: 2.6 }); }
      wear.gem(m, [0, 1.662, -0.134], [0.02, 0.018, 0.016], BLUE, rigid, MAT.CLOTH, 0.005);
      m.sheet({ nu: 40, vs: [0, 0.5, 1], closed: true, thick: 0.003, w: rigid, color: BLUE, ref: CROWN, f: (u, v) => { const az = u * 360 - 180, a = Math.abs(az); return scalp(az, lerp(44, 34, v) - 16 * smooth(50, 180, a), 0.03); } });
      wear.sideLocks(m, H, 1.53, 0.009); m.lock([scalp(-20, 46, 0.022), scalp(-34, 26, 0.028), scalp(-46, 8, 0.013)], { width: 0.012, thick: 0.4, root: H.light, tip: H.tip, away: () => CROWN, n: 10, w: rigid });
      wear.blouse(m, SHIRT, 1.0); trousers(m, hex('#4a5058')); apron(m, { main: HIDE, trim: DARK }, { top: 1.31, low: 0.5, wide: 1.25, off: 0.017 }); wear.belt(m, { main: DARK, trim: hex('#d3a24a') }, { off: 0.027 });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: SHIRT, trim: hex('#a8926c'), inner: SHIRT }, { from: -0.045, to: 0.135, off: v => 0.01 + 0.01 * sin(PI * v), edge: 0.8 }); wear.boot(m, s, { main: DARK, trim: hex('#7a5a42'), cuff: hex('#5b3d2a'), sole: hex('#1d1512') }, { top: 0.34 }); }
      wear.glove(m, 1, { main: DARK, trim: HIDE }, 0.3); wear.glove(m, -1, { main: DARK, trim: HIDE }, 0.3); addHands(m, DARK, MAT.LEATHER, 0.0022);
      return end(m);
    },
  },
  // The shopkeeper: slim, spectacles, mustard waistcoat, an ink-blue scarf
  pell: {
    look: { skin: '#eec4a6', blush: '#e0907a', eye: '#4f6fa8', eyeLight: '#b8d4f0', eyeDark: '#1d2c4c', lash: '#4a3422', crease: '#a8765caa', brow: '#a87c48', lip: '#c98472', mouth: '#84483c', plain: 1, heavy: 1.2 }, height: 1.06,
    rig: skirtRig(0),
    build() {
      const { look } = PEOPLE.pell, H = { hair: hex('#c89a5a'), deep: hex('#94683a'), tip: hex('#ecd093'), light: hex('#dcb274') }, M = hex('#c98f2e'), WHITE = hex('#efe8da'), INK = hex('#2f4a78'), m = begin(look, { bust: 0, broad: 0.35 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 220, low: 1.55, flick: 0.012, count: 13, width: 0.024, ragged: 0.03 });
      wear.fringe(m, H, -34, [[-54, 44, -72, 6, 0.018, 0.018], [-40, 48, -52, 20, 0.018, 0.02], [-18, 52, 4, 24, 0.02, 0.03], [-4, 52, 22, 18, 0.02, 0.034], [10, 50, 40, 14, 0.02, 0.03], [28, 46, 58, 8, 0.02, 0.024], [46, 42, 70, 2, 0.018, 0.018]]); wear.sideLocks(m, H, 1.56, 0.011); glasses(m, hex('#8a6a34'));
      wear.blouse(m, WHITE, 1.0); wear.bodice(m, { main: M, trim: hex('#93641c'), inner: M }, t => 1.29 + 0.12 * smooth(8, 60, t), { panel: 0.012, seam: 0.006, off: 0.012 }); wear.buttons(m, hex('#6b4a1c'), 4, 1.08, 0.05); trousers(m, hex('#4b4f63')); wear.belt(m, { main: hex('#4c3324'), trim: hex('#d3a24a') }, { off: 0.021 });
      m.wrap(torso, [0, 1.39, -0.012], [0, 1.468, -0.008], { off: (u, v) => 0.01 + 0.02 * sin(v * PI) * (1 + 0.12 * cos(u * PI * 10)), nu: 36, nv: 8, thick: 0.004, color: INK, w: W.torso });
      for (const [x, l] of [[0.03, 0.2], [0.05, 0.15]]) m.lock([wear.chest(x * 0.7, 1.405, 0.03), wear.chest(x, 1.36, 0.032), wear.chest(x * 1.2, 1.4 - l, 0.03)], { width: 0.021, thick: 0.25, root: INK, tip: INK, away: () => [0, 1.3, -0.1], n: 10, blunt: 0.8, sharp: 14, mat: MAT.CLOTH, w: W.torso });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: WHITE, trim: hex('#cfc4ae'), inner: WHITE }, { from: -0.045, to: 0.46, off: v => 0.01 + 0.013 * sin(PI * v ** 0.8), edge: 0.92 }); wear.armband(m, s, { main: INK, trim: INK }, 0.15, 0.165); wear.shoe(m, s, { main: hex('#5b3a26'), sole: hex('#241a16') }); }
      addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
  // The lamplighter: white beard, wide hat, a coat down to the knees
  wick: {
    look: { skin: '#e8bfa4', blush: '#d68874', eye: '#7a8a94', eyeLight: '#d8e8ee', eyeDark: '#34424a', lash: '#6a625e', crease: '#9c7058aa', brow: '#e4e0da', lip: '#b87a6a', mouth: '#7a463c', plain: 1, heavy: 2.4, lines: 2 }, height: 0.99, stoop: 0.12,
    rig: skirtRig(9, [[0.12, 0.98, 0.095], [0.17, 0.8, 0.15], [0.2, 0.58, 0.185]], { stiff: 3, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = PEOPLE.wick, H = { hair: hex('#dcd8d2'), deep: hex('#aea8a2'), tip: hex('#f7f5f1'), light: hex('#ebe8e3') }, COAT = hex('#5a4660'), DEEP = hex('#3d2e42'), BRASS = hex('#d3a24a'), m = begin(look, { bust: 0, broad: 0.3 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 230, low: 1.5, flick: 0.02, count: 13, width: 0.022, ragged: 0.03 }); wear.sideLocks(m, H, 1.53, 0.013); beard(m, H, 0.13, { width: 0.018 });
      hat(m, { main: COAT, band: BRASS }, [[0.002, 1.84], [0.045, 1.835], [0.078, 1.812], [0.094, 1.77], [0.104, 1.722], [0.1042, 1.7215], [0.109, 1.695], [0.1092, 1.6945], [0.118, 1.682], [0.165, 1.672], [0.205, 1.655], [0.212, 1.648]], { bandAt: [5, 6] });
      wear.blouse(m, hex('#d9ccb4'), 1.0); wear.bodice(m, { main: COAT, trim: BRASS, inner: hex('#d9ccb4') }, t => 1.31 + 0.1 * smooth(12, 60, t), { panel: 0.02, seam: 0.008, off: 0.014 }); wear.buttons(m, BRASS, 4, 1.09, 0.055); trousers(m, hex('#4a4438')); wear.belt(m, { main: hex('#3c2a22'), trim: BRASS }, { off: 0.022 });
      wear.skirt(m, rig, { main: COAT, trim: BRASS, inner: DEEP }, { hem: a => 0.56 - 0.03 * (0.5 - 0.5 * cos(a)), flare: 0.1, off: 0.02, pleats: 9, fold: 0.05, open: 0.5 });
      m.sheet({ nu: 40, closed: true, thick: 0.004, lining: DEEP, vs: [0, 0.3, 0.6, 0.86, 0.8601, 1], color: (u, v) => (v > 0.86 ? BRASS : COAT), w: p => { const o = smooth(0.1, 0.2, Math.abs(p[0])) * 0.4; return [B.chest, 1 - o, p[0] > 0 ? B.armL : B.armR, o]; }, f: (u, v) => { const a = u * PI * 2, x = sin(a), z = cos(a); return [x * lerp(0.066, 0.196, v ** 0.6), lerp(1.44, 1.32 + 0.03 * Math.abs(x), v), z * lerp(0.064, 0.14, v ** 0.55) - 0.014]; } });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: COAT, trim: BRASS, inner: DEEP }, { from: -0.045, to: 0.455, off: v => 0.013 + 0.012 * v, edge: 0.93 }); wear.boot(m, s, { main: hex('#4c3324'), trim: hex('#6b4a33'), cuff: hex('#5b3d2a'), sole: hex('#241a16') }, { top: 0.36 }); }
      addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
  // A girl of nine with a gap in the fence and an excuse for it
  juniper: {
    look: { skin: '#f2c9ae', blush: '#f0907a', eye: '#a8662c', eyeLight: '#f4cf8a', eyeDark: '#4a2810', lash: '#3c2418', crease: '#b07a60aa', brow: '#7a4624', lip: '#dc8472', mouth: '#94483c', plain: 0.6, freckles: '#b8683f' }, height: 0.7, bigHead: 1.24,
    rig: skirtRig(8, [[0.12, 0.98, 0.095], [0.18, 0.84, 0.155], [0.22, 0.68, 0.2]], { stiff: 3.2, drag: 0.3, gravity: 0.7 }),
    build() {
      const { look, rig } = PEOPLE.juniper, H = { hair: hex('#8a4e28'), deep: hex('#5e3218'), tip: hex('#c07a42'), light: hex('#a2602f') }, G = hex('#5f8a4a'), CREAM = hex('#f0e6d0'), RED = hex('#c94f3d'), m = begin(look, { bust: 0 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 240, low: 1.53, flick: 0.016, count: 13, width: 0.024, ragged: 0.03 }); wear.sideLocks(m, H, 1.53, 0.013);
      wear.fringe(m, H, 0, [-56, -42, -29, -16, -4, 8, 20, 33, 46, 59].map((a, i) => [a, 42, a * 1.1, Math.abs(a) > 50 ? -4 : 8 + (i % 2) * 4 - Math.abs(a) * 0.06, 0.016, 0.018 + (i % 2) * 0.006]));
      for (const s of [1, -1]) { // two short bunches with red bands
        const k0 = scalp(s * 118, 34, 0.02); wear.gem(m, k0, [0.014, 0.014, 0.014], RED, rigid, MAT.CLOTH, 0.004);
        for (let k = 0; k < 6; k++) { const a = k * 1.05, o = [s * 0.012 + sin(a) * 0.013, cos(a) * 0.013, sin(a * 2) * 0.006]; m.lock([k0, add(k0, [s * 0.034 + o[0], 0.012 + o[1], -0.014 + o[2]]), add(k0, [s * 0.054 + o[0], -0.03 + o[1], -0.022 + o[2]]), add(k0, [s * 0.052, -0.076 - (k % 3) * 0.008, -0.018])], { width: 0.0135, thick: 0.55, root: k % 2 ? H.light : H.hair, tip: H.tip, away: () => add(k0, [s * 0.036, -0.03, -0.016]), n: 12, w: rigid }); }
      }
      wear.blouse(m, CREAM, 1.02); wear.bodice(m, { main: G, trim: G, inner: G }, t => 1.27 - 0.08 * smooth(40, 95, t) + 0.06 * smooth(110, 160, t), { panel: 0, off: 0.012 }); wear.collar(m, { main: CREAM, trim: RED, inner: CREAM }, { gap: 0.35, top: 1.452, flare: 0.014 });
      for (const s of [1, -1]) m.lock([wear.chest(s * 0.056, 1.265, 0.014), wear.chest(s * 0.064, 1.35, 0.017), [s * 0.066, 1.425, -0.012], [s * 0.05, 1.33, -0.098]], { width: 0.012, thick: 0.3, root: G, tip: G, away: () => [0, 1.3, -0.02], n: 12, blunt: 0.9, sharp: 30, mat: MAT.CLOTH, w: W.torso });
      wear.skirt(m, rig, { main: G, trim: hex('#456a36'), inner: hex('#456a36') }, { hem: () => 0.61, flare: 0.105, off: 0.012, pleats: 12, fold: 0.06 });
      for (const s of [1, -1]) { wear.puff(m, s, { main: CREAM, inner: CREAM }, { size: 0.02, to: 0.16 }); wear.sleeve(m, s, { main: CREAM, trim: RED, inner: CREAM }, { from: 0.14, to: 0.4, off: v => 0.007 + 0.006 * v, edge: 0.9 }); wear.tights(m, s, hex('#e2d3b4')); wear.boot(m, s, { main: hex('#7a4a30'), trim: hex('#a06a44'), cuff: hex('#8f5a3a'), sole: hex('#33211a') }, { top: 0.3 }); }
      addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
  // The miller: tall, dark, flour on everything
  corin: {
    look: { skin: '#8d5a3e', blush: '#a84f38', eye: '#5a3a20', eyeLight: '#b88a56', eyeDark: '#1e120a', lash: '#1c1210', crease: '#4f2c1caa', brow: '#22160f', lip: '#8f4a3a', mouth: '#4a221a', plain: 1, heavy: 1.8 }, height: 1.09,
    rig: skirtRig(0),
    build() {
      const { look } = PEOPLE.corin, H = { hair: hex('#2c2220'), deep: hex('#1a1413'), tip: hex('#54423a'), light: hex('#3c302c') }, LINEN = hex('#d8cdb8'), TEAL = hex('#3f7d78'), m = begin(look, { bust: 0, broad: 0.9 });
      wear.cap(m, H); // tight curls
      for (let j = 0; j < 6; j++) for (let k = 0, n = [5, 11, 15, 17, 16, 14][j]; k < n; k++) { const el = [84, 66, 50, 34, 16, 0][j], az = (k + (j % 2) / 2) / n * 360 - 180, a = Math.abs(az); if (el < 30 && a < 74 || el < 45 && a < 40 || el < 8 && a < 96) continue; ball(m, scalp(az, el, 0.016), [0.021, 0.019, 0.021], (k + j) % 3 ? H.hair : H.light); }
      beard(m, H, 0.006, { width: 0.009 });
      wear.blouse(m, LINEN, 1.0); wear.bodice(m, { main: TEAL, trim: hex('#2b5a56'), inner: LINEN }, t => 1.2 + 0.2 * smooth(6, 60, t), { panel: 0.025, seam: 0.006, off: 0.013 }); trousers(m, hex('#a89474'), { low: 0.22, off: 0.017 }); wear.belt(m, { main: hex('#5b3a26'), trim: hex('#d3a24a') }, { off: 0.023 });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: LINEN, trim: hex('#bdb098'), inner: LINEN }, { from: -0.045, to: 0.26, off: v => 0.012 + 0.014 * sin(PI * v), edge: 0.84 }); wear.tights(m, s, hex('#d8cdb8'), 0.085, 0.3); wear.shoe(m, s, { main: hex('#5b3a26'), sole: hex('#241a16') }); }
      addHands(m, hex(look.skin), MAT.SKIN, 0.001);
      return end(m);
    },
  },
  // The scholar: a sharp black bob, round spectacles, a robe with ink on the cuffs
  quill: {
    look: { skin: '#e6bd9a', blush: '#dd8672', eye: '#7a4a8c', eyeLight: '#dcb0ea', eyeDark: '#331b40', lash: '#1e1a24', crease: '#96664caa', brow: '#2c2630', lip: '#c8706c', mouth: '#7e3c40' }, height: 0.98,
    rig: skirtRig(9, LONG, { stiff: 2.0, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = PEOPLE.quill, H = { hair: hex('#2b2733'), deep: hex('#1a1722'), tip: hex('#5d4f78'), light: hex('#3c3648') }, ROBE = hex('#7c4a5c'), DEEP = hex('#54303f'), SAND = hex('#e0cfa8'), GOLD = hex('#d3a24a'), m = begin(look);
      wear.cap(m, H); wear.shortHair(m, H, { spread: 246, low: 1.505, flick: -0.014, count: 17, width: 0.026, ragged: 0.006 }); wear.sideLocks(m, H, 1.5, 0.018);
      wear.fringe(m, H, 0, [-56, -43, -31, -19, -7, 5, 17, 29, 41, 54].map((a, i) => [a, 42, a * 1.08, Math.abs(a) > 48 ? 0 : 13, 0.0165, 0.02 + (i % 2) * 0.004])); glasses(m, GOLD);
      m.lock([scalp(74, 20, 0.03), scalp(84, 6, 0.036), add(scalp(80, -4, 0.036), [0, 0, 0.05])], { width: 0.0038, thick: 1, root: hex('#e0a83c'), tip: hex('#33211a'), away: () => CROWN, n: 8, blunt: 1, sharp: 12, mat: MAT.LEATHER, w: rigid });
      wear.blouse(m, SAND, 1.02); wear.bodice(m, { main: ROBE, trim: GOLD, inner: SAND }, t => 1.25 + 0.16 * smooth(8, 70, t), { panel: 0, off: 0.017 }); wear.collar(m, { main: SAND, trim: GOLD, inner: SAND }, { gap: 0.35, top: 1.462 }); wear.belt(m, { main: DEEP, trim: GOLD }, { tall: 0.055, off: 0.025 });
      wear.skirt(m, rig, { main: SAND, trim: SAND, inner: DEEP }, { hem: () => 0.13, flare: 0.11, off: 0.008, pleats: 14, fold: 0.05 }); wear.skirt(m, rig, { main: ROBE, trim: GOLD, inner: DEEP }, { hem: () => 0.2, flare: 0.14, off: 0.015, pleats: 12, fold: 0.05, open: 0.7 });
      m.lock([[0.135, 1.42, -0.01], wear.chest(0.05, 1.3, 0.03), wear.chest(-0.05, 1.14, 0.034), [-0.15, 1.0, 0.05]], { width: 0.014, thick: 0.25, root: DEEP, tip: DEEP, away: () => [0, 1.2, -0.05], n: 14, blunt: 1, sharp: 40, mat: MAT.LEATHER, w: W.torso });
      m.solid(p => { const q = [Math.abs(p[0] + 0.19) - 0.03, Math.abs(p[1] - 0.9) - 0.075, Math.abs(p[2] - 0.03) - 0.09]; return Math.hypot(...q.map(v => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - 0.012; }, [-0.25, 0.79, -0.09], [-0.13, 1.01, 0.15], 0.012, { color: hex('#7a4f34'), mat: MAT.LEATHER, w: () => [B.hips, 1] });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: ROBE, trim: GOLD, inner: DEEP }, { from: -0.045, to: 0.45, off: v => 0.01 + 0.045 * v ** 1.8, edge: 0.93, wave: 0.08 }); wear.tights(m, s, DEEP, 0.085, 0.4); wear.shoe(m, s, { main: hex('#3c2a22'), sole: hex('#241a16') }); }
      addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
};
