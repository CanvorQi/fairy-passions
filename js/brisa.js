// Brisa, the Festival Smith: two bushy coral tails under a bandana, baggy trousers, a cropped jacket and big gauntlets.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, hex } from './sculpt.js';
import { B, W, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { trousers } from './people.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#b97a53', blush: '#c75540', eye: '#d9782a', eyeLight: '#ffe99a', eyeDark: '#5b2410', lash: '#2f1610', crease: '#74402baa',
  brow: '#8a3422', lip: '#b5513f', mouth: '#642219', tilt: 0.02, eyeH: 1.06, arch: 0.0012, smile: 2.2, mouthW: 1.2, freckles: '#7a4227',
};
const HAIR = { hair: hex('#e0553a'), deep: hex('#a93628'), tip: hex('#ffc24f'), light: hex('#f0714c') };
const RED = hex('#c23a2c'), CREAM = hex('#efe2c8'), MUSTARD = hex('#c98a2e'), BROWN = hex('#6a4029'), DARK = hex('#3c251b'), BRASS = hex('#dda945'), TEAL = hex('#2f7f7c'), GEM = hex('#ff9a3c');

export const rig = new Rig();
for (const s of [1, -1]) rig.chain(`tail${s}`, 'head', [[s * 0.135, 1.655, -0.055], [s * 0.178, 1.57, -0.062], [s * 0.195, 1.47, -0.058], [s * 0.19, 1.37, -0.05]], { stiff: 1.7, drag: 0.2, gravity: 0.8, hair: true });
rig.skirt(8, [[0.12, 0.98, 0.095], [0.18, 0.86, 0.15], [0.215, 0.74, 0.185]], { stiff: 3.2, drag: 0.3, gravity: 0.7 });
for (const s of [1, -1]) rig.chain(`knot${s}`, 'head', [[s * 0.018, 1.59, -0.13], [s * 0.035, 1.52, -0.155], [s * 0.045, 1.43, -0.165]], { stiff: 1.2, drag: 0.2, gravity: 0.8, hair: true });

function addHair(m) {
  wear.cap(m, HAIR);
  // Combed from a parting to the two tails
  for (const s of [1, -1]) {
    const knot = scalp(s * 108, 30, 0.03), dir = p => norm(sub(p, CROWN)), d1 = dir(knot);
    for (let k = 0; k < 15; k++) {
      const az = s * lerp(30, 176, k / 14), low = k < 5 ? 34 : lerp(20, -36, smooth(70, 150, Math.abs(az))), from = k < 5 ? scalp(s * 6, lerp(48, 84, k / 5), 0.01) : scalp(az, low, 0.008), d0 = dir(from);
      const mid = t => { const d = norm(add(d0.map(v => v * (1 - t)), d1, t)); return scalp(Math.atan2(d[0], d[2]) * 180 / Math.PI, Math.asin(d[1]) * 180 / Math.PI, 0.014 + 0.012 * t); };
      m.lock([from, mid(0.33), mid(0.68), knot], { width: 0.026, thick: 0.36, root: k % 3 ? HAIR.hair : HAIR.light, tip: HAIR.hair, away: () => CROWN, n: 13, w: rigid, sharp: 7, blunt: 0.5 });
    }
    wear.tail(m, rig, `tail${s}`, HAIR, knot, { count: 26, fat: 0.074, end: 1.33, ragged: 0.13, wave: 0.02, width: 0.026, lift: 0.03 });
    wear.gem(m, add(knot, norm(sub(knot, CROWN)), 0.006), [0.02, 0.02, 0.02], TEAL, rigid, MAT.CLOTH, 0.005);
  }
  wear.fringe(m, HAIR, 6, [
    [-56, 38, -72, -8, 0.02, 0.018], [-42, 38, -58, 2, 0.021, 0.024], [-28, 40, -40, 6, 0.02, 0.028], [-14, 40, -24, 10, 0.018, 0.031], [-2, 42, -7, 5, 0.015, 0.034],
    [12, 40, 14, 11, 0.018, 0.031], [25, 40, 33, 6, 0.02, 0.028], [40, 38, 52, 2, 0.021, 0.024], [55, 38, 70, -8, 0.02, 0.018], [18, 46, 26, 14, 0.011, 0.037], [-20, 46, -32, 13, 0.011, 0.037],
  ]);
  wear.sideLocks(m, HAIR, 1.5, 0.018);
  // Goggles pushed up on the forehead
  for (const s of [1, -1]) { const c = scalp(s * 17, 52, 0.043), o = norm(sub(c, CROWN)); wear.gem(m, c, [0.023, 0.021, 0.017], BRASS, rigid, MAT.METAL, 0.005); wear.gem(m, add(c, o, 0.0085), [0.0165, 0.015, 0.013], hex('#4fc9c4'), rigid, MAT.GEM, 0.004); }
  // Bandana, knotted at the back
  m.sheet({ nu: 44, vs: [0, 0.12, 0.1201, 0.4, 0.88, 0.8801, 1], closed: true, thick: 0.003, w: rigid, ref: CROWN, color: (u, v) => (v <= 0.12 || v > 0.88 ? BRASS : TEAL), f: (u, v) => { const az = u * 360 - 180, a = Math.abs(az); return scalp(az, lerp(63, 43, v) - 34 * smooth(60, 170, a) - 4 * smooth(100, 180, a), 0.036 - 0.004 * Math.cos(v * Math.PI * 2) - 0.006 * smooth(70, 120, a)); } });
  const at = scalp(180, 14, 0.036); wear.gem(m, at, [0.015, 0.013, 0.012], TEAL, rigid, MAT.CLOTH, 0.004);
  for (const s of [1, -1]) m.sheet({ nu: 3, nv: 8, thick: 0.003, ref: [0, 1.5, 0], color: (u, v) => (v > 0.85 ? BRASS : TEAL), w: p => { const h = smooth(1.57, 1.62, p[1]); return [B.head, h, ...rig.along(`knot${s}`, p[1], 1 - h)]; }, f: (u, v) => [s * (0.008 + v * 0.04) + (u - 0.5) * lerp(0.014, 0.045, v), at[1] - v * 0.19 - (v === 1 ? u * 0.03 * s : 0), at[2] - 0.006 - 0.035 * smooth(0, 0.6, v)] });
}

