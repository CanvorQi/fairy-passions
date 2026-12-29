// Seraphine, the Ember Lancer: black hair burning red at the ends in a high tail, a wine-dark coat split at the front.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, hex } from './sculpt.js';
import { B, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#c58a66', blush: '#c9583f', eye: '#e0861f', eyeLight: '#ffdf7e', eyeDark: '#5a1c12', lash: '#1c0f14', crease: '#7c3f30aa',
  brow: '#2c161c', lip: '#b8483f', mouth: '#6d2526', tilt: 0.14, eyeH: 0.88, frown: 0.0016, smile: 1.2, mouthW: 1.12,
};
const HAIR = { hair: hex('#33202b'), deep: hex('#22141d'), tip: hex('#e2512f'), light: hex('#4a2a36') };
const WINE = hex('#5a1a2c'), WINE_DEEP = hex('#3a1220'), FLAME = hex('#c93a2b'), GOLD = hex('#e6ae4c'), BLACK = hex('#2a2229'), GEM = hex('#ff9a3c');

export const rig = new Rig();
rig.chain('pony', 'head', [[0, 1.725, -0.165], [0, 1.62, -0.225], [0, 1.47, -0.235], [0, 1.31, -0.225], [0, 1.13, -0.205]], { stiff: 1.0, drag: 0.15, gravity: 1.0, hair: true });
rig.skirt(10, [[0.12, 0.98, 0.095], [0.2, 0.82, 0.175], [0.25, 0.64, 0.225], [0.285, 0.44, 0.26]], { stiff: 1.9, drag: 0.26, gravity: 0.8 });
for (const s of [1, -1]) rig.chain(`sash${s}`, 'hips', [[-0.13 + s * 0.012, 1.0, 0.06], [-0.19 + s * 0.02, 0.84, 0.1], [-0.215 + s * 0.03, 0.66, 0.12]], { stiff: 0.9, drag: 0.2, gravity: 1.0 });

const KNOT = scalp(180, 52, 0.03);
function addHair(m) {
  wear.cap(m, HAIR);
  // Everything is combed back into the knot
  for (let k = 0; k < 26; k++) {
    const az = 44 + k * 272 / 25, a = Math.abs(az > 180 ? az - 360 : az), low = a < 62 ? 28 : lerp(26, -36, smooth(62, 130, a)), from = scalp(az, low, 0.008), dir = p => norm(sub(p, CROWN)), d0 = dir(from), d1 = dir(KNOT);
    const mid = t => { const d = norm(add(d0.map(v => v * (1 - t)), d1, t)), az2 = Math.atan2(d[0], d[2]) * 180 / Math.PI, el = Math.asin(d[1]) * 180 / Math.PI; return scalp(az2, el, 0.015 + 0.008 * t); };
    m.lock([from, mid(0.3), mid(0.62), mid(0.88), add(KNOT, [0, 0, 0.004])], { width: 0.024, thick: 0.34, root: k % 3 ? HAIR.hair : HAIR.light, tip: HAIR.hair, away: () => CROWN, n: 16, w: rigid, sharp: 7, blunt: 0.5 });
  }
  const w = p => { const h = smooth(1.69, 1.745, p[1]) * smooth(-0.26, -0.2, p[2]); return h > 0.99 ? [B.head, 1] : [B.head, h, ...rig.along('pony', p[1], 1 - h)]; };
  for (let k = 0; k < 24; k++) {
    const a = k * 2.4, r = Math.sqrt((k + 0.5) / 24), x = Math.sin(a) * r, z = Math.cos(a) * r, end = 1.08 + 0.2 * ((k * 0.618) % 1), wave = Math.sin(k * 1.7) * 0.014;
    m.lock([add(KNOT, [x * 0.012, z * 0.01, 0]), [x * 0.034, 1.765 + z * 0.012, -0.165 + z * 0.012], [x * 0.055, 1.69 + z * 0.01, -0.222 + z * 0.032], [x * 0.068 + wave, 1.54, -0.234 + z * 0.045], [x * 0.066 - wave, 1.36, -0.228 + z * 0.045], [x * 0.05 + wave * 1.6, lerp(1.36, end, 0.55), -0.22 + z * 0.035], [x * 0.03 - wave, end, -0.208 + z * 0.02]],
      { width: 0.023, thick: 0.5, root: k % 4 ? HAIR.hair : HAIR.light, tip: HAIR.tip, away: p => [0, p[1] > 1.7 ? 1.68 : p[1], p[1] > 1.7 ? -0.17 : -0.225], n: 24, w, sharp: 3 });
  }
  m.sheet({ nu: 18, closed: true, thick: 0.003, w: rigid, mat: MAT.METAL, vs: [0, 0.5, 1], color: GOLD, f: (u, v) => { const a = u * Math.PI * 2; return add(KNOT, [Math.sin(a) * 0.026, 0.008 + Math.cos(a) * 0.021 + v * 0.014, -0.004 - v * 0.02 + Math.cos(a) * 0.012]); } });
  // Two flames of gold at the knot
  for (const s of [1, -1]) for (const [l, up] of [[0.085, 0.8], [0.06, 0.25]]) m.lock([add(KNOT, [s * 0.02, 0.004, -0.006]), add(KNOT, [s * (0.025 + l * 0.5), l * up * 0.35, -0.012]), add(KNOT, [s * (0.02 + l * 0.85), l * up, -0.004])], { width: 0.0085, thick: 0.4, root: GOLD, tip: FLAME, away: () => KNOT, n: 9, mat: MAT.METAL, w: rigid });
  // One long sweep of hair over the right brow
  wear.fringe(m, { hair: HAIR.hair, light: HAIR.tip }, 24, [
    [40, 40, 58, 0, 0.015, 0.015], [30, 42, 40, 10, 0.012, 0.018],
    [8, 42, -10, 10, 0.017, 0.024], [-6, 42, -30, 2, 0.02, 0.027], [-20, 42, -46, -8, 0.021, 0.026], [-34, 42, -58, -18, 0.02, 0.022], [-50, 40, -68, -12, 0.018, 0.016], [-14, 46, -36, 6, 0.011, 0.031],
  ]);
  wear.sideLocks(m, HAIR, 1.45, 0.0145);
}

