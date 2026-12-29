// Maren, the Tide Keeper: deep blue hair that pales to sea foam, a long white gown with bell sleeves.
import { add, lerp, norm, scale, smooth, sub } from './math.js';
import { MAT, Sculpt, hex } from './sculpt.js';
import { B, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#f7ddd0', blush: '#f3a0a4', eye: '#3a6fd0', eyeLight: '#a6ecf7', eyeDark: '#16285f', lash: '#1d2348', crease: '#a8708aaa',
  brow: '#33508c', lip: '#e58a94', mouth: '#97485c', tilt: -0.05, eyeH: 1.05, smile: 0.9, mouthW: 0.92,
};
const HAIR = { hair: hex('#35589c'), deep: hex('#243d78'), tip: hex('#a9ecec'), light: hex('#4a75b8') };
const WHITE = hex('#e9e9ea'), SHADE = hex('#c5cfdd'), NAVY = hex('#2a3f78'), AQUA = hex('#63c0cc'), SILVER = hex('#cfd9e6'), PEARL = hex('#f4efee'), GEM = hex('#66e4ff');

export const rig = new Rig();
for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.062; rig.chain(`back${k}`, 'head', [[x, 1.53, -0.105], [x * 1.15, 1.38, -0.128], [x * 1.25, 1.21, -0.145], [x * 1.3, 1.03, -0.165], [x * 1.3, 0.83, -0.19]], { stiff: 0.8, drag: 0.18, gravity: 0.85, hair: true }); }
rig.frontHair();
rig.skirt(9, [[0.12, 0.98, 0.095], [0.2, 0.76, 0.18], [0.25, 0.5, 0.235], [0.3, 0.2, 0.285]], { stiff: 1.7, drag: 0.3, gravity: 0.8 });

function addHair(m) {
  wear.cap(m, HAIR); wear.volume(m, rig, HAIR, 0.98);
  wear.longHair(m, rig, HAIR, [[12, 178, 0.86, 0.01, 0.03], [15, 210, 0.92, 0.018, 0.026]], { curl: 2.3, wide: 1.06 });
  // A straight fringe
  wear.fringe(m, { hair: HAIR.hair, light: HAIR.light }, 0, [-58, -45, -33, -21, -10, 1, 12, 23, 35, 47, 60].map((a, i) => [a, 40, a * 1.12, Math.abs(a) > 50 ? -10 : 6 + (i % 2) * 3 - Math.abs(a) * 0.08, 0.0165, 0.018 + (i % 2) * 0.006]));
  wear.faceLocks(m, rig, HAIR);
  // A thin braid over each temple, strings of pearls and a shell
  for (const s of [1, -1]) wear.braid(m, { hair: HAIR.light, light: HAIR.tip }, (v, up, out) => scalp(s * lerp(58, 178, v), lerp(34, 30, v) + up, 0.026 + out), { turns: 7, wide: 3.2, fat: 3, round: 0.0055, nv: 60 });
  for (let k = 0; k < 15; k++) { const az = lerp(-52, 52, k / 14); wear.gem(m, scalp(az, 43 + 6 * Math.cos(az * Math.PI / 104), 0.03), Array(3).fill(k === 7 ? 0.0085 : 0.0052), k === 7 ? GEM : PEARL, rigid, k === 7 ? MAT.GEM : MAT.METAL); }
  for (const s of [1, -1]) {
    const at = scalp(s * 74, 24, 0.034), out = norm(sub(at, CROWN)), up = norm([0, 1, -0.25]), e = norm([up[1] * out[2] - up[2] * out[1], up[2] * out[0] - up[0] * out[2], up[0] * out[1] - up[1] * out[0]]);
    for (let k = -2; k <= 2; k++) { const d = add(scale(up, -Math.cos(k * 0.42)), e, Math.sin(k * 0.42)); m.lock([at, add(add(at, d, 0.018), out, 0.006), add(at, d, 0.037)], { width: 0.0085, thick: 0.5, root: AQUA, tip: PEARL, away: () => CROWN, n: 8, blunt: 0.3, sharp: 6, mat: MAT.METAL, w: rigid }); }
    wear.gem(m, add(at, out, 0.006), [0.007, 0.007, 0.007], PEARL, rigid, MAT.METAL);
  }
}

