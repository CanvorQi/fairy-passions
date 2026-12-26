// How the people of the mainland look, and the ferrywoman between both shores.
import { add, lerp, smooth } from './math.js';
import { MAT, hex } from './sculpt.js';
import { B, W, addHands, torso } from './body.js';
import * as wear from './wardrobe.js';
import { CROWN, rigid, scalp } from './wardrobe.js';
import { LONG, apron, ball, beard, begin, end, hat, skirtRig, trousers } from './people.js';

const { sin, cos, PI } = Math;
const COAT = [[0.12, 0.98, 0.095], [0.17, 0.8, 0.15], [0.2, 0.58, 0.185]];
// Hair combed back into a bun
function bun(m, H, size = 1, at = [180, 50]) {
  for (let k = 0; k < 17; k++) { const az = lerp(-150, 150, k / 16), a = Math.abs(az), r = sin(k * 5.3) * 0.5 + 0.5, low = a < 60 ? 32 - a * 0.12 : lerp(24, -20, smooth(60, 120, a)), back = 180 * Math.sign(az || 1); m.lock([scalp(az, low, 0.011), scalp(lerp(az, back, 0.2), lerp(low, at[1], 0.5), 0.024), scalp(lerp(az, back, 0.7), at[1], 0.026)], { width: 0.021, thick: 0.4, root: r > 0.5 ? H.light : H.hair, tip: H.tip, away: () => CROWN, n: 12, w: rigid, sharp: 5 }); }
  const c = scalp(at[0], at[1], 0.03); ball(m, c, [0.042 * size, 0.036 * size, 0.04 * size], H.hair);
  for (let k = 0; k < 6; k++) { const a = k * 1.05; m.lock([add(c, [sin(a) * 0.041 * size, -0.012, cos(a) * 0.038 * size]), add(c, [sin(a + 0.6) * 0.039 * size, 0.018 * size, cos(a + 0.6) * 0.036 * size]), add(c, [sin(a + 1.4) * 0.016, 0.037 * size, cos(a + 1.4) * 0.014])], { width: 0.014, thick: 0.45, root: H.light, tip: H.tip, away: () => c, n: 9, w: rigid, sharp: 5 }); }
}
const scarf = (m, color, fat = 0.022) => m.wrap(torso, [0, 1.39, -0.012], [0, 1.47, -0.008], { off: (u, v) => 0.01 + fat * sin(v * PI) * (1 + 0.12 * cos(u * PI * 10)), nu: 36, nv: 8, thick: 0.004, color, w: W.torso });
const boots = (m, s, c, top = 0.36) => wear.boot(m, s, { main: hex(c), trim: hex('#8a6a4a'), cuff: hex('#4a3426'), sole: hex('#1d1512') }, { top });

