// Fenna, the Thornwood Ranger: short honey hair with one long braid, freckles, a moss cloak and leather.
import { add, lerp, norm, scale, smooth, sub } from './math.js';
import { MAT, Sculpt, cone, hex } from './sculpt.js';
import { B, W, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#e6b08a', blush: '#df7a5e', eye: '#7d8f2e', eyeLight: '#e4e08a', eyeDark: '#37330f', lash: '#3f2614', crease: '#a05f40aa',
  brow: '#94652a', lip: '#cf6f5c', mouth: '#84382f', tilt: -0.03, eyeH: 1.05, smile: 1.6, mouthW: 1.12, arch: 0.001, freckles: '#a85f3c',
};
const HAIR = { hair: hex('#cf9c44'), deep: hex('#9a6c2c'), tip: hex('#f0d68a'), light: hex('#e0b65c') };
const MOSS = hex('#55703a'), MOSS_DEEP = hex('#394d2a'), CREAM = hex('#e6d9bd'), LEATHER = hex('#8a5a36'), DARK = hex('#4c3324'), BRASS = hex('#d3a24a'), LEAF = hex('#86b04a'), BARK = hex('#5b4632'), GEM = hex('#b8f05a');

export const rig = new Rig();
rig.chain('braid', 'head', [[0.082, 1.52, 0.04], [0.098, 1.43, 0.07], [0.1, 1.33, 0.112], [0.096, 1.22, 0.125], [0.094, 1.1, 0.12]], { stiff: 1.2, drag: 0.2, gravity: 1.0, hair: true });
rig.skirt(10, [[0.12, 0.98, 0.095], [0.175, 0.87, 0.15], [0.215, 0.74, 0.195]], { stiff: 3.6, drag: 0.3, gravity: 0.6 });
const CAPE = 4;
for (let k = 0; k < CAPE; k++) { const a = lerp(-1.15, 1.15, k / (CAPE - 1)), x = Math.sin(a), z = -Math.cos(a); rig.chain(`cape${k}`, 'chest', [[x * 0.135, 1.36, z * 0.1 - 0.02], [x * 0.19, 1.16, z * 0.16 - 0.03], [x * 0.215, 0.95, z * 0.2 - 0.03], [x * 0.225, 0.72, z * 0.225 - 0.03]], { stiff: 1.0, drag: 0.2, gravity: 0.9, hair: true }); }

function addHair(m) {
  wear.cap(m, HAIR);
  wear.shortHair(m, HAIR, { spread: 236, low: 1.49, flick: 0.02, count: 15, width: 0.027, ragged: 0.045 });
  wear.fringe(m, HAIR, -14, [
    [-52, 40, -66, -6, 0.018, 0.017], [-38, 40, -50, 1, 0.017, 0.021], [-24, 42, -32, 7, 0.015, 0.024],
    [-4, 42, 4, 9, 0.016, 0.025], [8, 42, 18, 5, 0.017, 0.026], [22, 42, 33, 3, 0.018, 0.024], [38, 40, 49, -1, 0.018, 0.02], [54, 40, 67, -10, 0.018, 0.016], [-14, 48, -18, 14, 0.009, 0.03], [14, 46, 10, 12, 0.01, 0.03],
  ]);
  // One short lock on her right, the long braid on her left
  m.lock([scalp(-50, 58, 0.012), scalp(-74, 32, 0.016), scalp(-79, 2, 0.014), [-0.093, 1.52, 0.05], [-0.082, 1.455, 0.064]], { width: 0.017, thick: 0.46, root: HAIR.hair, tip: HAIR.tip, away: p => [0, Math.min(p[1], CROWN[1]), 0], n: 18, w: rigid, sharp: 2.8 });
  const w = p => { const h = smooth(1.46, 1.55, p[1]); return [B.head, h, ...rig.along('braid', p[1], 1 - h)]; }, line = v => { const y = lerp(1.6, 1.11, v), out = smooth(1.6, 1.46, y); return [lerp(0.09, 0.1, out), y, lerp(0.035, 0.12, smooth(1.56, 1.28, y))]; };
  m.lock([scalp(44, 62, 0.012), scalp(70, 38, 0.017), scalp(79, 8, 0.016), line(0.06)], { width: 0.02, thick: 0.5, root: HAIR.light, tip: HAIR.hair, away: () => CROWN, n: 14, w: rigid, sharp: 8 });
  wear.braid(m, HAIR, (v, up, out) => add(line(v), [up * 0.0011 + out * 0.4, 0, out * 1.5]), { turns: 6.5, wide: 9, fat: 9.5, deep: 0.006, round: 0.0085, w, taper: v => 1 - 0.35 * v });
  const end = line(1), we = p => rig.along('braid', p[1]);
  wear.gem(m, end, [0.013, 0.01, 0.013], MOSS, we, MAT.CLOTH, 0.004);
  for (let k = 0; k < 6; k++) { const a = k * 1.05; m.lock([end, add(end, [Math.sin(a) * 0.012, -0.03, Math.cos(a) * 0.012]), add(end, [Math.sin(a) * 0.006, -0.075, Math.cos(a) * 0.006])], { width: 0.009, thick: 0.6, root: HAIR.hair, tip: HAIR.tip, away: p => [end[0], p[1], end[2]], n: 8, w: we }); }
  // A wreath of leaves
  for (let k = 0; k < 15; k++) {
    const az = lerp(-104, 104, k / 14), at = scalp(az, 40 - 12 * smooth(30, 110, Math.abs(az)), 0.03), s = k < 7 ? -1 : 1, out = norm(sub(at, CROWN)), along = norm(sub(scalp(az + s * 12, 36, 0.03), at));
    if (k !== 7) m.lock([at, add(add(at, along, 0.018), out, 0.008), add(add(at, along, 0.04), [0, 1, 0], k % 2 ? 0.01 : -0.008)], { width: 0.0095, thick: 0.22, root: k % 3 ? LEAF : MOSS, tip: LEAF, away: () => CROWN, n: 8, blunt: 0.2, mat: MAT.CLOTH, w: rigid });
    else wear.gem(m, at, [0.008, 0.0095, 0.006], GEM, rigid);
  }
}

