// Nerys, the Moonlit Archer: a sharp teal bob with one thin tail, gold on dark skin, a midnight coat slit to the hip.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, cone, hex } from './sculpt.js';
import { B, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#8a5638', blush: '#a8483c', eye: '#2fa7b8', eyeLight: '#c4fff4', eyeDark: '#0f3a52', lash: '#140f1c', crease: '#4e2c22aa',
  brow: '#17252e', lip: '#93423e', mouth: '#4e1e22', tilt: 0.13, eyeH: 0.84, smile: 0.3, mouthW: 1.08,
};
const HAIR = { hair: hex('#1f4a57'), deep: hex('#122c38'), tip: hex('#5fd8d0'), light: hex('#2c6673') };
const NIGHT = hex('#1d2c4c'), DEEP = hex('#121b33'), SEA = hex('#2b7f94'), PEARL = hex('#e6ebee'), GOLD = hex('#e9bf60'), GEM = hex('#66e4ff'), BLACK = hex('#1a1d29');

export const rig = new Rig();
rig.chain('tail', 'head', [[0, 1.52, -0.115], [0, 1.37, -0.16], [0, 1.19, -0.19], [0, 1.0, -0.2], [0, 0.82, -0.2]], { stiff: 0.9, drag: 0.16, gravity: 0.95, hair: true });
rig.skirt(9, [[0.12, 0.98, 0.095], [0.18, 0.78, 0.16], [0.215, 0.54, 0.2], [0.245, 0.28, 0.235]], { stiff: 1.9, drag: 0.26, gravity: 0.85 });
rig.cape([[0.135, 1.36, 0.1], [0.185, 1.21, 0.15], [0.2, 1.05, 0.175]], { stiff: 1.6, drag: 0.22, gravity: 0.8, hair: true });

function addHair(m) {
  wear.cap(m, HAIR);
  wear.shortHair(m, HAIR, { spread: 246, low: 1.5, flick: -0.014, count: 17, width: 0.027, ragged: 0.008 });
  // Longer in front than behind, longest on her right
  for (const [s, low] of [[1, 1.485], [-1, 1.42]]) for (let k = 0; k < 4; k++) {
    const az = s * (58 + k * 13), y = lerp(low, 1.49, k / 4);
    m.lock([scalp(s * (30 + k * 12), 62, 0.012), scalp(az, 32, 0.018), scalp(s * (74 + k * 8), 2, 0.015), [s * (0.09 + k * 0.004), lerp(1.55, y, 0.6), 0.064 - k * 0.018], [s * (0.074 + k * 0.007), y, 0.078 - k * 0.019]], { width: 0.0205, thick: 0.44, root: k % 2 ? HAIR.light : HAIR.hair, tip: HAIR.tip, away: p => [0, Math.min(p[1], CROWN[1]), 0], n: 20, w: rigid, sharp: 5, blunt: 0.6 });
  }
  wear.fringe(m, HAIR, 26, [
    [50, 40, 62, -8, 0.017, 0.016], [38, 42, 46, 4, 0.014, 0.02],
    [16, 42, -2, 8, 0.019, 0.024], [2, 42, -18, 3, 0.021, 0.027], [-12, 42, -34, -3, 0.022, 0.027], [-28, 42, -48, -10, 0.021, 0.024], [-44, 40, -62, -18, 0.019, 0.02], [22, 47, 6, 13, 0.01, 0.031],
  ]);
  const knot = scalp(180, -14, 0.02);
  wear.tail(m, rig, 'tail', HAIR, knot, { count: 12, fat: 0.026, end: 0.83, ragged: 0.12, wave: 0.01, width: 0.0165, lift: 0.012 });
  for (const y of [1.44, 1.3, 1.16]) wear.gem(m, [0, y, lerp(-0.14, -0.193, smooth(1.44, 1.18, y))], [0.029, 0.009, 0.027], GOLD, p => rig.along('tail', p[1]), MAT.METAL, 0.005);
  // A chain over the brow with a drop of water, a crescent on her right
  for (let k = 0; k < 17; k++) { const az = lerp(-62, 62, k / 16), q = k === 8; wear.gem(m, scalp(az, 34 - 13 * Math.cos(az * Math.PI / 124) ** 2 + (Math.abs(az) > 40 ? 5 : 0), q ? 0.03 : 0.032), Array(3).fill(q ? 0.009 : 0.0042), q ? GEM : GOLD, rigid, q ? MAT.GEM : MAT.METAL); }
  const at = scalp(-78, 30, 0.037); for (let k = 0; k < 9; k++) { const a = lerp(-2.2, 2.2, k / 8); wear.gem(m, add(at, [-0.004, Math.cos(a) * 0.024, Math.sin(a) * 0.024]), Array(3).fill(0.0075 - Math.abs(k - 4) * 0.001), GOLD, rigid, MAT.METAL); }
  for (const s of [1, -1]) { m.lock([[s * 0.088, 1.567, 0.004], [s * 0.092, 1.545, 0.006], [s * 0.092, 1.522, 0.006]], { width: 0.0055, thick: 0.6, root: GOLD, tip: GEM, away: () => CROWN, n: 6, blunt: 0.4, sharp: 9, mat: MAT.METAL, w: rigid }); }
}