export const COASTPEOPLE = {
  // The ferrywoman: pale hair in the wind, an old sea coat, bare feet, one scorched hem
  ferry: {
    look: { skin: '#f3d6c2', blush: '#e09a88', eye: '#8fb0b8', eyeLight: '#eafcff', eyeDark: '#41606a', lash: '#5a5256', crease: '#a57f72aa', brow: '#b9b0a4', lip: '#c98880', mouth: '#84504a' }, height: 1.0,
    rig: skirtRig(9, LONG, { stiff: 1.4, drag: 0.25, gravity: 0.8 }),
    build() {
      const { look, rig } = COASTPEOPLE.ferry, H = { hair: hex('#d9d3c4'), deep: hex('#a9a292'), tip: hex('#f8f5ec'), light: hex('#e9e4d8') }, SEA = hex('#5d7f86'), DEEP = hex('#38545c'), LINEN = hex('#ece4d2'), COPPER = hex('#b9764c'), m = begin(look);
      wear.cap(m, H); wear.shortHair(m, H, { spread: 250, low: 1.43, flick: 0.03, count: 19, width: 0.024, ragged: 0.05 }); wear.sideLocks(m, H, 1.44, 0.016);
      wear.fringe(m, H, 24, [[-56, 42, -72, 0, 0.017, 0.022], [-40, 46, -56, 12, 0.018, 0.024], [-22, 50, -40, 18, 0.019, 0.028], [-4, 52, -22, 22, 0.019, 0.03], [16, 52, -2, 24, 0.019, 0.03], [32, 48, 50, 14, 0.019, 0.026], [48, 44, 68, 2, 0.018, 0.022]]);
      for (const [az, l] of [[-104, 0.26], [108, 0.2]]) { const p = scalp(az, -6, 0.014); m.lock([p, add(p, [0.012 * Math.sign(az), -l * 0.45, 0.012]), add(p, [0, -l, 0.016])], { width: 0.011, thick: 0.8, root: H.hair, tip: COPPER, away: q => [0, q[1], 0], n: 12, w: rigid, blunt: 0.8 }); }
      wear.blouse(m, LINEN, 1.02); wear.bodice(m, { main: SEA, trim: DEEP, inner: LINEN }, t => 1.2 + 0.2 * smooth(6, 60, t), { panel: 0.03, seam: 0.008, off: 0.014 }); wear.belt(m, { main: hex('#7a6248'), trim: COPPER }, { tall: 0.05, off: 0.022 }); scarf(m, COPPER, 0.016);
      wear.skirt(m, rig, { main: LINEN, trim: LINEN, inner: hex('#b9ac94') }, { hem: a => 0.3 + 0.05 * sin(a * 3), flare: 0.12, off: 0.008, pleats: 14, fold: 0.06 });
      wear.skirt(m, rig, { main: SEA, trim: hex('#2a211f'), inner: DEEP }, { hem: a => 0.24 + 0.03 * sin(a * 5 + 1) - 0.06 * (0.5 - 0.5 * cos(a)), flare: 0.16, off: 0.016, pleats: 10, fold: 0.05, open: 0.75 }); // burnt along the edge
      for (const s of [1, -1]) wear.sleeve(m, s, { main: SEA, trim: DEEP, inner: DEEP }, { from: -0.045, to: 0.4, off: v => 0.011 + 0.02 * v * v, edge: 0.9 });
      wear.legband(m, 1, hex('#ece4d2'), 0.17, 0.1, 0.006, MAT.CLOTH); addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
  // The harbourmaster of Saltmere: iron-grey plait, oilskin, a whistle
  maud: {
    look: { skin: '#c88f6c', blush: '#c0654c', eye: '#5a6e4a', eyeLight: '#c6dca4', eyeDark: '#26301c', lash: '#2e2622', crease: '#8a583eaa', brow: '#6b6864', lip: '#a8604c', mouth: '#6a3428', plain: 0.8, lines: 1, heavy: 1.3 }, height: 1.03,
    rig: skirtRig(9, COAT, { stiff: 3, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = COASTPEOPLE.maud, H = { hair: hex('#85837f'), deep: hex('#5c5a58'), tip: hex('#c6c4be'), light: hex('#a09e99') }, OIL = hex('#d29a34'), DEEP = hex('#8a5f1c'), NAVY = hex('#2d3e58'), BRASS = hex('#d8b25c'), m = begin(look, { broad: 0.7, belly: 0.3 });
      wear.cap(m, H); bun(m, H, 0.9, [180, 24]); wear.sideLocks(m, H, 1.54, 0.01);
      hat(m, { main: OIL, band: DEEP }, [[0.002, 1.81], [0.05, 1.806], [0.085, 1.786], [0.102, 1.745], [0.108, 1.715], [0.1082, 1.7145], [0.112, 1.692], [0.1122, 1.6915], [0.13, 1.68], [0.165, 1.66], [0.185, 1.63]], { bandAt: [5, 6], tilt: -0.2 });
      wear.blouse(m, NAVY, 1.0); wear.bodice(m, { main: OIL, trim: DEEP, inner: NAVY }, t => 1.33 + 0.09 * smooth(10, 60, t), { panel: 0.02, seam: 0.008, off: 0.016 }); wear.buttons(m, BRASS, 5, 1.08, 0.055); trousers(m, NAVY); wear.belt(m, { main: hex('#3c2a22'), trim: BRASS }, { off: 0.024 }); scarf(m, hex('#a33f38'), 0.014);
      wear.skirt(m, rig, { main: OIL, trim: DEEP, inner: DEEP }, { hem: () => 0.6, flare: 0.1, off: 0.02, pleats: 9, fold: 0.04, open: 0.5 }); wear.gem(m, wear.chest(0.03, 1.22, 0.03), [0.009, 0.022, 0.009], BRASS, () => [B.chest, 1], MAT.METAL);
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: OIL, trim: DEEP, inner: DEEP }, { from: -0.045, to: 0.45, off: v => 0.013 + 0.01 * v, edge: 0.92 }); boots(m, s, '#2c2a2e', 0.42); }
      addHands(m, hex(look.skin), MAT.SKIN, 0.001);
      return end(m);
    },
  },
  // The cook of the Dry Anchor: round, cheerful, flour up to the elbows
  odo: {
    look: { skin: '#7d4e35', blush: '#a34a36', eye: '#4a3018', eyeLight: '#b08a50', eyeDark: '#1c1008', lash: '#181010', crease: '#472818aa', brow: '#1e1511', lip: '#86483a', mouth: '#45201a', plain: 1, heavy: 1.6 }, height: 1.0,
    rig: skirtRig(0),
    build() {
      const { look } = COASTPEOPLE.odo, H = { hair: hex('#2a201d'), deep: hex('#181211'), tip: hex('#4c3a34'), light: hex('#382b27') }, WHITE = hex('#efe9dc'), PLUM = hex('#7a4058'), m = begin(look, { bust: 0, belly: 1.2, broad: 0.9 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 210, low: 1.58, flick: 0.004, count: 13, width: 0.022, ragged: 0.012 }); beard(m, H, 0.02, { width: 0.013 });
      hat(m, { main: WHITE, band: hex('#d8cfbc') }, [[0.002, 1.86], [0.07, 1.865], [0.108, 1.84], [0.112, 1.8], [0.1, 1.765], [0.1002, 1.7645], [0.101, 1.7], [0.1012, 1.6995], [0.1015, 1.69]], { bandAt: [5, 6], tilt: -0.1 });
      wear.blouse(m, PLUM, 1.0); wear.collar(m, { main: PLUM, trim: WHITE, inner: PLUM }, { gap: 0.3, top: 1.455 }); trousers(m, hex('#4a4a58')); apron(m, { main: WHITE, trim: PLUM }, { top: 1.3, low: 0.52, wide: 1.25, off: 0.024 });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: PLUM, trim: WHITE, inner: PLUM }, { from: -0.045, to: 0.22, off: v => 0.012 + 0.012 * sin(PI * v), edge: 0.8 }); wear.shoe(m, s, { main: hex('#4c3324'), sole: hex('#241a16') }); }
      addHands(m, hex(look.skin), MAT.SKIN, 0.0014);
      return end(m);
    },
  },
  // Keeps the shop: a neat black braid crown, a teal shawl, a ledger
  ines: {
    look: { skin: '#dba987', blush: '#cf7860', eye: '#6a4632', eyeLight: '#d0a478', eyeDark: '#2c1a12', lash: '#1c1416', crease: '#965f47aa', brow: '#2a2022', lip: '#b85f58', mouth: '#74342f', plain: 0.2 }, height: 0.99,
    rig: skirtRig(9, LONG, { stiff: 2, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = COASTPEOPLE.ines, H = { hair: hex('#2b2226'), deep: hex('#191316'), tip: hex('#5a4650'), light: hex('#3d3136') }, TEAL = hex('#2f6f73'), ROSE = hex('#b6566a'), CREAM = hex('#efe4d0'), GOLD = hex('#d8b25c'), m = begin(look);
      wear.cap(m, H); bun(m, H, 1.05, [180, 40]); wear.fringe(m, H, 0, [[-50, 44, -74, 4, 0.018, 0.022], [-28, 50, -60, 18, 0.019, 0.026], [-8, 52, -40, 26, 0.019, 0.026], [8, 52, 40, 26, 0.019, 0.026], [28, 50, 60, 18, 0.019, 0.026], [50, 44, 74, 4, 0.018, 0.022]]); wear.sideLocks(m, H, 1.52, 0.01);
      for (const s of [1, -1]) wear.gem(m, scalp(s * 92, -24, 0.012), [0.007, 0.012, 0.007], GOLD, rigid, MAT.METAL);
      wear.blouse(m, CREAM, 1.02); wear.bodice(m, { main: ROSE, trim: GOLD, inner: CREAM }, t => 1.24 + 0.14 * smooth(8, 60, t), { panel: 0.03, off: 0.012 }); wear.belt(m, { main: TEAL, trim: GOLD }, { tall: 0.055 });
      wear.skirt(m, rig, { main: ROSE, trim: GOLD, inner: hex('#7c3644') }, { hem: () => 0.13, flare: 0.14, off: 0.01, pleats: 18, fold: 0.06 });
      m.sheet({ nu: 40, closed: true, thick: 0.004, lining: hex('#1f4c50'), vs: [0, 0.3, 0.6, 0.86, 0.8601, 1], color: (u, v) => (v > 0.86 ? CREAM : TEAL), w: p => { const o = smooth(0.1, 0.2, Math.abs(p[0])) * 0.4; return [B.chest, 1 - o, p[0] > 0 ? B.armL : B.armR, o]; }, f: (u, v) => { const a = u * PI * 2, x = sin(a), z = cos(a); return [x * lerp(0.07, 0.205, v ** 0.6), lerp(1.45, 1.27 + 0.05 * Math.abs(x) - 0.05 * z, v), z * lerp(0.066, 0.15, v ** 0.55) - 0.012]; } });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: CREAM, trim: GOLD, inner: CREAM }, { from: -0.045, to: 0.43, off: v => 0.01 + 0.012 * sin(PI * v), edge: 0.92 }); wear.shoe(m, s, { main: hex('#4a2c2c'), sole: hex('#241a16') }); }
      addHands(m, hex(look.skin), MAT.SKIN);
      return end(m);
    },
  },
  // Blows storm glass and mends blades: cropped red-blond hair, goggles, scorched leather
  sela: {
    look: { skin: '#f0c3a4', blush: '#e07a60', eye: '#3f7a94', eyeLight: '#a8e4f4', eyeDark: '#16323e', lash: '#5a3a26', crease: '#a8705aaa', brow: '#b0713c', lip: '#cc7866', mouth: '#823f34', plain: 0.3, freckles: '#c47a52' }, height: 1.0,
    rig: skirtRig(0),
    build() {
      const { look } = COASTPEOPLE.sela, H = { hair: hex('#d8904a'), deep: hex('#a3602a'), tip: hex('#f4c684'), light: hex('#e6a65e') }, HIDE = hex('#5f4638'), DARK = hex('#35282a'), BLUE = hex('#4a7f98'), BRASS = hex('#cfa24c'), m = begin(look, { broad: 0.45 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 224, low: 1.555, flick: 0.018, count: 15, width: 0.022, ragged: 0.035 }); wear.fringe(m, H, -20, [[-54, 40, -70, 10, 0.017, 0.022], [-34, 46, -44, 24, 0.018, 0.03], [-14, 50, -8, 30, 0.018, 0.034], [6, 50, 22, 28, 0.018, 0.034], [26, 46, 44, 18, 0.018, 0.028], [46, 42, 66, 6, 0.017, 0.022]]);
      m.sheet({ nu: 40, vs: [0, 0.5, 1], closed: true, thick: 0.003, w: rigid, color: DARK, ref: CROWN, f: (u, v) => { const az = u * 360 - 180; return scalp(az, lerp(50, 42, v) - 20 * smooth(50, 180, Math.abs(az)), 0.03); } });
      for (const s of [1, -1]) { const p = scalp(s * 15, 46, 0.036); ball(m, p, [0.021, 0.021, 0.014], BRASS); wear.gem(m, add(p, [0, 0.005, 0.009]), [0.015, 0.015, 0.009], hex('#9fe6ff'), rigid); }
      wear.blouse(m, BLUE, 1.0); trousers(m, hex('#4c4650')); apron(m, { main: HIDE, trim: BRASS }, { top: 1.29, low: 0.58, wide: 1.15, off: 0.017 }); wear.belt(m, { main: DARK, trim: BRASS }, { off: 0.028 }); scarf(m, hex('#c65a3a'), 0.012);
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: BLUE, trim: hex('#345d70'), inner: BLUE }, { from: -0.045, to: 0.2, off: v => 0.01 + 0.012 * sin(PI * v), edge: 0.82 }); wear.glove(m, s, { main: HIDE, trim: BRASS }, 0.26); boots(m, s, '#3a2a26', 0.34); }
      addHands(m, HIDE, MAT.LEATHER, 0.002);
      return end(m);
    },
  },
  // Steward of the White Court: long dark coat, silver chain, the posture of a closed door
  lucan: {
    look: { skin: '#e9cdb9', blush: '#cf9484', eye: '#66758f', eyeLight: '#ccdcf4', eyeDark: '#28314a', lash: '#4a4648', crease: '#9c7a6caa', brow: '#8d8f97', lip: '#b08078', mouth: '#6c4440', plain: 1, heavy: 1.2, lines: 1.4 }, height: 1.08,
    rig: skirtRig(9, LONG, { stiff: 2.6, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = COASTPEOPLE.lucan, H = { hair: hex('#b9bcc6'), deep: hex('#878b98'), tip: hex('#eceef4'), light: hex('#cfd2da') }, COATC = hex('#27324e'), DEEP = hex('#182036'), WHITE = hex('#eef2f8'), SILVER = hex('#c3cddb'), m = begin(look, { bust: 0, broad: 0.35 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 236, low: 1.53, flick: 0.004, count: 15, width: 0.024, ragged: 0.01 }); wear.fringe(m, H, -44, [[-58, 40, -70, 6, 0.018, 0.016], [-36, 48, 0, 44, 0.02, 0.026], [-20, 50, 26, 38, 0.02, 0.028], [-4, 52, 46, 28, 0.02, 0.028], [18, 50, 62, 14, 0.019, 0.024], [42, 44, 74, 2, 0.018, 0.018]]); beard(m, H, 0.012, { moustache: false, width: 0.008 });
      wear.blouse(m, WHITE, 1.0); wear.bodice(m, { main: COATC, trim: SILVER, inner: WHITE }, t => 1.36 + 0.07 * smooth(8, 50, t), { panel: 0.02, seam: 0.008, off: 0.015 }); wear.buttons(m, SILVER, 6, 1.07, 0.052); wear.collar(m, { main: WHITE, trim: SILVER, inner: WHITE }, { gap: 0.25, top: 1.475 }); trousers(m, DEEP); wear.belt(m, { main: DEEP, trim: SILVER }, { off: 0.024 });
      wear.skirt(m, rig, { main: COATC, trim: SILVER, inner: DEEP }, { hem: () => 0.22, flare: 0.11, off: 0.02, pleats: 9, fold: 0.04, open: 0.55 });
      m.lock([[0.12, 1.43, 0.02], wear.chest(0.09, 1.3, 0.026), wear.chest(0, 1.2, 0.03), wear.chest(-0.09, 1.3, 0.026), [-0.12, 1.43, 0.02]], { width: 0.009, thick: 0.5, root: SILVER, tip: SILVER, away: () => [0, 1.3, -0.05], n: 26, blunt: 1, sharp: 40, mat: MAT.METAL, w: W.torso }); wear.gem(m, wear.chest(0, 1.185, 0.034), [0.018, 0.022, 0.008], hex('#9fd8ff'), () => [B.chest, 1]);
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: COATC, trim: SILVER, inner: DEEP }, { from: -0.045, to: 0.45, off: v => 0.012 + 0.008 * v, edge: 0.92 }); wear.shoe(m, s, { main: hex('#1c1a22'), sole: hex('#0e0d12') }); }
      addHands(m, WHITE, MAT.CLOTH);
      return end(m);
    },
  },
  // Keeps the outer watch of the Storm Gate: weathered, violet cloak, one eye on the sky
  petra: {
    look: { skin: '#a9714f', blush: '#b0563f', eye: '#7a5a9c', eyeLight: '#dcbcf4', eyeDark: '#33224a', lash: '#241a1c', crease: '#6d422caa', brow: '#3c2c2a', lip: '#9c5648', mouth: '#5c2c26', plain: 0.5, heavy: 1.3, lines: 0.6 }, height: 1.04,
    rig: skirtRig(9, COAT, { stiff: 2.6, drag: 0.3, gravity: 0.8 }),
    build() {
      const { look, rig } = COASTPEOPLE.petra, H = { hair: hex('#4a3436'), deep: hex('#2e2022'), tip: hex('#8a6a6e'), light: hex('#5e4548') }, VIOLET = hex('#4d3d6e'), DEEP = hex('#2d2444'), STEEL = hex('#8d93a4'), COPPER = hex('#b9764c'), m = begin(look, { broad: 0.7 });
      wear.cap(m, H); wear.shortHair(m, H, { spread: 240, low: 1.5, flick: 0.012, count: 15, width: 0.023, ragged: 0.03 }); wear.fringe(m, H, 30, [[-54, 42, -68, 6, 0.018, 0.02], [-32, 48, -48, 20, 0.019, 0.026], [-10, 50, -28, 26, 0.019, 0.03], [10, 52, -8, 28, 0.019, 0.03], [32, 48, 46, 20, 0.019, 0.026], [52, 42, 70, 4, 0.018, 0.02]]); wear.sideLocks(m, H, 1.52, 0.012);
      wear.blouse(m, DEEP, 1.0); wear.bodice(m, { main: STEEL, trim: COPPER, inner: DEEP }, t => 1.34 + 0.07 * smooth(8, 50, t), { panel: 0.02, seam: 0.01, off: 0.017 }); trousers(m, hex('#3d3a48')); wear.belt(m, { main: hex('#3c2a22'), trim: COPPER }, { off: 0.026 }); scarf(m, VIOLET, 0.026);
      wear.skirt(m, rig, { main: VIOLET, trim: COPPER, inner: DEEP }, { hem: a => 0.58 - 0.1 * (0.5 - 0.5 * cos(a)), flare: 0.11, off: 0.02, pleats: 10, fold: 0.05, open: 0.6 });
      m.sheet({ nu: 40, closed: true, thick: 0.004, lining: DEEP, vs: [0, 0.3, 0.6, 0.86, 0.8601, 1], color: (u, v) => (v > 0.86 ? COPPER : VIOLET), w: p => { const o = smooth(0.1, 0.2, Math.abs(p[0])) * 0.4; return [B.chest, 1 - o, p[0] > 0 ? B.armL : B.armR, o]; }, f: (u, v) => { const a = u * PI * 2, x = sin(a), z = cos(a); return [x * lerp(0.07, 0.215, v ** 0.6), lerp(1.45, 1.3 + 0.04 * Math.abs(x), v), z * lerp(0.066, 0.155, v ** 0.55) - 0.014]; } });
      for (const s of [1, -1]) { wear.sleeve(m, s, { main: DEEP, trim: COPPER, inner: DEEP }, { from: -0.045, to: 0.42, off: v => 0.01 + 0.008 * v, edge: 0.92 }); wear.bracer(m, s, { main: STEEL, trim: COPPER }); boots(m, s, '#2e2630', 0.42); }
      addHands(m, hex('#4a3426'), MAT.LEATHER, 0.002);
      return end(m);
    },
  },
};