function addClothes(m) {
  wear.yoke(m, RED, 0.022);
  wear.blouse(m, CREAM, 1.0); trousers(m, MUSTARD, { low: 0.36, off: 0.034, high: 1.0 });
  // Wrapped top and a short jacket that will never close
  wear.bodice(m, { main: BROWN, trim: BRASS, inner: BROWN }, t => 1.285 + 0.02 * smooth(10, 70, t) + 0.05 * smooth(110, 160, t), { panel: 0, off: 0.009 });
  m.sheet({
    us: [0, 0.05, 0.0501, 0.15, 0.25, 0.35, 0.5, 0.65, 0.75, 0.85, 0.9499, 0.95, 1], vs: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.9001, 1], thick: 0.006, lining: CREAM, ref: [0, 1.25, -0.01], w: W.torso, color: (u, v) => (u <= 0.05 || u >= 0.95 || v > 0.9 ? BRASS : RED),
    f: (u, v) => { const a = lerp(0.62 + 0.18 * v, Math.PI * 2 - 0.62 - 0.18 * v, u), y = lerp(1.42, 1.145 + 0.02 * Math.cos(a), v), d = [Math.sin(a), 0, Math.cos(a)], r = wear.around(y, d); return [d[0] * (r + 0.021 + 0.01 * v), y, -0.004 + d[2] * (r + 0.021 + 0.01 * v)]; },
  });
  wear.collar(m, { main: RED, trim: BRASS, inner: CREAM }, { gap: 0.75, top: 1.455, flare: 0.02 });
  // Tools and a half apron at the belt
  wear.belt(m, { main: DARK, trim: BRASS }, { y: 1.03, tall: 0.056, off: 0.023 });
  wear.skirt(m, rig, { main: BROWN, trim: BRASS, inner: DARK }, { hem: a => 0.72 + 0.02 * Math.cos(a * 2), flare: 0.115, off: 0.056, pleats: 6, fold: 0.03, open: 2.1, at: Math.PI });
  for (const [x, z, h] of [[0.162, 0.06, 0.075], [-0.168, 0.04, 0.09], [-0.15, 0.09, 0.06]]) m.solid(p => Math.max(Math.abs(p[0] - x * 1.12) - 0.018, Math.abs(p[1] - 0.985 + h / 2) - h / 2, Math.abs(p[2] - z) - 0.024) - 0.006, [x * 1.12 - 0.04, 0.96 - h, z - 0.045], [x * 1.12 + 0.04, 1.01, z + 0.045], 0.0075, { color: BROWN, mat: MAT.LEATHER, w: () => [B.hips, 1] });
  m.lock([[-0.186, 0.99, 0.045], [-0.19, 1.02, 0.045], [-0.192, 1.05, 0.045]], { width: 0.012, thick: 0.8, root: BRASS, tip: BRASS, away: () => [0, 1, 0], n: 5, blunt: 1, sharp: 12, mat: MAT.METAL, w: () => [B.hips, 1] });
  for (const s of [1, -1]) {
    wear.sleeve(m, s, { main: RED, trim: BRASS, inner: CREAM }, { from: -0.045, to: 0.13, off: v => 0.011 + 0.017 * v, edge: 0.86 });
    // Smith's gauntlets, wide at the elbow
    wear.glove(m, s, { main: DARK, trim: BRASS }, 0.26);
    wear.sleeve(m, s, { main: BROWN, trim: BRASS, inner: DARK }, { from: 0.45, to: 0.25, off: v => 0.012 + 0.03 * v ** 1.5, edge: 0.88 });
    for (let k = 0; k < 3; k++) wear.armband(m, s, { main: BRASS, trim: BRASS }, 0.3 + k * 0.045, 0.309 + k * 0.045);
    wear.boot(m, s, { main: BROWN, trim: BRASS, cuff: DARK, sole: DARK }, { top: 0.4, dip: 0.0 });
    wear.legband(m, s, RED, 0.415, 0.375, 0.034, MAT.CLOTH);
  }
  addHands(m, DARK, MAT.LEATHER, 0.003);
  // Riveted apron plates, brass on the shins, a red scarf around one thigh
  const over = { hem: a => 0.72 + 0.02 * Math.cos(a * 2), flare: 0.115, off: 0.056, pleats: 6, fold: 0.03 }, fine = { metal: BRASS, gem: GEM };
  wear.petals(m, rig, { main: RED, trim: BRASS, lining: DARK }, over, [[0.75, 0.25, 0.25], [-0.75, 0.25, 0.25]], { sharp: 2.4, rim: 0.08 });
  wear.hemwork(m, rig, over, [0], fine, { size: 0.032, at: 0.58 }); wear.chestwork(m, BRASS, { x: 0.03, y: 1.13, off: 0.014 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: RED }, { top: 0.33, low: 0.16, off: 0.012 }); wear.earring(m, s, BRASS, TEAL, 0.022); }
}

export const sheath = { bone: 'chest', at: [-0.13, 1.42, -0.19], dir: norm([0.5, -0.86, -0.03]), front: [0, 0, -1] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
