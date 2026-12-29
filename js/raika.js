// Raika, the Storm Sentinel: a knee-long violet braid, a crossed robe tied with a great bow, one armoured shoulder.
import { add, lerp, norm, smooth, sub } from './math.js';
import { MAT, Sculpt, ellipsoid, hex } from './sculpt.js';
import { B, W, addHands, addSkin } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#f3cdb6', blush: '#dd8a86', eye: '#8a4fd8', eyeLight: '#f0c8ff', eyeDark: '#35155f', lash: '#24143a', crease: '#a2647aaa',
  brow: '#3c2260', lip: '#c9566a', mouth: '#7c2c42', tilt: 0.12, eyeH: 0.9, frown: 0.0013, smile: 0.1,
};
const HAIR = { hair: hex('#4a2c7c'), deep: hex('#301b56'), tip: hex('#a678ea'), light: hex('#5f3c98') };
const INDIGO = hex('#2c2450'), PLUM = hex('#5b3a8e'), CRIMSON = hex('#b32c48'), GOLD = hex('#e8bb56'), CREAM = hex('#efe4da'), BLACK = hex('#241f33'), GEM = hex('#d49bff');

export const rig = new Rig();
rig.chain('braid', 'head', [[0, 1.6, -0.155], [0, 1.44, -0.175], [0, 1.24, -0.19], [0, 1.02, -0.2], [0, 0.8, -0.205], [0, 0.58, -0.2]], { stiff: 1.0, drag: 0.18, gravity: 1.0, hair: true });
rig.frontHair();
rig.skirt(9, [[0.12, 0.98, 0.095], [0.18, 0.84, 0.155], [0.225, 0.68, 0.205]], { stiff: 3.0, drag: 0.3, gravity: 0.7 });
for (const s of [1, -1]) rig.chain(`tie${s}`, 'hips', [[s * 0.04, 1.0, -0.16], [s * 0.07, 0.82, -0.2], [s * 0.09, 0.62, -0.225], [s * 0.1, 0.42, -0.235]], { stiff: 1.0, drag: 0.2, gravity: 0.9 });

function addHair(m) {
  wear.cap(m, HAIR);
  // Combed back to the nape, where the braid begins
  const NAPE = scalp(180, 2, 0.026);
  for (let k = 0; k < 24; k++) {
    const az = 42 + k * 276 / 23, a = Math.abs(az > 180 ? az - 360 : az), low = a < 66 ? 30 : lerp(28, -30, smooth(66, 140, a)), from = scalp(az, low, 0.008), dir = p => norm(sub(p, CROWN)), d0 = dir(from), d1 = dir(NAPE);
    const mid = (t, lift) => { const d = norm(add(d0.map((v, i) => v * (1 - t) + (i === 1 ? 0.35 * Math.sin(t * Math.PI) : 0)), d1, t)); return scalp(Math.atan2(d[0], d[2]) * 180 / Math.PI, Math.asin(d[1]) * 180 / Math.PI, lift); };
    m.lock([from, mid(0.3, 0.017), mid(0.62, 0.019), mid(0.88, 0.022), NAPE], { width: 0.026, thick: 0.34, root: k % 3 ? HAIR.hair : HAIR.light, tip: HAIR.hair, away: () => CROWN, n: 16, w: rigid, sharp: 7, blunt: 0.5 });
  }
  const w = p => { const h = smooth(1.52, 1.6, p[1]); return h > 0.99 ? [B.head, 1] : [B.head, h, ...rig.along('braid', p[1], 1 - h)]; };
  const line = v => { const y = lerp(1.6, 0.66, v); return [0.004 * Math.sin(v * 9), y, lerp(-0.125, -0.205, smooth(0, 0.22, v))]; };
  wear.braid(m, HAIR, (v, up, out) => add(line(v), [up * 0.0021, 0, -out * 1.5]), { turns: 11, wide: 9, fat: 9.5, deep: 0.008, round: 0.0115, w, nv: 130, taper: v => 0.72 + 0.32 * Math.sin(Math.PI * Math.min(1, v * 1.4 + 0.15)) });
  const end = line(1), we = p => rig.along('braid', p[1]);
  wear.gem(m, end, [0.02, 0.014, 0.019], CRIMSON, we, MAT.CLOTH, 0.005); wear.gem(m, line(0.03), [0.026, 0.013, 0.02], GOLD, rigid, MAT.METAL, 0.005);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, r = Math.sqrt((k + 0.5) / 9); m.lock([end, add(end, [Math.sin(a) * 0.024 * r, -0.05, Math.cos(a) * 0.022 * r]), add(end, [Math.sin(a) * 0.012, -0.12 - 0.05 * ((k * 0.618) % 1), Math.cos(a) * 0.012])], { width: 0.0125, thick: 0.6, root: HAIR.light, tip: HAIR.tip, away: p => [end[0], p[1], end[2] - 1e-3], n: 9, w: we }); }
  // A fringe swept to both sides and long locks in front
  wear.fringe(m, { hair: HAIR.hair, light: HAIR.light }, 0, [
    [-54, 40, -70, -10, 0.018, 0.016], [-40, 40, -56, -4, 0.019, 0.02], [-26, 42, -40, 2, 0.019, 0.023], [-13, 42, -22, 4, 0.018, 0.025], [-3, 44, -3, -2, 0.012, 0.028],
    [9, 42, 17, 5, 0.018, 0.025], [23, 42, 36, 2, 0.019, 0.023], [38, 40, 54, -4, 0.019, 0.02], [54, 40, 70, -10, 0.018, 0.016],
  ]);
  wear.faceLocks(m, rig, HAIR);
  // Two gold pins like lightning, with a red cord and a fan-shaped comb
  for (const s of [1, -1]) {
    const at = scalp(s * 80, 40, 0.03), out = norm(sub(at, CROWN)), q = [at, add(at, [s * 0.022, 0.034, 0.004]), add(at, [s * 0.03, 0.03, -0.012]), add(at, [s * 0.062, 0.078, -0.01])];
    for (let k = 0; k < 3; k++) m.lock([q[k], add(q[k], sub(q[k + 1], q[k]), 0.5), q[k + 1]], { width: 0.0085, thick: 0.4, root: GOLD, tip: GOLD, away: () => CROWN, n: 5, blunt: 0.9, sharp: k === 2 ? 2 : 14, mat: MAT.METAL, w: rigid });
    wear.gem(m, add(at, out, 0.004), [0.009, 0.009, 0.009], GEM, rigid);
    for (const [dx, l] of [[0, 0.075], [0.012, 0.058]]) m.lock([add(at, [s * dx, -0.004, 0.004]), add(at, [s * (dx + 0.01), -l * 0.5, 0.004]), add(at, [s * (dx + 0.008), -l, 0])], { width: 0.004, thick: 1, root: CRIMSON, tip: CRIMSON, away: () => CROWN, n: 7, blunt: 1, sharp: 9, mat: MAT.CLOTH, w: rigid });
  }
}

