// Odile, the Thunder Scholar: a wide witch's hat, pale curls that end in lilac, an aubergine gown sewn with stars.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, hex } from './sculpt.js';
import { B, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#f1d2bb', blush: '#e0857c', eye: '#3f9a8a', eyeLight: '#d6f7c8', eyeDark: '#143f45', lash: '#2b1c33', crease: '#a86a6caa',
  brow: '#a58b5e', lip: '#a93a5c', mouth: '#6d2440', tilt: 0.06, eyeH: 0.95, arch: 0.0018, smile: 1.6, mouthW: 1.08,
};
const HAIR = { hair: hex('#e6d3a4'), deep: hex('#b99d6c'), tip: hex('#b78be0'), light: hex('#f4e8c6') };
const AUBER = hex('#4a2458'), DEEP = hex('#2c1538'), LILAC = hex('#a07ac8'), GOLD = hex('#e6b850'), CREAM = hex('#f0e4d2'), BLACK = hex('#221a2a'), GEM = hex('#d9a8ff');

export const rig = new Rig();
rig.backHair(); rig.frontHair();
rig.skirt(9, [[0.12, 0.98, 0.095], [0.19, 0.78, 0.17], [0.235, 0.52, 0.22], [0.29, 0.2, 0.275]], { stiff: 1.8, drag: 0.3, gravity: 0.8 });

function addHair(m) {
  wear.cap(m, HAIR); wear.volume(m, rig, HAIR, 1.18);
  wear.longHair(m, rig, HAIR, [[11, 190, 1.12, 0.012, 0.033], [14, 224, 1.17, 0.022, 0.03]], { curl: 3.6, wide: 1.2 });
  wear.fringe(m, HAIR, -22, [
    [-58, 40, -72, -10, 0.019, 0.015], [-44, 40, -56, -3, 0.018, 0.02], [-30, 42, -36, 4, 0.016, 0.023],
    [-10, 42, 4, 6, 0.018, 0.025], [4, 42, 22, 1, 0.02, 0.027], [20, 42, 38, -4, 0.021, 0.026], [36, 42, 52, -8, 0.02, 0.022], [52, 40, 68, -14, 0.019, 0.018],
  ]);
  wear.sideLocks(m, HAIR, 1.45, 0.019);
}
// Lathe-turned hat with a wavy brim and a point that has given up halfway
function addHat(m) {
  const rows = [[0.262, 1.678], [0.255, 1.686], [0.2549, 1.6861], [0.19, 1.693], [0.126, 1.697], [0.119, 1.7], [0.117, 1.718], [0.116, 1.7181], [0.113, 1.748], [0.1125, 1.7481], [0.093, 1.79], [0.07, 1.835], [0.048, 1.876], [0.03, 1.908], [0.014, 1.93], [0.002, 1.938]], n = rows.length - 1;
  const place = (a, r, y) => {
    const h = y - 1.69, up = smooth(0.06, 0.25, h), bend = up * up, x = Math.sin(a) * r, z = Math.cos(a) * r * 1.08, wave = r > 0.13 ? smooth(0.13, 0.26, r) * (0.02 * Math.sin(a * 3 + 0.6) - 0.014 * Math.cos(a * 2) - 0.012) : 0, t = 0.13;
    const X = x + bend * 0.075, Y = h * (1 - 0.18 * bend) + wave, Z = z - bend * 0.075;
    return [X + 0.006, 1.688 + Y * Math.cos(t) + Z * Math.sin(t), Z * Math.cos(t) - Y * Math.sin(t) - 0.012];
  };
  m.sheet({ nu: 56, vs: rows.map((_, i) => i / n), closed: true, thick: 0.005, lining: LILAC, w: rigid, ref: [0, 1.6, 0], color: (u, v) => { const i = Math.round(v * n); return i <= 1 ? GOLD : i >= 6 && i <= 8 ? LILAC : AUBER; }, f: (u, v) => { const [r, y] = rows[Math.round(v * n)]; return place(u * Math.PI * 2, r, y); } });
  // Stars on the hat, a gold buckle, a ribbon and a drooping charm
  const star = (p, out, up, size) => { const x = norm([up[1] * out[2] - up[2] * out[1], up[2] * out[0] - up[0] * out[2], up[0] * out[1] - up[1] * out[0]]); for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4, d = add(up.map(v => v * Math.cos(a)), x, Math.sin(a)); m.lock([p, add(p, d, size * 0.5), add(p, d, size)], { width: size * 0.3, thick: 0.45, root: GOLD, tip: GOLD, away: q => sub(q, out), n: 5, blunt: 1, sharp: 1.2, mat: MAT.METAL, w: rigid }); } };
  for (const [a, r, y, s] of [[0.55, 0.098, 1.785, 0.013], [-0.5, 0.086, 1.81, 0.01], [1.5, 0.083, 1.812, 0.012], [-1.5, 0.095, 1.79, 0.012], [2.6, 0.09, 1.8, 0.012]]) star(place(a, r + 0.004, y), [Math.sin(a), 0.2, Math.cos(a)], [0, 1, -0.2], s);
  const front = place(0.5, 0.123, 1.732); star(front, norm([Math.sin(0.5), 0.1, Math.cos(0.5)]), [0, 1, 0], 0.026); wear.gem(m, front, [0.011, 0.011, 0.011], GEM, rigid);
  const tip = place(0, 0.004, 1.937); m.lock([tip, add(tip, [0.012, -0.02, -0.01]), add(tip, [0.014, -0.05, -0.012])], { width: 0.0025, thick: 1, root: GOLD, tip: GOLD, away: () => CROWN, n: 6, blunt: 1, sharp: 30, mat: MAT.METAL, w: rigid }); star(add(tip, [0.014, -0.062, -0.012]), [0, 0, 1], [0, 1, 0], 0.018);
}

