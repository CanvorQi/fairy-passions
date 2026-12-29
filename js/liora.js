// Liora, the Gale Warden: copper hair, ivory and emerald travelling clothes, a scabbard at her hip.
import { add, lerp, norm, scale, smooth, sub } from './math.js';
import { MAT, Sculpt, cone, hex, reach } from './sculpt.js';
import { W, addHands, addSkin, torso } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, Rig, rigid, scalp } from './wardrobe.js';

export const look = {
  skin: '#f6d3bd', blush: '#f0907e', eye: '#2f9d74', eyeLight: '#a8f0b4', eyeDark: '#123f3c', lash: '#3a1c1e', crease: '#b8685aaa',
  brow: '#8c3f2c', lip: '#e2766c', mouth: '#9a3f3c', arch: 0.0006, smile: 1.3,
};
const HAIR = { hair: hex('#b9502f'), deep: hex('#8f3625'), tip: hex('#efa261'), light: hex('#cf6a3c') };
const IVORY = hex('#ece2d1'), IVORY_DEEP = hex('#d9cbb8'), EMERALD = hex('#1f6e5c'), EMERALD_DEEP = hex('#134a43'), EMERALD_LIGHT = hex('#35937a');
const GOLD = hex('#e3b355'), LEATHER = hex('#6b4433'), TIGHTS = hex('#33323f'), GEM = hex('#4ff0c0');

export const rig = new Rig();
rig.backHair(); rig.frontHair(); rig.skirt();
for (const s of [1, -1]) rig.chain(`tail${s}`, 'hips', [[s * 0.075, 1.0, -0.115], [s * 0.12, 0.82, -0.215], [s * 0.145, 0.62, -0.265], [s * 0.15, 0.42, -0.295]], { stiff: 1.5, drag: 0.22, gravity: 0.8 });

function addHair(m) {
  wear.cap(m, HAIR); wear.volume(m, rig, HAIR);
  wear.longHair(m, rig, HAIR, [[11, 176, 1.02, 0.01, 0.028], [14, 206, 1.1, 0.017, 0.024]]);
  wear.fringe(m, HAIR, 16, [ // swept, parted above her left eye
    [52, 40, 66, -8, 0.019, 0.016], [38, 38, 50, 1, 0.018, 0.02], [26, 40, 31, 9, 0.014, 0.022],
    [2, 42, -8, 7, 0.016, 0.022], [-10, 40, -22, 4, 0.019, 0.024], [-26, 40, -38, 2, 0.02, 0.022], [-42, 40, -53, -3, 0.02, 0.019], [-56, 40, -69, -12, 0.019, 0.015],
    [8, 46, 9, 13, 0.0095, 0.025], [-18, 44, -13, 9, 0.011, 0.027], [-34, 44, -46, 5, 0.011, 0.026],
  ]);
  wear.faceLocks(m, rig, HAIR);
  // A braid across the back of the crown, held by a ribbon
  wear.braid(m, HAIR, (v, up, out) => scalp(lerp(74, 286, v), 40 - 20 * Math.sin(v * Math.PI) + up, 0.024 + out), {});
  const knot = scalp(180, 21, 0.036);
  wear.bow(m, rig, knot, { main: EMERALD_LIGHT, trim: GOLD });
  wear.gem(m, knot, [0.012, 0.014, 0.012], GOLD, rigid, MAT.METAL);
  // Wing-shaped pin above her left ear
  const pin = scalp(66, 30, 0.036), e = [0.42, 0.25, -0.87], up = [0, 1, 0], out = norm(sub(pin, CROWN));
  for (let k = 0; k < 4; k++) {
    const a = 0.75 - k * 0.32, l = 0.056 - k * 0.0085, d = norm(add(scale(e, Math.cos(a)), up, Math.sin(a)));
    m.lock([pin, add(add(pin, d, l * 0.5), out, 0.004), add(pin, d, l)], { width: 0.0066, thick: 0.35, root: GOLD, tip: IVORY, away: () => CROWN, n: 8, mat: MAT.METAL, w: rigid });
  }
  wear.gem(m, add(pin, out, 0.003), [0.007, 0.007, 0.007], GEM, rigid);
}

