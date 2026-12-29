// Isolde, the Knight in Debt: slate-blue hair cut at the shoulder, a high-collared black uniform, a long white-lined cape.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, ellipsoid, hex } from './sculpt.js';
import { B, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#f4dcd0', blush: '#e39a9a', eye: '#c98a3c', eyeLight: '#ffeab0', eyeDark: '#5c2f18', lash: '#26304a', crease: '#a87684aa',
  brow: '#55709a', lip: '#cc6c78', mouth: '#7f3547', tilt: 0.07, eyeH: 0.87, frown: 0.0008, smile: -0.1,
};
const HAIR = { hair: hex('#7f9fc4'), deep: hex('#58769c'), tip: hex('#cfe4f4'), light: hex('#9ab8d6') };
const BLACK = hex('#25283a'), DEEP = hex('#171927'), WHITE = hex('#e8ebf0'), SHADE = hex('#bcc5d3'), BLUE = hex('#35507e'), SILVER = hex('#cdd6e2'), GEM = hex('#9fe6ff');

export const rig = new Rig();
rig.cape([[0.135, 1.36, 0.11], [0.2, 1.16, 0.19], [0.235, 0.95, 0.26], [0.25, 0.72, 0.32]], { stiff: 1.0, drag: 0.2, gravity: 0.95, hair: true }, 5);
rig.skirt(9, [[0.12, 0.98, 0.095], [0.19, 0.8, 0.165], [0.235, 0.6, 0.21]], { stiff: 2.6, drag: 0.28, gravity: 0.8 });
rig.chain('lock', 'head', [[-0.088, 1.56, 0.045], [-0.1, 1.45, 0.075], [-0.1, 1.34, 0.112], [-0.096, 1.24, 0.124]], { stiff: 1.6, drag: 0.2, gravity: 0.8, hair: true });

function addHair(m) {
  wear.cap(m, HAIR);
  wear.shortHair(m, HAIR, { spread: 238, low: 1.435, flick: -0.02, count: 16, width: 0.03, ragged: 0.03 });
  wear.fringe(m, HAIR, -24, [
    [-54, 40, -68, -8, 0.019, 0.016], [-40, 40, -52, 0, 0.018, 0.021], [-30, 42, -34, 8, 0.014, 0.023],
    [-12, 42, 2, 7, 0.018, 0.025], [2, 42, 17, 4, 0.02, 0.027], [16, 42, 32, 0, 0.021, 0.027], [32, 42, 46, -5, 0.02, 0.024], [48, 40, 62, -12, 0.019, 0.019], [-18, 47, -8, 13, 0.01, 0.03],
  ]);
  wear.sideLocks(m, HAIR, 1.455, 0.019);
  // One longer lock on her right, bound with silver
  const w = p => { const h = smooth(1.49, 1.57, p[1]); return [B.head, h, ...rig.along('lock', p[1], 1 - h)]; };
  m.lock([scalp(-52, 60, 0.012), scalp(-72, 34, 0.018), scalp(-80, 2, 0.016), [-0.1, 1.5, 0.056], [-0.103, 1.41, 0.088], [-0.098, 1.33, 0.115], [-0.096, 1.23, 0.122]], { width: 0.0215, thick: 0.5, root: HAIR.light, tip: HAIR.tip, away: p => [0, Math.min(p[1], CROWN[1]), 0], n: 26, w, sharp: 3 });
  wear.gem(m, [-0.099, 1.35, 0.11], [0.02, 0.012, 0.015], SILVER, w, MAT.METAL, 0.005);
  // A black band with a blue winter rose
  m.sheet({ nu: 40, vs: [0, 0.18, 0.1801, 0.82, 0.8201, 1], thick: 0.004, w: rigid, ref: CROWN, color: (u, v) => (v <= 0.18 || v >= 0.82 ? SILVER : BLACK), f: (u, v) => { const t = lerp(-1, 1, u), a = t * 1.62, d = [Math.sin(a), Math.cos(a), (v - 0.5) * 0.19 + 0.12 * Math.cos(a)]; return scalp(Math.atan2(d[0], d[2]) * 180 / Math.PI, Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180 / Math.PI, 0.028); } });
  const rose = scalp(64, 38, 0.04), out = norm(sub(rose, CROWN));
  for (let k = 0; k < 13; k++) { const a = k * 2.4, r = 0.006 + 0.0021 * k, u = norm([0, 1, -0.2]), e = norm([u[1] * out[2] - u[2] * out[1], u[2] * out[0] - u[0] * out[2], u[0] * out[1] - u[1] * out[0]]), q = add(add(rose, u, Math.cos(a) * r), e, Math.sin(a) * r); m.lock([add(rose, out, 0.004 - k * 0.0003), add(q, out, 0.01 - k * 0.0006), add(add(q, sub(q, rose), 0.25), out, 0.004 - k * 0.0006)], { width: 0.0095, thick: 0.4, root: BLUE, tip: k < 5 ? WHITE : HAIR.hair, away: () => CROWN, n: 6, blunt: 0.6, sharp: 5, mat: MAT.CLOTH, w: rigid }); }
}