function addClothes(m) {
  wear.yoke(m, NIGHT, 0.019);
  wear.blouse(m, BLACK, 1.02);
  wear.bodice(m, { main: NIGHT, trim: GOLD, inner: SEA }, t => 1.25 + 0.15 * smooth(4, 66, t), { panel: 0.018, seam: 0.008, off: 0.018 });
  wear.collar(m, { main: NIGHT, trim: GOLD, inner: SEA }, { gap: 0.22, top: 1.474, flare: 0.002 });
  const pin = wear.chest(0, 1.372, 0.02);
  wear.gem(m, pin, [0.011, 0.018, 0.007], GOLD, () => [B.chest, 1], MAT.METAL); wear.gem(m, add(pin, [0, 0, 0.004]), [0.0072, 0.0128, 0.006], GEM, () => [B.chest, 1]);
  for (const s of [1, -1]) for (let k = 0; k < 9; k++) { const t = k / 8; wear.gem(m, wear.chest(s * lerp(0.012, 0.098, t), 1.366 - 0.028 * Math.sin(t * Math.PI) + 0.02 * t, 0.023), Array(3).fill(0.0042), GOLD, () => [B.chest, 1], MAT.METAL); }
  // Short mantle over the shoulders, pearl grey with a gold edge
  wear.cape(m, rig, { main: SEA, trim: GOLD, lining: PEARL }, { low: 1.02, dip: 0.1, wide: [1.95, 1.5], reach: [0.2, 0.19] });
  wear.belt(m, { main: BLACK, trim: GOLD }, { y: 1.03, tall: 0.036, off: 0.029 });
  // Two long panels, open on both sides
  wear.skirt(m, rig, { main: BLACK, trim: SEA, inner: BLACK }, { hem: () => 0.82, flare: 0.045, off: 0.006, pleats: 12, fold: 0.02 });
  wear.skirt(m, rig, { main: NIGHT, trim: GOLD, inner: SEA }, { hem: a => 0.3 + 0.05 * Math.cos(a * 2), flare: 0.21, off: 0.022, pleats: 5, fold: 0.04, open: Math.PI * 1.05, at: Math.PI, shade: v => NIGHT.map((c, k) => lerp(c, SEA[k], v ** 2 * 0.8)) });
  wear.skirt(m, rig, { main: NIGHT, trim: GOLD, inner: SEA }, { hem: a => 0.24 + 0.05 * Math.cos(a * 2), flare: 0.19, off: 0.02, pleats: 5, fold: 0.05, open: Math.PI * 1.02, at: 0, shade: v => NIGHT.map((c, k) => lerp(c, SEA[k], v ** 2 * 0.8)) });
  for (const s of [1, -1]) {
    wear.sleeve(m, s, { main: NIGHT, trim: GOLD, inner: SEA }, { from: -0.045, to: 0.1, off: v => 0.008 + 0.004 * v, edge: 0.88 });
    wear.armband(m, s, { main: GOLD, trim: GOLD }, 0.15, 0.16); wear.armband(m, s, { main: GOLD, trim: GOLD }, 0.172, 0.179);
    wear.glove(m, s, { main: BLACK, trim: GOLD }, 0.2);
    if (s > 0) wear.bracer(m, s, { main: SEA, trim: GOLD }, 0.3, 0.45);
    wear.tights(m, s, BLACK); wear.boot(m, s, { main: NIGHT, trim: GOLD, cuff: SEA, sole: BLACK }, { top: 0.62, dip: 0.05 }); wear.legband(m, s, GOLD, 0.705, 0.69, 0.005, MAT.METAL);
  }
  addHands(m, BLACK, MAT.LEATHER, 0.0012);
  // A flat quiver against the thigh
  const a = [-0.2, 0.98, -0.06], b = [-0.23, 0.7, -0.14], d = norm(sub(a, b)), w = () => [B.hips, 1];
  m.solid(p => cone([p[0] * 1.4 + 0.08, p[1], p[2]], [a[0] * 1.4 + 0.08, a[1], a[2]], [b[0] * 1.4 + 0.08, b[1], b[2]], 0.038, 0.03), [-0.27, 0.65, -0.2], [-0.15, 1.04, 0], 0.0085, { color: p => (p[1] > 0.965 || p[1] < 0.7 ? GOLD : NIGHT), mat: MAT.LEATHER, w });
  for (let k = 0; k < 5; k++) { const o = add(a, [0, 0, (k - 2) * 0.012]); m.lock([o, add(o, d, 0.07), add(o, d, 0.13)], { width: 0.008, thick: 0.35, root: BLACK, tip: k % 2 ? PEARL : HAIR.tip, away: () => [0, 0.9, -0.1], n: 6, blunt: 0.3, sharp: 9, mat: MAT.CLOTH, w }); }
  // Moonlit panels at the hips and a tide line of gold
  const over = { hem: a => 0.3 + 0.05 * Math.cos(a * 2), flare: 0.21, off: 0.022, pleats: 5, fold: 0.04 }, fine = { metal: GOLD, gem: GEM };
  wear.petals(m, rig, { main: SEA, trim: GOLD, lining: NIGHT }, over, [[0.55, 0.26, 0.26], [-0.55, 0.26, 0.26], [0, 0.24, 0.38], [1.15, 0.24, 0.32], [-1.15, 0.24, 0.32]], { sharp: 0.8, rim: 0.07 });
  wear.hemwork(m, rig, over, [0, 0.62, -0.62, 1.2, -1.2], fine, { size: 0.036, at: 0.78 }); wear.chestwork(m, GOLD, { x: 0.034, y: 1.13, off: 0.024 });
  for (const s of [1, -1]) wear.greave(m, s, { ...fine, main: SEA }, { top: 0.52, low: 0.26, off: 0.012 });
}

export const sheath = { bone: 'chest', at: [0.0, 1.17, -0.235], dir: norm([0.5, 0.86, 0]), front: [0, 0, -1] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