function addClothes(m) {
  wear.yoke(m, WINE, 0.012);
  const cut = { main: WINE, trim: GOLD, inner: WINE_DEEP };
  wear.blouse(m, BLACK, 1.02);
  wear.bodice(m, cut, t => 1.3 + 0.1 * smooth(20, 70, t), { panel: 0.035, off: 0.011 });
  for (let k = 0; k < 3; k++) wear.gem(m, wear.chest(0, 1.115 + k * 0.06, 0.013), [0.011, 0.0045, 0.0045], GOLD, p => [B.spine, 1 - smooth(1.1, 1.24, p[1]), B.chest, smooth(1.1, 1.24, p[1])], MAT.METAL);
  wear.collar(m, { main: WINE, trim: GOLD, inner: FLAME }, { gap: 0.3, top: 1.468, flare: 0.012 });
  wear.gem(m, wear.chest(0, 1.395, 0.014), [0.0095, 0.014, 0.0065], GEM, () => [B.chest, 1]);
  wear.belt(m, { main: FLAME, trim: GOLD }, { y: 1.03, tall: 0.062, off: 0.018, buckle: false });
  // The coat: split wide at the front, long at the back
  wear.skirt(m, rig, { main: WINE, trim: GOLD, inner: FLAME }, { hem: a => 0.57 - 0.17 * (0.5 - 0.5 * Math.cos(a)), flare: 0.175, off: 0.014, pleats: 9, fold: 0.07, open: 1.0, at: 0 });
  wear.skirt(m, rig, { main: BLACK, trim: WINE, inner: BLACK }, { hem: () => 0.79, flare: 0.06, off: 0.007, pleats: 14, fold: 0.04 });
  // Knotted sash on her right hip
  const knot = [-0.142, 1.03, 0.074];
  wear.gem(m, knot, [0.022, 0.02, 0.02], FLAME, () => [B.hips, 1], MAT.CLOTH, 0.006);
  for (const s of [1, -1]) m.sheet({
    nu: 4, vs: [0, 0.2, 0.4, 0.6, 0.8, 0.9, 0.901, 1], thick: 0.003, ref: [0, 0.8, 0], color: (u, v) => (v > 0.9 ? GOLD : FLAME), w: rig.hung(`sash${s}`),
    f: (u, v) => { const wide = lerp(0.012, 0.034, v), q = (u - 0.5) * 2; return [knot[0] - 0.012 - 0.075 * v + s * 0.02 * v + q * wide * 0.6, knot[1] - v * (s > 0 ? 0.36 : 0.29) - (v === 1 ? (1 - Math.abs(q)) * 0.03 : 0), knot[2] + 0.012 + 0.045 * v + q * wide * 0.7]; },
  });
  for (const s of [1, -1]) {
    // Pointed shoulders, bare upper arms, flared sleeves from the elbow
    wear.sleeve(m, s, { main: WINE, trim: GOLD, inner: FLAME }, { from: -0.045, to: 0.092, off: v => 0.005 + 0.019 * v ** 0.8, edge: 0.88 });
    wear.armband(m, s, { main: BLACK, trim: GOLD }, 0.19, 0.215);
    wear.sleeve(m, s, { main: WINE, trim: GOLD, inner: FLAME }, { from: 0.2, to: 0.44, off: v => 0.006 + 0.052 * v ** 2.2, wave: 0.1, waves: 7 });
    wear.tights(m, s, BLACK);
    wear.boot(m, s, { main: BLACK, trim: GOLD, cuff: FLAME, sole: WINE_DEEP }, { top: 0.6, dip: 0.035 });
    wear.legband(m, s, FLAME, 0.7, 0.682, 0.006);
  }
  addHands(m, hex(look.skin), MAT.SKIN);
  // Tongues of flame over the coat, gold on its hem and boots
  const over = { hem: a => 0.57 - 0.17 * (0.5 - 0.5 * Math.cos(a)), flare: 0.175, off: 0.014, pleats: 9, fold: 0.07 }, fine = { metal: GOLD, gem: GEM };
  wear.petals(m, rig, { main: FLAME, trim: GOLD, lining: WINE }, over, [[1.25, 0.26, 0.27], [1.85, 0.3, 0.34], [-1.85, 0.3, 0.34], [2.5, 0.3, 0.4], [-2.5, 0.3, 0.4], [Math.PI, 0.3, 0.46]], { sharp: 0.8, rim: 0.07 });
  wear.hemwork(m, rig, over, [0.85, -0.85, 1.55, -1.55, 2.3, -2.3, Math.PI], fine, { size: 0.03, at: 0.8 }); wear.chestwork(m, GOLD, { x: 0.045, y: 1.15 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: WINE }, { top: 0.5, low: 0.27, off: 0.012 }); wear.earring(m, s, GOLD, GEM, 0.036); }
}

export const sheath = { bone: 'chest', at: [0.02, 1.2, -0.185], dir: norm([-0.5, 0.86, -0.02]), front: [0, 0, -1] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