function addClothes(m) {
  wear.blouse(m, WHITE, 1.02);
  wear.bodice(m, { main: NAVY, trim: SILVER, inner: WHITE }, t => 1.225 + 0.035 * smooth(10, 45, t) - 0.03 * smooth(50, 100, t) + 0.1 * smooth(110, 160, t), { panel: 0.03, seam: 0.009 });
  wear.collar(m, { main: WHITE, trim: SILVER, inner: SHADE }, { gap: 0.2, top: 1.462, flare: 0.004 });
  // Layered shawl over the chest, a drop of water at the throat
  m.sheet({
    nu: 44, closed: true, thick: 0.004, lining: SHADE, w: p => { const o = smooth(0.1, 0.2, Math.abs(p[0])) * 0.45; return [B.chest, 1 - o, p[0] > 0 ? B.armL : B.armR, o]; }, vs: [0, 0.2, 0.4, 0.6, 0.8, 0.88, 0.8801, 1], color: (u, v) => (v > 0.88 ? SILVER : AQUA),
    f: (u, v) => { const a = u * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), y = lerp(1.432, 1.318 + 0.04 * Math.abs(x) - 0.05 * Math.max(0, z) ** 3 + 0.007 * Math.cos(a * 16), v); return [x * lerp(0.058, 0.198, v ** 0.62), y, z * lerp(0.056, z > 0 ? 0.142 : 0.128, v ** 0.55) - 0.012]; },
  });
  const drop = [0, 1.392, 0.108];
  wear.gem(m, drop, [0.0125, 0.0165, 0.007], SILVER, () => [B.chest, 1], MAT.METAL); wear.gem(m, add(drop, [0, 0, 0.004]), [0.008, 0.012, 0.007], GEM, () => [B.chest, 1]);
  wear.belt(m, { main: AQUA, trim: SILVER }, { y: 1.03, tall: 0.046, off: 0.016, buckle: false });
  wear.gem(m, [0, 1.03, wear.chest(0, 1.03, 0.02)[2]], [0.017, 0.017, 0.007], PEARL, () => [B.hips, 1], MAT.METAL);
  // Gown: foam underneath, white above and open at the front
  wear.skirt(m, rig, { main: AQUA, trim: WHITE, inner: SHADE }, { hem: a => 0.17 + 0.012 * Math.cos(a * 9), flare: 0.19, off: 0.008, pleats: 18, fold: 0.06, shade: v => AQUA.map((c, k) => lerp(c, WHITE[k], 0.5 * (1 - v))) });
  wear.skirt(m, rig, { main: WHITE, trim: SILVER, inner: NAVY }, { hem: a => 0.34 - 0.13 * (0.5 - 0.5 * Math.cos(a)) + 0.012 * Math.cos(a * 8), flare: 0.215, off: 0.014, pleats: 16, fold: 0.06, open: 0.75, at: 0 });
  for (const s of [1, -1]) {
    wear.puff(m, s, { main: WHITE, inner: SHADE }, { size: 0.016, to: 0.13 });
    wear.armband(m, s, { main: AQUA, trim: SILVER }, 0.122, 0.142);
    wear.sleeve(m, s, { main: WHITE, trim: AQUA, inner: AQUA }, { from: 0.14, to: 0.455, off: v => 0.005 + 0.072 * v ** 2.1, wave: 0.13, waves: 8, edge: 0.94 });
    wear.tights(m, s, WHITE); wear.shoe(m, s, { main: NAVY, sole: SILVER }); wear.legband(m, s, SILVER, 0.135, 0.118, 0.007, MAT.METAL);
  }
  addHands(m, hex(look.skin), MAT.SKIN);
  // Waves of thin cloth from the waist, silver foam above the hem
  const over = { hem: a => 0.34 - 0.13 * (0.5 - 0.5 * Math.cos(a)) + 0.012 * Math.cos(a * 8), flare: 0.215, off: 0.014, pleats: 16, fold: 0.06 }, fine = { metal: SILVER, gem: GEM };
  wear.petals(m, rig, { main: AQUA, trim: SILVER, lining: WHITE }, over, [[0.85, 0.36, 0.3], [-0.85, 0.36, 0.3], [1.6, 0.36, 0.38], [-1.6, 0.36, 0.38], [2.4, 0.36, 0.32], [-2.4, 0.36, 0.32], [Math.PI, 0.32, 0.4]], { sharp: 1.4, rim: 0.06 });
  wear.hemwork(m, rig, over, [0.6, -0.6, 1.25, -1.25, 1.95, -1.95, 2.7, -2.7], { metal: AQUA, gem: GEM }, { size: 0.034, at: 0.76 }); wear.chestwork(m, SILVER, { x: 0.036, y: 1.12 });
  for (const s of [1, -1]) wear.earring(m, s, SILVER, fine.gem, 0.026);
}

export const sheath = { bone: 'hips', at: [-0.2, 0.93, 0.0], dir: norm([-0.12, 1, -0.05]), front: norm([-1, 0, 0.15]) };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