function addClothes(m) {
  wear.blouse(m, CREAM, 1.02);
  wear.bodice(m, { main: LEATHER, trim: DARK, inner: CREAM }, t => 1.255 + 0.05 * smooth(20, 60, t) - 0.04 * smooth(60, 95, t) + 0.09 * smooth(100, 150, t), { panel: 0.02, seam: 0.01 });
  // Laces across the front
  for (let k = 0; k < 5; k++) for (const s of [1, -1]) { const y = 1.085 + k * 0.034, a = wear.chest(-0.02 * s, y, 0.013), b = wear.chest(0.02 * s, y + 0.026, 0.013); m.solid(p => cone(p, a, b, 0.0024, 0.0024), [-0.028, y - 0.008, Math.min(a[2], b[2]) - 0.008], [0.028, y + 0.034, Math.max(a[2], b[2]) + 0.008], 0.0022, { color: DARK, mat: MAT.LEATHER, w: W.torso }); }
  wear.belt(m, { main: DARK, trim: BRASS }, { y: 1.026, tall: 0.042 });
  const leafy = y => a => y - 0.045 * Math.abs(Math.sin(a * 5)) ** 0.7;
  wear.skirt(m, rig, { main: MOSS_DEEP, trim: MOSS_DEEP, inner: MOSS_DEEP }, { hem: a => leafy(0.755)(a + 0.31), flare: 0.095, off: 0.008, pleats: 10, fold: 0.05 });
  wear.skirt(m, rig, { main: MOSS, trim: LEAF, inner: MOSS_DEEP }, { hem: leafy(0.795), flare: 0.11, off: 0.012, pleats: 10, fold: 0.05 });
  // Cloak on both shoulders and the hood lying behind the neck
  const cape = p => {
    const h = smooth(1.3, 1.38, p[1]), a = Math.atan2(p[0], -(p[2] + 0.03)), x = Math.max(0, Math.min(CAPE - 1.001, (a + 1.15) / 2.3 * (CAPE - 1))), i = Math.floor(x), t = x - i;
    if (h > 0.99) return [B.chest, 1];
    const [near, far, share] = t > 0.5 ? [i + 1, i, t] : [i, i + 1, 1 - t], A = rig.along(`cape${near}`, p[1], (1 - h) * share);
    return h > 0 ? [B.chest, h, A[0], 1 - h] : [...A, ...rig.along(`cape${far}`, p[1], (1 - h) * (1 - share))];
  };
  m.sheet({
    us: [0, 0.03, 0.0301, 0.1, 0.18, 0.26, 0.34, 0.42, 0.5, 0.58, 0.66, 0.74, 0.82, 0.9, 0.9699, 0.97, 1], vs: [0, 0.06, 0.12, 0.2, 0.28, 0.36, 0.44, 0.52, 0.6, 0.68, 0.76, 0.84, 0.92, 0.96, 0.9601, 1], thick: 0.005, lining: MOSS_DEEP, ref: [0, 1.1, 0.1], w: cape,
    color: (u, v) => (u <= 0.03 || u >= 0.97 || v > 0.96 ? BRASS : MOSS),
    f: (u, v) => {
      const a = lerp(-1, 1, u) * lerp(2.1, 1.42, smooth(0, 0.35, v)), y = lerp(1.437, 0.72 + 0.05 * Math.abs(u * 2 - 1), v), x = Math.sin(a), z = -Math.cos(a), top = smooth(0.13, 0, v), fold = 1 + 0.06 * smooth(0.2, 1, v) * Math.cos(u * Math.PI * 12);
      return [x * lerp(lerp(0.17, 0.235, v), 0.075, top) * fold, y, z * lerp(lerp(0.128, 0.24, v), 0.07, top) * fold - 0.025];
    },
  });
  m.sheet({
    nu: 26, nv: 10, closed: true, w: p => [B.chest, 1 - 0.4 * smooth(1.42, 1.5, p[1]), B.neck, 0.4 * smooth(1.42, 1.5, p[1])], ref: undefined, color: (u, v) => (Math.abs(v - 0.5) < 0.06 ? BRASS : MOSS), thick: 0,
    f: (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, back = 0.5 - 0.5 * Math.cos(a), r = 0.017 + 0.031 * back ** 1.5, R = 0.074 + 0.02 * back; return [Math.sin(a) * (R + Math.cos(b) * r), 1.428 + back * 0.018 + Math.sin(b) * r * 1.05, Math.cos(a) * (R + Math.cos(b) * r) - 0.018 - back * 0.012]; },
  });
  const pin = [0, 1.41, 0.09];
  wear.gem(m, pin, [0.015, 0.015, 0.008], BRASS, () => [B.chest, 1], MAT.METAL); wear.gem(m, add(pin, [0, 0, 0.005]), [0.0085, 0.0085, 0.0065], GEM, () => [B.chest, 1]);
  for (const s of [1, -1]) {
    wear.sleeve(m, s, { main: CREAM, trim: LEATHER, inner: CREAM }, { from: -0.045, to: 0.245, off: v => 0.006 + 0.017 * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.8, edge: 0.92 });
    wear.glove(m, s, { main: DARK, trim: BRASS }, 0.3); wear.bracer(m, s, { main: LEATHER, trim: BRASS }, 0.315, 0.448);
    wear.tights(m, s, BARK); wear.boot(m, s, { main: LEATHER, trim: BRASS, cuff: MOSS, sole: DARK }, { top: 0.4 });
    wear.legband(m, s, DARK, 0.655, 0.63, 0.006);
  }
  addHands(m, DARK, MAT.LEATHER, 0.0012);
  // Quiver low on her back
  const a = [-0.16, 1.06, -0.13], b = [-0.2, 0.72, -0.17], w = () => [B.hips, 1], d = norm(sub(a, b));
  m.solid(p => cone(p, a, b, 0.036, 0.03), sub([-0.2, 0.72, -0.17], [0.05, 0.05, 0.05]), add([-0.16, 1.06, -0.13], [0.05, 0.05, 0.05]), 0.009, { color: LEATHER, mat: MAT.LEATHER, w });
  for (let k = 0; k < 6; k++) { const o = add(a, [Math.sin(k * 1.05) * 0.018, 0, Math.cos(k * 1.05) * 0.018]), tip = add(o, d, 0.13); m.lock([o, add(o, d, 0.07), tip], { width: 0.009, thick: 0.35, root: BARK, tip: k % 2 ? CREAM : LEAF, away: () => scale(add(a, b), 0.5), n: 6, blunt: 0.3, sharp: 9, mat: MAT.CLOTH, w }); }
  // A second row of leaves over the skirt, brass scrolls and shin guards
  const over = { hem: leafy(0.795), flare: 0.11, off: 0.012, pleats: 10, fold: 0.05 }, fine = { metal: BRASS, gem: GEM };
  wear.petals(m, rig, { main: LEAF, trim: BRASS, lining: MOSS }, over, [0, 1.05, -1.05, 2.1, -2.1, Math.PI].map((a, i) => [a, 0.36, i % 2 ? 0.17 : 0.14]), { rim: 0.06 });
  wear.chestwork(m, BRASS, { x: 0.04, y: 1.12, size: 0.022 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: MOSS }, { top: 0.33, low: 0.17, off: 0.012 }); wear.earring(m, s, BRASS, GEM, 0.018); }
}

export const sheath = { bone: 'chest', at: [0.0, 1.17, -0.215], dir: norm([0.5, 0.86, 0]), front: [0, 0, -1] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