function addClothes(m) {
  wear.blouse(m, WHITE, 1.02);
  wear.bodice(m, { main: BLACK, trim: SILVER, inner: WHITE }, t => 1.4 - 0.03 * smooth(0, 30, t) + 0.01 * smooth(60, 120, t), { panel: 0.055, seam: 0.009, off: 0.013 });
  for (const s of [1, -1]) for (let k = 0; k < 5; k++) { const x = s * lerp(0.03, 0.05, k / 4), y = 1.09 + k * 0.058; wear.gem(m, wear.chest(x, y, 0.017), [0.0072, 0.0072, 0.005], SILVER, p => [B.spine, 1 - smooth(1.1, 1.24, p[1]), B.chest, smooth(1.1, 1.24, p[1])], MAT.METAL); }
  wear.collar(m, { main: BLACK, trim: SILVER, inner: BLUE }, { gap: 0.3, top: 1.484, flare: 0.006 });
  // White jabot and a clasp
  for (let k = 0; k < 4; k++) m.sheet({ nu: 14, nv: 2, thick: 0.002, ref: [0, 1.38, -0.1], w: () => [B.chest, 1], color: k % 2 ? SHADE : WHITE, f: (u, v) => { const x = (u - 0.5) * (0.03 + k * 0.014) * (0.6 + v), y = 1.415 - k * 0.026 - v * 0.034; return wear.chest(x, Math.min(1.4, y), 0.018 + 0.006 * Math.cos(u * 25) * v + 0.004 * (4 - k)).map((c, i) => (i === 1 ? y : c)); } });
  const pin = [0, 1.415, 0.105];
  wear.gem(m, pin, [0.016, 0.013, 0.008], SILVER, () => [B.chest, 1], MAT.METAL); wear.gem(m, add(pin, [0, 0, 0.005]), [0.0105, 0.0085, 0.007], GEM, () => [B.chest, 1]);
  // Silver epaulettes with fringe, a braided cord from the right one
  for (const s of [1, -1]) {
    const c = [s * 0.168, 1.41, -0.008], w = () => [s > 0 ? B.armL : B.armR, 0.55, B.chest, 0.45];
    m.solid(p => Math.max(ellipsoid(p, c, [0.05, 0.021, 0.052]), c[1] - 0.008 - p[1]), sub(c, [0.06, 0.03, 0.06]), add(c, [0.06, 0.03, 0.06]), 0.0055, { color: SILVER, mat: MAT.METAL, w });
    for (let k = 0; k < 15; k++) { const a = lerp(-1.75, 1.75, k / 14), q = add(c, [s * Math.cos(a) * 0.045, -0.006, Math.sin(a) * 0.048]); m.lock([q, add(q, [s * 0.007, -0.014, 0]), add(q, [s * 0.008, -0.036, 0])], { width: 0.0052, thick: 0.8, root: SILVER, tip: WHITE, away: () => c, n: 5, blunt: 1, sharp: 9, mat: MAT.CLOTH, w }); }
  }
  for (const [sag, end] of [[0.045, 1.3], [0.075, 1.27]]) for (let k = 0; k <= 18; k++) { const t = k / 18, x = lerp(-0.125, -0.045, t), y = lerp(1.392, end, t) - sag * Math.sin(t * Math.PI); wear.gem(m, wear.chest(x, y, 0.019), Array(3).fill(0.0045), SILVER, () => [B.chest, 1], MAT.METAL); }
  wear.belt(m, { main: DEEP, trim: SILVER }, { off: 0.021, tall: 0.052 });
  // Coat skirt, open at the front, over white
  wear.skirt(m, rig, { main: WHITE, trim: BLUE, inner: SHADE }, { hem: () => 0.735, flare: 0.07, off: 0.007, pleats: 24, fold: 0.06 });
  wear.skirt(m, rig, { main: BLACK, trim: SILVER, inner: BLUE }, { hem: a => 0.6 - 0.05 * (0.5 - 0.5 * Math.cos(a)), flare: 0.12, off: 0.015, pleats: 7, fold: 0.05, open: 0.95, at: 0 });
  wear.cape(m, rig, { main: BLUE, trim: SILVER, lining: WHITE }, { low: 0.5, dip: 0.0, wide: [1.85, 1.3], reach: [0.25, 0.37] });
  for (const s of [1, -1]) {
    wear.sleeve(m, s, { main: BLACK, trim: SILVER, inner: DEEP }, { from: -0.045, to: 0.36, off: v => 0.009 + 0.004 * Math.sin(v * Math.PI), edge: 0.96 });
    wear.sleeve(m, s, { main: BLUE, trim: SILVER, inner: WHITE }, { from: 0.44, to: 0.325, off: v => 0.011 + 0.013 * v, edge: 0.86 });
    wear.tights(m, s, WHITE); wear.boot(m, s, { main: BLACK, trim: SILVER, cuff: BLUE, sole: DEEP }, { top: 0.5, dip: 0.03 });
  }
  addHands(m, WHITE, MAT.LEATHER, 0.0012);
  // Silver scrolls on the coat, plate over the shins, a strap for the ledger
  const over = { hem: a => 0.6 - 0.05 * (0.5 - 0.5 * Math.cos(a)), flare: 0.12, off: 0.015, pleats: 7, fold: 0.05 }, fine = { metal: SILVER, gem: GEM };
  wear.petals(m, rig, { main: BLUE, trim: SILVER, lining: WHITE }, over, [[1.15, 0.28, 0.27], [-1.15, 0.28, 0.27], [1.75, 0.26, 0.34], [-1.75, 0.26, 0.34]], { sharp: 1.6, rim: 0.08 });
  wear.hemwork(m, rig, over, [0.72, -0.72, 1.45, -1.45], fine, { size: 0.027, at: 0.8 }); wear.chestwork(m, SILVER, { x: 0.066, y: 1.11, off: 0.02, size: 0.02 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: SHADE }, { top: 0.46, low: 0.2, off: 0.013 }); wear.earring(m, s, SILVER, GEM, 0.026); }
  wear.garter(m, 1, { ...fine, main: BLACK }, 0.64);
}

export const sheath = { bone: 'chest', at: [-0.14, 1.44, -0.235], dir: norm([0.48, -0.87, -0.05]), front: [0, 0, -1] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
