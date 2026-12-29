// Yselle, the Frost Duellist: straight snow-white hair to the hips, a fur collar, an ice-blue coat dress long at the back.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, hex } from './sculpt.js';
import { B, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#f9e6df', blush: '#f0a9b4', eye: '#5b8fd6', eyeLight: '#d9f4ff', eyeDark: '#23376f', lash: '#5a6384', crease: '#b48a9caa',
  brow: '#9aa8c4', lip: '#dd8b9b', mouth: '#8d4a5e', tilt: 0.09, eyeH: 0.93, smile: 0.2, mouthW: 0.88,
};
const HAIR = { hair: hex('#dfe7f1'), deep: hex('#aebdd4'), tip: hex('#8fc3ee'), light: hex('#f4f8fc') };
const ICE = hex('#a9cfe8'), WHITE = hex('#eef2f6'), SHADE = hex('#c3d0df'), NAVY = hex('#2b3f6b'), SILVER = hex('#d2dce8'), FUR = hex('#f6f7f9'), GEM = hex('#9fe6ff');

export const rig = new Rig();
for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.062; rig.chain(`back${k}`, 'head', [[x, 1.53, -0.105], [x * 1.12, 1.38, -0.126], [x * 1.18, 1.21, -0.143], [x * 1.2, 1.03, -0.16], [x * 1.15, 0.86, -0.175]], { stiff: 0.9, drag: 0.18, gravity: 1.0, hair: true }); }
rig.frontHair();
rig.skirt(9, [[0.12, 0.98, 0.095], [0.2, 0.8, 0.2], [0.25, 0.58, 0.26], [0.29, 0.34, 0.3]], { stiff: 2.6, drag: 0.28, gravity: 0.8 });

function addHair(m) {
  wear.cap(m, HAIR); wear.volume(m, rig, HAIR, 1.0);
  wear.longHair(m, rig, HAIR, [[13, 178, 0.88, 0.01, 0.03], [16, 208, 0.93, 0.017, 0.026]], { curl: 0.35, wide: 1.0 });
  // Cut straight above the brows, with two blunt panels beside the face
  wear.fringe(m, { hair: HAIR.hair, light: HAIR.light }, 0, [-60, -48, -37, -26, -15, -4, 7, 18, 29, 40, 51, 62].map((a, i) => [a, 40, a * 1.06, Math.abs(a) > 52 ? -4 : 9 + (i % 2) * 2, 0.0165, 0.019 + (i % 2) * 0.005]));
  for (const s of [1, -1]) for (let k = 0; k < 4; k++) m.lock([scalp(s * (54 + k * 9), 56, 0.012), scalp(s * (68 + k * 8), 30, 0.016), scalp(s * (74 + k * 7), 0, 0.014), [s * (0.087 + k * 0.004), 1.51, 0.062 - k * 0.013], [s * (0.086 + k * 0.004), 1.44 - k * 0.004, 0.068 - k * 0.013]], { width: 0.0155, thick: 0.45, root: k % 2 ? HAIR.light : HAIR.hair, tip: HAIR.tip, away: p => [0, Math.min(p[1], CROWN[1]), 0], n: 18, w: rigid, sharp: 9, blunt: 0.8 });
  // A crown of ice above her left temple and thin braids that meet at the back
  for (const s of [1, -1]) wear.braid(m, { hair: HAIR.light, light: HAIR.tip }, (v, up, out) => scalp(s * lerp(66, 176, v), lerp(38, 26, v) + up, 0.025 + out), { turns: 7, wide: 3.2, fat: 3, round: 0.0055, nv: 54 });
  for (let k = 0; k < 7; k++) {
    const az = lerp(-46, 46, k / 6), at = scalp(az, 47 + 4 * Math.cos(az * Math.PI / 92), 0.029), out = norm(sub(at, CROWN)), tall = [0.02, 0.026, 0.036, 0.052, 0.036, 0.026, 0.02][k];
    m.lock([at, add(add(at, [0, 1, 0], tall * 0.5), out, 0.006), add(add(at, [0, 1, 0], tall), out, 0.004)], { width: 0.0085, thick: 0.6, root: SILVER, tip: GEM, away: () => CROWN, n: 7, blunt: 0.7, sharp: 1.6, mat: k % 2 ? MAT.GEM : MAT.METAL, w: rigid });
  }
  const star = scalp(180, 24, 0.036);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, d = [Math.sin(a), Math.cos(a), 0]; m.lock([star, add(star, d, 0.018), add(star, d, 0.04)], { width: 0.006, thick: 0.5, root: SILVER, tip: GEM, away: () => CROWN, n: 6, mat: MAT.METAL, w: rigid }); }
}