function addClothes(m) {
  wear.yoke(m, PLUM, 0.02);
  wear.blouse(m, CREAM, 1.02);
  wear.bodice(m, { main: PLUM, trim: GOLD, inner: PLUM }, t => 1.27 + 0.14 * smooth(6, 58, t), { panel: 0, off: 0.018 });
  // The robe crosses over the chest
  for (const s of [-1, 1]) m.sheet({
    us: [0, 0.22, 0.2201, 0.6, 1], nv: 16, thick: 0.004, ref: [0, 1.25, -0.1], w: W.torso, color: u => (u <= 0.22 ? CRIMSON : INDIGO),
    f: (u, v) => { const y = lerp(1.425, 1.05, v), x = s * lerp(0.05, -0.052, v) + s * u * 0.042, p = wear.chest(x, Math.min(y, 1.4), 0.022 + (s > 0 ? 0.005 : 0)); return [x, y, y > 1.4 ? lerp(p[2], 0.045, (y - 1.4) / 0.04) : p[2]]; },
  });
  // Broad sash, cord, and the bow behind
  wear.belt(m, { main: CRIMSON, trim: GOLD }, { y: 1.055, tall: 0.115, off: 0.021, buckle: false }); wear.belt(m, { main: GOLD, trim: GOLD }, { y: 1.055, tall: 0.014, off: 0.027, buckle: false });
  const knot = [0, 1.06, -0.135], hips = () => [B.spine, 0.5, B.hips, 0.5];
  wear.gem(m, wear.chest(0, 1.055, 0.03), [0.017, 0.017, 0.009], GOLD, hips, MAT.METAL); wear.gem(m, wear.chest(0, 1.055, 0.036), [0.0105, 0.0105, 0.008], GEM, hips);
  for (const s of [1, -1]) {
    m.sheet({ nu: 18, closed: true, thick: 0.004, w: hips, vs: [0, 0.1, 0.101, 0.5, 0.899, 0.9, 1], color: (u, v) => (v <= 0.1 || v >= 0.9 ? GOLD : CRIMSON), f: (u, v) => { const a = u * Math.PI * 2, r = (1 - Math.cos(a)) / 2; return add(knot, [s * r * 0.17, Math.sin(a) * 0.045 * (0.4 + r) + r * 0.055, -(v - 0.5) * 0.09 * (0.35 + r) - 0.012 - r * 0.02]); } });
    m.sheet({ nu: 5, vs: [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 0.9001, 0.95, 0.9501, 1], thick: 0.004, ref: [0, 0.8, 0], color: (u, v) => (v > 0.9 && v < 0.9501 ? GOLD : CRIMSON), w: rig.hung(`tie${s}`), f: (u, v) => { const wide = lerp(0.022, 0.05, v); return [s * (0.012 + 0.09 * v) + (u - 0.5) * wide * 2, knot[1] - v * (s > 0 ? 0.64 : 0.55) - (v === 1 ? (0.5 - Math.abs(u - 0.5)) * 0.05 : 0), knot[2] - 0.03 - 0.075 * smooth(0, 0.6, v)]; } });
  }
  wear.gem(m, knot, [0.03, 0.036, 0.026], CRIMSON, hips, MAT.CLOTH, 0.007);
  wear.skirt(m, rig, { main: BLACK, trim: PLUM, inner: BLACK }, { hem: () => 0.755, flare: 0.085, off: 0.008, pleats: 18, fold: 0.06 });
  wear.skirt(m, rig, { main: PLUM, trim: GOLD, inner: INDIGO }, { hem: a => 0.73 - 0.05 * (0.5 - 0.5 * Math.cos(a)) + 0.012 * Math.cos(a * 6), flare: 0.125, off: 0.014, pleats: 9, fold: 0.05, open: 0.55, at: 0.55, shade: v => PLUM.map((c, k) => lerp(c, INDIGO[k], v)) });
  // Armour on her left shoulder
  for (let k = 0; k < 3; k++) {
    const c = [0.168 + k * 0.026, 1.398 - k * 0.036, -0.008], r = [0.062 - k * 0.005, 0.034, 0.066 - k * 0.004];
    m.solid(p => Math.max(ellipsoid(p, c, r), -ellipsoid(p, [c[0] - 0.012, c[1] - 0.016, c[2]], r)), sub(c, [0.08, 0.05, 0.08]), add(c, [0.08, 0.05, 0.08]), 0.0065, { color: p => (Math.hypot(p[1] - c[1] + 0.012) < 0.006 ? GOLD : INDIGO), mat: MAT.METAL, w: () => [B.armL, 0.7, B.chest, 0.3] });
  }
  wear.gem(m, [0.206, 1.425, 0.012], [0.012, 0.012, 0.012], GEM, () => [B.armL, 0.7, B.chest, 0.3]);
  for (const s of [1, -1]) {
    wear.sleeve(m, s, { main: PLUM, trim: GOLD, inner: INDIGO }, { from: -0.045, to: 0.07, off: v => 0.006 + 0.012 * v, edge: 0.86 });
    wear.armband(m, s, { main: BLACK, trim: GOLD }, 0.155, 0.178);
    wear.sleeve(m, s, { main: INDIGO, trim: CRIMSON, inner: CRIMSON }, { from: 0.165, to: 0.455, off: v => 0.005 + 0.066 * v ** 1.8, wave: 0.07, waves: 6, edge: 0.93 });
    wear.tights(m, s, BLACK, 0.085, 0.69); wear.legband(m, s, GOLD, 0.7, 0.684, 0.006, MAT.METAL);
    wear.boot(m, s, { main: INDIGO, trim: GOLD, cuff: CRIMSON, sole: BLACK }, { top: 0.44, dip: 0.04 });
  }
  addHands(m, hex(look.skin), MAT.SKIN);
  // Lacquered panels at the hips, gold lightning scrolls, armoured shins
  const over = { hem: a => 0.73 - 0.05 * (0.5 - 0.5 * Math.cos(a)) + 0.012 * Math.cos(a * 6), flare: 0.125, off: 0.014, pleats: 9, fold: 0.05 }, fine = { metal: GOLD, gem: GEM };
  wear.petals(m, rig, { main: INDIGO, trim: GOLD, lining: CRIMSON }, over, [[1.35, 0.3, 0.27], [-1.35, 0.3, 0.27], [-0.75, 0.24, 0.2], [2.0, 0.28, 0.23], [-2.0, 0.28, 0.23]], { sharp: 2.4, rim: 0.08 });
  wear.hemwork(m, rig, over, [-0.25, 2.6, -2.6], fine, { size: 0.026, at: 0.66 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: PLUM }, { top: 0.37, low: 0.16, off: 0.012 }); wear.earring(m, s, GOLD, CRIMSON, 0.03); }
  wear.garter(m, -1, { ...fine, main: CRIMSON }, 0.63);
}

export const sheath = { bone: 'chest', at: [-0.02, 1.2, -0.25], dir: norm([0.5, 0.86, -0.02]), front: [0, 0, -1] };
export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m);
  return m.finish();
}