function addClothes(m) {
  wear.yoke(m, AUBER, 0.012);
  wear.blouse(m, CREAM, 1.2);
  wear.bodice(m, { main: AUBER, trim: GOLD, inner: DEEP }, t => 1.265 + 0.03 * smooth(8, 40, t) + 0.09 * smooth(50, 120, t), { panel: 0.05, seam: 0.009, off: 0.011 });
  for (let k = 0; k < 4; k++) for (const s of [1, -1]) { const y = 1.085 + k * 0.042; m.lock([wear.chest(-0.026 * s, y, 0.016), wear.chest(0, y + 0.012, 0.019), wear.chest(0.026 * s, y + 0.024, 0.016)], { width: 0.0032, thick: 1, root: GOLD, tip: GOLD, away: p => [p[0], p[1], p[2] - 1], n: 6, blunt: 1, sharp: 40, mat: MAT.METAL, w: p => [B.spine, 1 - smooth(1.1, 1.24, p[1]), B.chest, smooth(1.1, 1.24, p[1])] }); }
  wear.collar(m, { main: DEEP, trim: GOLD, inner: LILAC }, { gap: 0.5, top: 1.47, flare: 0.016 });
  // A capelet of dark lace with pointed edges
  m.sheet({
    nu: 60, closed: true, thick: 0.004, lining: LILAC, w: p => { const o = smooth(0.1, 0.2, Math.abs(p[0])) * 0.45; return [B.chest, 1 - o, p[0] > 0 ? B.armL : B.armR, o]; }, vs: [0, 0.2, 0.4, 0.6, 0.8, 0.9, 0.9001, 1], color: (u, v) => (v > 0.9 ? GOLD : DEEP),
    f: (u, v) => { const a = u * Math.PI * 2, x = Math.sin(a), z = Math.cos(a), y = lerp(1.432, 1.325 + 0.03 * Math.abs(x) + 0.055 * Math.max(0, z) ** 5 - 0.016 * Math.abs(Math.cos(a * 6)) ** 0.7, v); return [x * lerp(0.06, 0.2, v ** 0.62), y, z * lerp(0.058, z > 0 ? 0.142 : 0.13, v ** 0.55) - 0.012]; },
  });
  const drop = [0, 1.398, 0.112];
  wear.gem(m, drop, [0.015, 0.018, 0.008], GOLD, () => [B.chest, 1], MAT.METAL); wear.gem(m, add(drop, [0, 0, 0.005]), [0.0098, 0.0125, 0.007], GEM, () => [B.chest, 1]);
  wear.belt(m, { main: BLACK, trim: GOLD }, { off: 0.018, tall: 0.05 });
  // Gown: lilac within, open over her left leg
  wear.skirt(m, rig, { main: LILAC, trim: CREAM, inner: LILAC }, { hem: a => 0.36 - 0.12 * (0.5 - 0.5 * Math.cos(a - 0.5)), flare: 0.13, off: 0.007, pleats: 20, fold: 0.06, shade: v => LILAC.map((c, k) => lerp(c, DEEP[k], 0.45 * v)) });
  wear.skirt(m, rig, { main: AUBER, trim: GOLD, inner: LILAC }, { hem: a => 0.2 + 0.014 * Math.cos(a * 7), flare: 0.215, off: 0.018, pleats: 14, fold: 0.06, open: 1.0, at: 0.5, shade: v => AUBER.map((c, k) => lerp(c, DEEP[k], v)) });
  // Chains over the hip with small charms
  for (const [a0, a1, sag] of [[-1.5, -0.1, 0.07], [-1.3, -0.25, 0.115]]) for (let k = 0; k <= 16; k++) { const t = k / 16, a = lerp(a0, a1, t), y = 1.012 - sag * Math.sin(t * Math.PI); wear.gem(m, [Math.sin(a) * (0.165 + sag * 0.35), y, Math.cos(a) * (0.125 + sag * 0.35)], Array(3).fill(k === 8 ? 0.0085 : 0.0042), k === 8 ? GEM : GOLD, () => [B.hips, 1], k === 8 ? MAT.GEM : MAT.METAL); }
  for (const s of [1, -1]) {
    wear.puff(m, s, { main: AUBER, inner: DEEP }, { size: 0.024, to: 0.12 }); wear.armband(m, s, { main: DEEP, trim: GOLD }, 0.112, 0.132);
    wear.glove(m, s, { main: BLACK, trim: GOLD }, 0.17); wear.armband(m, s, { main: LILAC, trim: GOLD }, 0.415, 0.442);
    wear.tights(m, s, BLACK); wear.shoe(m, s, { main: AUBER, sole: GOLD }); wear.legband(m, s, GOLD, 0.14, 0.122, 0.007, MAT.METAL); if (s > 0) wear.legband(m, s, LILAC, 0.665, 0.64, 0.006);
  }
  addHands(m, BLACK, MAT.LEATHER, 0.0012);
  // Night-dark panels and a border of gold scrolls
  const over = { hem: a => 0.2 + 0.014 * Math.cos(a * 7), flare: 0.215, off: 0.018, pleats: 14, fold: 0.06 }, fine = { metal: GOLD, gem: GEM };
  wear.petals(m, rig, { main: DEEP, trim: GOLD, lining: LILAC }, over, [[1.4, 0.32, 0.3], [2.2, 0.34, 0.42], [-2.2, 0.34, 0.42], [-1.4, 0.32, 0.3], [Math.PI, 0.3, 0.5]], { sharp: 0.9, rim: 0.06 });
  wear.hemwork(m, rig, over, [-0.25, -0.9, 1.3, -1.55, 2.0, -2.2, 2.7, -2.85], fine, { size: 0.036, at: 0.79 }); wear.chestwork(m, GOLD, { x: 0.05, y: 1.14 });
  for (const s of [1, -1]) wear.earring(m, s, GOLD, GEM, 0.034);
}

export const sheath = { bone: 'hips', at: [0.215, 0.92, -0.02], dir: norm([0.12, 1, -0.05]), front: norm([1, 0, 0.15]) };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addHat(m); addClothes(m);
  return m.finish();
}