function addClothes(m) {
  wear.blouse(m, WHITE, 1.02);
  wear.bodice(m, { main: ICE, trim: SILVER, inner: WHITE }, t => 1.3 + 0.08 * smooth(16, 60, t), { panel: 0.04, seam: 0.009, off: 0.018 });
  wear.buttons(m, SILVER, 5, 1.08, 0.05);
  wear.collar(m, { main: NAVY, trim: SILVER, inner: WHITE }, { gap: 0.28, top: 1.464 });
  // A short cape of white wool with fur around the neck
  m.sheet({
    nu: 46, closed: true, thick: 0.004, lining: NAVY, w: p => { const o = smooth(0.1, 0.2, Math.abs(p[0])) * 0.45; return [B.chest, 1 - o, p[0] > 0 ? B.armL : B.armR, o]; }, vs: [0, 0.2, 0.4, 0.6, 0.8, 0.9, 0.9001, 1], color: (u, v) => (v > 0.9 ? SILVER : WHITE),
    f: (u, v) => { const a = u * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), y = lerp(1.43, 1.3 + 0.03 * Math.abs(x) + 0.035 * Math.max(0, z) ** 4, v); return [x * lerp(0.06, 0.206, v ** 0.62), y, z * lerp(0.058, z > 0 ? 0.146 : 0.134, v ** 0.55) - 0.012]; },
  });
  wear.fur(m, (u, r) => { const a = u * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); return [[x * 0.098, 1.412 + r * 0.022 - Math.max(0, z) * 0.012, z * 0.084 - 0.012], norm([x, 0.35 + r * 0.5, z])]; }, { color: SHADE, tip: FUR, count: 84, long: 0.034, w: p => [B.chest, 1] });
  const pin = [0, 1.372, 0.128];
  wear.gem(m, pin, [0.013, 0.013, 0.007], SILVER, () => [B.chest, 1], MAT.METAL); wear.gem(m, add(pin, [0, 0, 0.004]), [0.0085, 0.0085, 0.006], GEM, () => [B.chest, 1]);
  for (const s of [1, -1]) m.sheet({ nu: 4, vs: [0, 0.35, 0.7, 0.88, 0.8801, 1], thick: 0.002, ref: [0, 1.3, -0.1], w: () => [B.chest, 1], color: (u, v) => (v > 0.88 ? SILVER : NAVY), f: (u, v) => add(pin, [s * (0.006 + v * 0.03) + (u - 0.5) * lerp(0.01, 0.024, v), -v * 0.1 - (v === 1 ? Math.abs(u - 0.5) * 0.014 : 0), 0.006 * Math.sin(v * 3)]) });
  wear.belt(m, { main: NAVY, trim: SILVER }, { off: 0.027 });
  wear.skirt(m, rig, { main: WHITE, trim: ICE, inner: SHADE }, { hem: a => 0.74 + 0.08 * (0.5 - 0.5 * Math.cos(a)), flare: 0.095, off: 0.007, pleats: 22, fold: 0.05, open: 2.2, at: Math.PI });
  wear.skirt(m, rig, { main: ICE, trim: SILVER, inner: NAVY }, { hem: a => 0.7 - 0.36 * (0.5 - 0.5 * Math.cos(a)) ** 1.4, flare: 0.24, off: 0.022, pleats: 8, fold: 0.06, open: 0.9, at: 0, shade: v => ICE.map((c, k) => lerp(c, WHITE[k], 0.6 * v * v)) });
  for (const s of [1, -1]) {
    wear.sleeve(m, s, { main: WHITE, trim: SILVER, inner: SHADE }, { from: -0.045, to: 0.34, off: v => 0.007 + 0.014 * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.8, edge: 0.95 });
    wear.glove(m, s, { main: NAVY, trim: SILVER }, 0.32); wear.bracer(m, s, { main: ICE, trim: SILVER }, 0.335, 0.445);
    wear.tights(m, s, WHITE); wear.boot(m, s, { main: NAVY, trim: SILVER, cuff: ICE, sole: SILVER }, { top: 0.5 });
  }
  addHands(m, NAVY, MAT.LEATHER, 0.0012);
  // Panels like shards of ice, silver frost on coat and boots
  const over = { hem: a => 0.7 - 0.36 * (0.5 - 0.5 * Math.cos(a)) ** 1.4, flare: 0.24, off: 0.022, pleats: 8, fold: 0.06 }, fine = { metal: SILVER, gem: GEM };
  wear.petals(m, rig, { main: NAVY, trim: SILVER, lining: ICE }, over, [[0.95, 0.24, 0.22], [-0.95, 0.24, 0.22], [1.45, 0.22, 0.3], [-1.45, 0.22, 0.3], [2.75, 0.24, 0.42], [-2.75, 0.24, 0.42]], { sharp: 0.7, rim: 0.08 });
  wear.hemwork(m, rig, over, [1.2, -1.2, 1.9, -1.9, 2.5, -2.5, Math.PI], fine, { size: 0.032, at: 0.8 }); wear.chestwork(m, SILVER, { x: 0.05, y: 1.13, off: 0.024 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: ICE }, { top: 0.42, low: 0.2, off: 0.012 }); wear.earring(m, s, SILVER, GEM, 0.034); }
}

export const sheath = { bone: 'hips', at: [0.205, 1.0, 0.045], dir: norm([0.08, -0.62, -0.78]), front: [1, 0, 0] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