function addClothes(m) {
  wear.blouse(m, IVORY);
  wear.bodice(m, { main: EMERALD, trim: GOLD, inner: IVORY_DEEP }, t => 1.312 + 0.05 * smooth(14, 60, t) - 0.045 * smooth(60, 92, t) + 0.08 * smooth(100, 150, t));
  wear.buttons(m, GOLD);
  wear.collar(m, { main: EMERALD, trim: GOLD, inner: IVORY_DEEP });
  // Brooch and ribbon at the throat
  const brooch = [0, 1.392, reach(torso, [0, 1.392, 0], [0, 0, 1], 0, 0.2) + 0.012];
  for (const s of [1, -1]) {
    m.sheet({
      nu: 12, closed: true, thick: 0.002, w: W.torso, vs: [0, 0.14, 0.141, 0.5, 0.859, 0.86, 1], color: (u, v) => (v <= 0.14 || v >= 0.86 ? GOLD : EMERALD_LIGHT),
      f: (u, v) => { const a = u * Math.PI * 2, r = (1 - Math.cos(a)) / 2; return add(brooch, [s * r * 0.054, Math.sin(a) * 0.0075 * (0.3 + r) - r * 0.01 + (v - 0.5) * 0.03 * (0.35 + r), -r * 0.012]); },
    });
    m.sheet({
      nu: 4, vs: [0, 0.3, 0.6, 0.88, 0.881, 1], thick: 0.002, ref: [0, 1.3, -0.1], w: W.torso, color: (u, v) => (v > 0.88 ? GOLD : EMERALD_LIGHT),
      f: (u, v) => wear.chest(s * (0.004 + v * 0.03) + (u - 0.5) * lerp(0.01, 0.026, v), 1.386 - v * 0.088 - (v === 1 ? Math.abs(u - 0.5) * 0.014 : 0), 0.012),
    });
  }
  wear.gem(m, brooch, [0.0145, 0.0165, 0.006], GOLD, W.torso, MAT.METAL);
  wear.gem(m, add(brooch, [0, 0, 0.004]), [0.0092, 0.011, 0.006], GEM, W.torso);
  wear.belt(m, { main: LEATHER, trim: GOLD });
  // A pleated ivory skirt over a longer emerald one
  const hem = y => a => y + 0.018 * Math.cos(a * 5);
  wear.skirt(m, rig, { main: EMERALD_DEEP, trim: EMERALD, inner: EMERALD_DEEP }, { hem: hem(0.655), flare: 0.112, off: 0.008 });
  wear.skirt(m, rig, { main: IVORY, trim: GOLD, inner: IVORY_DEEP }, { hem: hem(0.7), flare: 0.135, off: 0.013 });
  // Coat tails, long at the back
  for (const s of [1, -1]) m.sheet({
    us: [0, 0.05, 0.0501, 0.2, 0.35, 0.5, 0.65, 0.8, 0.9499, 0.95, 1], nv: 22, thick: 0.005, lining: IVORY, ref: [0, 0.8, 0.3], color: u => (u <= 0.05 || u >= 0.95 ? GOLD : EMERALD), w: rig.hung(`tail${s}`),
    f: (u, v) => {
      const a = (180 - s * lerp(6 + 9 * v, lerp(96, 60, v), u)) * Math.PI / 180, y = lerp(1.012, 0.64 - 0.26 * (1 - Math.abs(u * 2 - 0.9) ** 1.6), v), r = lerp(0.14, 0.354, v ** 0.62);
      return [Math.sin(a) * r * 1.02, y, Math.cos(a) * lerp(0.12, 0.354, v ** 0.62) - 0.012 + 0.01 * Math.cos(u * 14) * v];
    },
  });
  for (const s of [1, -1]) {
    wear.puff(m, s, { main: IVORY, inner: IVORY_DEEP }); wear.armband(m, s, { main: EMERALD, trim: GOLD });
    wear.glove(m, s, { main: EMERALD_DEEP, trim: GOLD }); wear.bracer(m, s, { main: IVORY, trim: GOLD });
    wear.tights(m, s, TIGHTS); wear.boot(m, s, { main: IVORY, trim: GOLD, cuff: EMERALD, sole: LEATHER });
  }
  addHands(m, EMERALD_DEEP, MAT.LEATHER, 0.0012);
  // Leaf-shaped panels over the pleats, gold scrolls on hem, chest and boots
  const over = { hem: hem(0.7), flare: 0.135, off: 0.013 }, fine = { metal: GOLD, gem: GEM };
  wear.petals(m, rig, { main: EMERALD, trim: GOLD, lining: EMERALD_LIGHT }, over, [[0.95, 0.33, 0.24], [-0.95, 0.33, 0.24], [0.42, 0.2, 0.17], [-0.42, 0.2, 0.17]]);
  wear.hemwork(m, rig, over, [0, 1.45, -1.45], fine, { size: 0.022, at: 0.62 }); wear.chestwork(m, GOLD, { x: 0.046, y: 1.13 });
  for (const s of [1, -1]) { wear.greave(m, s, { ...fine, main: EMERALD }, { top: 0.36, low: 0.2, off: 0.012 }); wear.earring(m, s, GOLD, GEM); }
  wear.garter(m, 1, { ...fine, main: EMERALD });
}

// The scabbard; her sword is a separate mesh that is either in here or in her hand
const A = [0.212, 1.02, 0.08], D = norm(sub([0.262, 0.62, -0.44], A));
export const sheath = { bone: 'hips', at: add(A, D, -0.06), dir: D, front: [1, 0, 0] };
function addScabbard(m) {
  const w = W.bone('hips'), flat = (p, q, r) => x => { const s = (x[0] - p[0]) * 0.96; return cone([p[0] + s / 0.5 + (x[0] - p[0] - s), x[1], x[2]], p, q, r, r * 0.8); };
  const part = (t, l, r, pad, cell, color, mat) => { const p = add(A, D, t), q = add(p, D, l); m.solid(flat(p, q, r), [0, 1, 2].map(k => Math.min(p[k], q[k]) - pad), [0, 1, 2].map(k => Math.max(p[k], q[k]) + pad), cell, { color, mat, w }); };
  part(0, 0.658, 0.021, 0.035, 0.0075, EMERALD_DEEP, MAT.LEATHER);
  part(0, 0.035, 0.025, 0.04, 0.006, GOLD, MAT.METAL); part(0.2, 0.012, 0.0245, 0.04, 0.006, GOLD, MAT.METAL); part(0.64, 0.06, 0.0215, 0.04, 0.006, GOLD, MAT.METAL);
}

export function build() {
  const m = new Sculpt();
  addSkin(m, { skin: hex(look.skin) }); addHair(m); addClothes(m); addScabbard(m);
  return m.finish();
}
