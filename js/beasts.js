// Enemies of the mainland and the three bosses: joints, shapes and poses in the form creatures.js expects.
import { add, clamp, lerp, smooth } from './math.js';
import { MAT, cone, ellipsoid, hex, smax, smin } from './sculpt.js';

const { sin, cos, max, min, abs, PI } = Math;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));
const SIDES = [[1, 'L'], [-1, 'R']];
const four = (front, back) => SIDES.flatMap(([s, n]) => [['fore' + n, 'body', [s * front[0][0], front[0][1], front[0][2]]], ['shin' + n, 'fore' + n, [s * front[1][0], front[1][1], front[1][2]]], ['hind' + n, 'body', [s * back[0][0], back[0][1], back[0][2]]], ['hock' + n, 'hind' + n, [s * back[1][0], back[1][1], back[1][2]]]]);
const WOLF = [[[0.13, 0.66, 0.3], [0.14, 0.36, 0.27]], [[0.12, 0.68, -0.36], [0.13, 0.34, -0.47]]], HART = [[[0.36, 1.85, 0.75], [0.37, 1.0, 0.7]], [[0.34, 1.9, -0.85], [0.36, 1.02, -1.08]]];

export const MORE_JOINTS = {
  wolf: [['body', null, [0, 0.68, 0]], ['neck', 'body', [0, 0.78, 0.38]], ['head', 'neck', [0, 0.95, 0.6]], ['jaw', 'head', [0, 0.9, 0.66]], ['tail', 'body', [0, 0.74, -0.5]], ['tip', 'tail', [0, 0.66, -0.78]], ...four(...WOLF)],
  hart: [['body', null, [0, 1.9, 0]], ['neck', 'body', [0, 2.15, 0.95]], ['head', 'neck', [0, 3.0, 1.35]], ['tail', 'body', [0, 2.1, -1.2]], ...four(...HART)],
  kite: [['body', null, [0, 0.5, 0]], ['wingL', 'body', [0.16, 0.5, 0]], ['outL', 'wingL', [0.72, 0.5, -0.02]], ['wingR', 'body', [-0.16, 0.5, 0]], ['outR', 'wingR', [-0.72, 0.5, -0.02]], ['tail', 'body', [0, 0.48, -0.42]], ['tail2', 'tail', [0, 0.47, -0.85]], ['tail3', 'tail2', [0, 0.46, -1.28]]],
  muffle: [['body', null, [0, 0.9, 0]], ['head', 'body', [0, 1.5, 0.02]], ['armL', 'body', [0.2, 1.38, 0.02]], ['armR', 'body', [-0.2, 1.38, 0.02]], ['staff', 'armR', [-0.36, 1.0, 0.3]], ['bell', 'staff', [-0.36, 1.98, 0.42]], ['hem', 'body', [0, 0.8, 0]]],
  warden: [['hips', null, [0, 2.05, 0]], ['chest', 'hips', [0, 2.4, 0]], ['head', 'chest', [0, 3.5, 0.12]], ['armL', 'chest', [0.85, 3.25, 0]], ['foreL', 'armL', [1.1, 2.5, 0.02]], ['armR', 'chest', [-0.85, 3.25, 0]], ['foreR', 'armR', [-1.1, 2.5, 0.02]], ['legL', 'hips', [0.36, 1.95, 0]], ['shinL', 'legL', [0.42, 1.05, 0.04]], ['legR', 'hips', [-0.36, 1.95, 0]], ['shinR', 'legR', [-0.42, 1.05, 0.04]], ['cloth', 'hips', [0, 2.0, 0.28]], ['coils', 'chest', [0, 3.2, -0.45]]],
  hush: [['body', null, [0, 1.9, 0]], ['chest', 'body', [0, 2.3, 0]], ['head', 'chest', [0, 3.05, 0.04]], ['armL', 'chest', [0.32, 2.75, 0]], ['foreL', 'armL', [0.62, 2.25, 0.08]], ['armR', 'chest', [-0.32, 2.75, 0]], ['foreR', 'armR', [-0.62, 2.25, 0.08]], ['train', 'body', [0, 1.7, -0.05]], ['halo', 'chest', [0, 3.05, -0.35]], ['veil', 'head', [0, 3.2, -0.12]]],
};

export const MORE_BUILD = {
  wolf({ m, w, ball, rod, leaf }) {
    const FUR = hex('#a9bccb'), DEEP = hex('#4d6078'), PALE = hex('#eef6fb'), ICE = hex('#8fe0ff'), DARK = hex('#1d2633'), coat = (p, n) => mix(mix(FUR, DEEP, smooth(0.0, 0.9, n[1])), PALE, smooth(0.1, -0.8, n[1]));
    m.solid(p => smin(smin(ellipsoid(p, [0, 0.72, 0.24], [0.17, 0.2, 0.25]), ellipsoid(p, [0, 0.72, -0.32], [0.14, 0.155, 0.23]), 0.12), ellipsoid(p, [0, 0.7, -0.04], [0.13, 0.15, 0.28]), 0.08), [-0.24, 0.45, -0.62], [0.24, 0.98, 0.56], 0.022, { color: coat, mat: MAT.CLOTH, w: w('body') });
    m.solid(p => cone(p, [0, 0.76, 0.36], [0, 0.95, 0.6], 0.135, 0.095), [-0.2, 0.55, 0.15], [0.2, 1.1, 0.75], 0.02, { color: coat, mat: MAT.CLOTH, w: w('neck') });
    m.solid(p => { let d = smin(ellipsoid(p, [0, 0.98, 0.65], [0.1, 0.095, 0.115]), cone(p, [0, 0.965, 0.72], [0, 0.93, 0.89], 0.058, 0.032), 0.05); for (const s of [1, -1]) d = smin(d, cone(p, [s * 0.05, 1.02, 0.7], [s * 0.032, 0.985, 0.8], 0.018, 0.01), 0.02); return d; }, [-0.14, 0.84, 0.5], [0.14, 1.12, 0.95], 0.0125, { color: coat, mat: MAT.CLOTH, w: w('head') });
    rod('jaw', [0, 0.905, 0.69], [0, 0.885, 0.85], 0.034, 0.017, PALE, MAT.CLOTH, 0.01); ball('head', [0, 0.945, 0.912], [0.018, 0.014, 0.014], DARK, MAT.LEATHER);
    for (const s of [1, -1]) {
      ball('head', [s * 0.062, 0.992, 0.735], [0.02, 0.014, 0.014], ICE, MAT.GEM); leaf('head', [[s * 0.062, 1.05, 0.63], [s * 0.085, 1.14, 0.61], [s * 0.095, 1.24, 0.585]], 0.043, DEEP, DARK, { thick: 0.4 });
      for (const [z, y] of [[0.84, 0.905], [0.79, 0.905]]) leaf('head', [[s * 0.024, y + 0.01, z], [s * 0.025, y - 0.015, z + 0.004], [s * 0.022, y - 0.045, z + 0.004]], 0.008, PALE, PALE, { thick: 1 });
      for (const [bone, low, [a, b], foot] of [['fore', 'shin', WOLF[0], 0.31], ['hind', 'hock', WOLF[1], -0.41]]) {
        const n = s > 0 ? 'L' : 'R', A = [s * a[0], a[1], a[2]], K = [s * b[0], b[1], b[2]], F = [s * b[0], 0.05, foot];
        rod(bone + n, A, K, bone === 'hind' ? 0.095 : 0.078, 0.046, FUR, MAT.CLOTH, 0.02); rod(low + n, K, F, 0.043, 0.032, PALE, MAT.CLOTH, 0.013); ball(low + n, [F[0], 0.04, foot + 0.035], [0.05, 0.036, 0.075], PALE);
        for (const k of [-1, 0, 1]) leaf(low + n, [[F[0] + k * 0.026, 0.045, foot + 0.09], [F[0] + k * 0.03, 0.035, foot + 0.12], [F[0] + k * 0.032, 0.008, foot + 0.14]], 0.011, ICE, PALE, { thick: 0.9, mat: MAT.GEM });
      }
    }
    for (let k = 0; k < 34; k++) { const a = (k % 9) / 8 * 3.6 - 1.8, r = Math.floor(k / 9), z = 0.6 - r * 0.13, y = 0.93 - r * 0.05; leaf(r < 2 ? 'neck' : 'body', [[sin(a) * 0.09, y + cos(a) * 0.08, z], [sin(a) * 0.17, y + cos(a) * 0.16, z - 0.09], [sin(a) * (0.2 + r * 0.01), y + cos(a) * 0.2 - 0.02, z - 0.24]], 0.042, k % 3 ? FUR : DEEP, PALE); } // mane
    for (let k = 0; k < 9; k++) { const z = 0.22 - k * 0.085; leaf('body', [[0, 0.88, z], [0.01 * (k % 3 - 1), 0.96, z - 0.05], [0, 0.98 - k * 0.006, z - 0.15]], 0.036, DEEP, ICE, { thick: 0.5 }); }
    for (let k = 0; k < 12; k++) { const a = k * 2.4, r = 0.035 + (k % 3) * 0.012, o = k < 5 ? 0 : 0.2; leaf(k < 5 ? 'tail' : 'tip', [[sin(a) * r * 0.5, 0.74 - o * 0.3 + cos(a) * r * 0.5, -0.5 - o], [sin(a) * r * 1.8, 0.69 - o * 0.35 + cos(a) * r * 1.6, -0.68 - o], [sin(a) * r, 0.6 - o * 0.35 + cos(a) * r, -0.88 - o]], 0.05, k % 2 ? DEEP : FUR, PALE); }
  },

  hart({ m, w, ball, rod, leaf }) {
    const FUR = hex('#dfe9f1'), DEEP = hex('#7d95ae'), PALE = hex('#ffffff'), ICE = hex('#7fd8ff'), DARK = hex('#2b3a4e'), GOLD = hex('#c9a45a'), coat = (p, n) => mix(mix(FUR, DEEP, 0.35 + 0.35 * sin(p[2] * 6 + p[1] * 3) * smooth(-0.2, 0.8, n[1])), PALE, smooth(0.2, -0.7, n[1]));
    m.solid(p => smin(smin(ellipsoid(p, [0, 1.95, 0.65], [0.46, 0.55, 0.62]), ellipsoid(p, [0, 1.98, -0.78], [0.42, 0.45, 0.6]), 0.3), ellipsoid(p, [0, 1.92, -0.05], [0.38, 0.42, 0.75]), 0.2), [-0.62, 1.2, -1.5], [0.62, 2.65, 1.4], 0.055, { color: coat, mat: MAT.CLOTH, w: w('body') });
    m.solid(p => smin(cone(p, [0, 2.12, 0.92], [0, 2.95, 1.3], 0.36, 0.2), cone(p, [0, 1.95, 1.05], [0, 2.5, 1.3], 0.2, 0.12), 0.15), [-0.5, 1.6, 0.4], [0.5, 3.2, 1.7], 0.045, { color: coat, mat: MAT.CLOTH, w: w('neck') });
    m.solid(p => smin(smin(ellipsoid(p, [0, 3.08, 1.42], [0.18, 0.2, 0.24]), cone(p, [0, 3.0, 1.55], [0, 2.8, 1.93], 0.125, 0.08), 0.08), ellipsoid(p, [0, 2.82, 1.95], [0.085, 0.075, 0.07]), 0.04), [-0.28, 2.6, 1.1], [0.28, 3.36, 2.1], 0.028, { color: coat, mat: MAT.CLOTH, w: w('head') });
    ball('head', [0, 2.86, 2.015], [0.055, 0.035, 0.03], DARK, MAT.LEATHER); ball('neck', [0, 2.2, 1.42], [0.1, 0.13, 0.07], ICE, MAT.GEM); rod('neck', [-0.3, 2.42, 1.2], [0, 2.27, 1.44], 0.03, 0.03, GOLD, MAT.METAL); rod('neck', [0.3, 2.42, 1.2], [0, 2.27, 1.44], 0.03, 0.03, GOLD, MAT.METAL);
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R'; ball('head', [s * 0.15, 3.1, 1.56], [0.03, 0.04, 0.045], ICE, MAT.GEM); leaf('head', [[s * 0.13, 3.2, 1.32], [s * 0.32, 3.26, 1.24], [s * 0.46, 3.2, 1.16]], 0.075, DEEP, FUR);
      for (const [bone, low, [a, b], foot] of [['fore', 'shin', HART[0], 0.76], ['hind', 'hock', HART[1], -0.98]]) {
        const A = [s * a[0], a[1], a[2]], K = [s * b[0], b[1], b[2]], F = [s * b[0], 0.2, foot]; rod(bone + n, A, K, bone === 'hind' ? 0.27 : 0.22, 0.105, FUR, MAT.CLOTH, 0.05); rod(low + n, K, F, 0.1, 0.075, DEEP, MAT.CLOTH, 0.03);
        for (const e of [-1, 1]) m.solid(p => smax(cone(p, [F[0] + e * 0.05, 0.2, foot], [F[0] + e * 0.065, 0.05, foot + 0.07], 0.065, 0.09), -p[1], 0.01), [F[0] + e * 0.06 - 0.18, -0.03, foot - 0.15], [F[0] + e * 0.06 + 0.18, 0.32, foot + 0.25], 0.026, { color: DARK, mat: MAT.LEATHER, w: w(low + n) });
        for (let k = 0; k < 7; k++) { const t = k / 7 * 2 * PI; leaf(low + n, [[F[0] + sin(t) * 0.07, 0.42, foot + cos(t) * 0.07], [F[0] + sin(t) * 0.14, 0.28, foot + cos(t) * 0.14], [F[0] + sin(t) * 0.19, 0.12, foot + cos(t) * 0.19]], 0.055, FUR, PALE); }
      }
      // Antlers of ice, tine by tine
      const beam = [[s * 0.09, 3.24, 1.38], [s * 0.32, 3.62, 1.2], [s * 0.72, 3.98, 1.02], [s * 0.98, 4.45, 1.1], [s * 0.92, 4.95, 1.3]]; m.lock(beam, { width: 0.075, thick: 0.9, root: DEEP, tip: ICE, away: () => [0, 3, 1.4], n: 18, blunt: 0.8, sharp: 5, mat: MAT.GEM, w: w('head') });
      for (const [i, dx, dy, dz, l] of [[1, 0.1, 0.35, 0.5, 0.6], [1, 0.5, 0.1, -0.4, 0.45], [2, 0.55, 0.45, 0.25, 0.65], [2, -0.1, 0.8, -0.3, 0.6], [3, 0.6, 0.5, -0.1, 0.55], [3, -0.2, 0.7, 0.55, 0.6], [4, 0.45, 0.35, 0.2, 0.35]]) { const o = beam[i]; m.lock([o, add(o, [s * dx * 0.5 * l, dy * 0.4 * l, dz * 0.5 * l]), add(o, [s * dx * l, dy * l, dz * l])], { width: 0.05, thick: 0.9, root: ICE, tip: PALE, away: () => [0, 3, 1.4], n: 9, blunt: 0.8, sharp: 3, mat: MAT.GEM, w: w('head') }); }
    }
    for (let k = 0; k < 60; k++) { const a = (k % 12) / 11 * 4.6 - 2.3, r = Math.floor(k / 12), y = 2.95 - r * 0.2, z = 1.3 - r * 0.1; leaf(r < 4 ? 'neck' : 'body', [[sin(a) * (0.17 + r * 0.04), y + cos(a) * 0.1, z + cos(a) * -0.16], [sin(a) * (0.36 + r * 0.045), y - 0.1, z + cos(a) * -0.32], [sin(a) * (0.4 + r * 0.05), y - 0.5 - (k % 3) * 0.08, z + cos(a) * -0.35 + 0.05]], 0.1, k % 3 ? FUR : DEEP, PALE); }
    for (let k = 0; k < 12; k++) { const z = 0.7 - k * 0.15; leaf('body', [[0, 2.44 - k * 0.01, z], [0.05 * (k % 3 - 1), 2.62 + (k % 2) * 0.1, z - 0.06], [0.04 * (k % 3 - 1), 2.72 + (k % 2) * 0.2 - k * 0.012, z - 0.16]], 0.075, DEEP, ICE, { mat: MAT.GEM, thick: 0.8 }); } // a ridge of icicles
    for (let k = 0; k < 9; k++) { const a = k * 2.4; leaf('tail', [[0, 2.15, -1.25], [sin(a) * 0.13, 2.1 + cos(a) * 0.08, -1.5], [sin(a) * 0.12, 1.75 + cos(a) * 0.1, -1.7]], 0.09, FUR, PALE); }
  },

  kite({ m, w, ball, rod, leaf }) {
    const TOP = hex('#3a3358'), BELLY = hex('#c9bfe6'), LIT = hex('#b48cff'), DARK = hex('#191528');
    m.solid(p => smin(ellipsoid(p, [0, 0.5, 0], [0.2, 0.1, 0.42]), ellipsoid(p, [0, 0.51, 0.3], [0.15, 0.085, 0.16]), 0.08), [-0.28, 0.35, -0.5], [0.28, 0.66, 0.54], 0.02, { color: (p, n) => mix(BELLY, TOP, smooth(-0.25, 0.2, n[1])), mat: MAT.CLOTH, w: w('body') });
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R', wing = (bone, u0, u1) => m.sheet({ nu: 14, nv: 18, thick: 0.03, mat: MAT.CLOTH, w: w(bone), ref: [0, -9, 0], color: (u, v) => { const q = lerp(u0, u1, u), vein = abs(sin((v - 0.5) * 16 + q * 7)); return v < 0.06 || v > 0.94 ? DARK : vein < 0.13 ? LIT : mix(TOP, DARK, q * 0.6); }, f: (u, v) => { const q = lerp(u0, u1, u), front = 0.36 - q * 0.34 - q * q * 0.18, back = -0.4 + 0.12 * sin(q * PI) - q * q * 0.3 + 0.03 * sin(q * 26); return [s * (0.12 + q * 1.3), 0.52 + 0.05 * sin(q * 2.4) + 0.05 * (1 - (2 * v - 1) ** 2) * (1 - q), lerp(front, back, v)]; } });
      wing('wing' + n, 0, 0.48); wing('out' + n, 0.46, 1); ball('body', [s * 0.1, 0.545, 0.38], [0.026, 0.02, 0.032], LIT, MAT.GEM); leaf('body', [[s * 0.09, 0.5, 0.42], [s * 0.13, 0.47, 0.55], [s * 0.07, 0.44, 0.66]], 0.045, TOP, LIT); // horns that guide the air
      for (let k = 0; k < 3; k++) ball('body', [s * 0.07, 0.575 - k * 0.012, 0.1 - k * 0.15], [0.02, 0.012, 0.035], LIT, MAT.GEM);
    }
    for (const [bone, a, b, ra, rb] of [['tail', [0, 0.49, -0.38], [0, 0.48, -0.86], 0.05, 0.034], ['tail2', [0, 0.48, -0.84], [0, 0.47, -1.3], 0.034, 0.022], ['tail3', [0, 0.47, -1.27], [0, 0.46, -1.72], 0.022, 0.012]]) rod(bone, a, b, ra, rb, TOP, MAT.CLOTH, 0.012);
    for (const t of [-0.5, 0, 0.5]) leaf('tail3', [[0, 0.46, -1.68], [sin(t) * 0.14, 0.5, -1.86], [sin(t) * 0.24, 0.46, -2.08]], 0.045, LIT, hex('#ffffff'), { mat: MAT.GEM });
  },

  muffle({ m, w, ball, rod, leaf }) {
    const FELT = hex('#6b6a78'), DARK = hex('#33323f'), PALE = hex('#d8d5dd'), RED = hex('#8d3a44'), BRASS = hex('#b9974f');
    for (const [bone, y0, y1, r0, r1, c, folds] of [['hem', 1.0, 0.03, 0.17, 0.44, DARK, 13], ['body', 1.42, 0.5, 0.17, 0.36, FELT, 11]]) m.sheet({ nu: 44, nv: 16, closed: true, thick: 0.02, mat: MAT.CLOTH, w: w(bone), ref: [0, 0.9, 0], lining: DARK, color: (u, v) => (v > 0.93 ? RED : mix(c, DARK, 0.35 * (0.5 + 0.5 * sin(u * 2 * PI * folds)))), f: (u, v) => { const a = u * 2 * PI, r = lerp(r0, r1, v ** 0.8) * (1 + 0.07 * v * sin(a * folds)); return [sin(a) * r, lerp(y0, y1, v) + 0.02 * v * sin(a * 5), cos(a) * r * 0.9]; } });
    m.solid(p => smin(ellipsoid(p, [0, 1.36, 0], [0.22, 0.12, 0.16]), ellipsoid(p, [0, 1.2, 0], [0.17, 0.2, 0.14]), 0.08), [-0.3, 0.95, -0.22], [0.3, 1.52, 0.22], 0.025, { color: FELT, mat: MAT.CLOTH, w: w('body') });
    // A hood stuffed with wool where the face should be, and a scarf wound over it
    m.solid(p => smax(smin(ellipsoid(p, [0, 1.64, -0.01], [0.155, 0.18, 0.165]), cone(p, [0, 1.76, -0.04], [0, 1.93, -0.17], 0.09, 0.025), 0.06), -ellipsoid(p, [0, 1.62, 0.17], [0.1, 0.125, 0.1]), 0.02), [-0.22, 1.4, -0.3], [0.22, 2.0, 0.22], 0.017, { color: (p, n) => mix(FELT, DARK, 0.3 * (0.5 + 0.5 * sin(p[1] * 50))), mat: MAT.CLOTH, w: w('head') });
    ball('head', [0, 1.62, 0.055], [0.105, 0.12, 0.08], PALE); for (let k = 0; k < 9; k++) { const y = 1.53 + k * 0.022; leaf('head', [[-0.1, y, 0.085], [0, y + 0.012 * (k % 2 ? 1 : -1), 0.142], [0.1, y + 0.02 * (k % 3 - 1), 0.085]], 0.017, PALE, hex('#aeb0bb'), { n: 8, blunt: 0.9, sharp: 9 }); }
    for (let k = 0; k < 3; k++) m.sheet({ nu: 26, nv: 5, closed: true, thick: 0.02, mat: MAT.CLOTH, w: w('head'), ref: [0, 1.45, 0], color: k % 2 ? RED : mix(RED, DARK, 0.3), f: (u, v) => { const a = u * 2 * PI; return [sin(a) * (0.15 + 0.03 * sin(v * PI)), 1.41 + k * 0.045 + v * 0.055 + 0.02 * sin(a + k * 2), cos(a) * (0.14 + 0.03 * sin(v * PI)) + 0.01]; } });
    leaf('body', [[0.06, 1.43, 0.15], [0.1, 1.2, 0.21], [0.12, 0.86, 0.26]], 0.055, RED, DARK, { blunt: 0.9, sharp: 9 });
    for (const [s, bone, hand] of [[1, 'armL', [0.34, 1.02, 0.24]], [-1, 'armR', [-0.36, 1.0, 0.28]]]) { m.sheet({ nu: 16, nv: 8, closed: true, thick: 0.018, mat: MAT.CLOTH, w: w(bone), ref: [s * 0.28, 1.2, 0.12], lining: DARK, color: (u, v) => (v > 0.88 ? RED : FELT), f: (u, v) => { const a = u * 2 * PI, r = 0.075 + v * 0.055, c = [lerp(s * 0.19, hand[0], v), lerp(1.38, hand[1] + 0.05, v), lerp(0.02, hand[2] - 0.03, v)]; return [c[0] + sin(a) * r, c[1] + cos(a) * r * 0.7, c[2] + cos(a) * r * 0.7]; } }); ball(bone, hand, [0.05, 0.05, 0.05], PALE); }
    rod('staff', [-0.36, 0.1, 0.24], [-0.36, 2.15, 0.34], 0.024, 0.02, hex('#4b382c')); m.lock([[-0.36, 2.12, 0.33], [-0.36, 2.28, 0.4], [-0.36, 2.2, 0.52], [-0.36, 2.06, 0.46]], { width: 0.022, thick: 1, root: hex('#4b382c'), tip: BRASS, away: () => [0, 2.1, 0.4], n: 12, blunt: 0.9, sharp: 9, mat: MAT.LEATHER, w: w('staff') });
    m.sheet({ nu: 20, vs: [0, 0.08, 0.3, 0.6, 0.85, 1], closed: true, thick: 0.012, mat: MAT.METAL, w: w('bell'), ref: [-0.36, 1.85, 0.44], color: (u, v) => (v > 0.8 ? BRASS : mix(BRASS, DARK, 0.25)), f: (u, v) => { const a = u * 2 * PI, r = [0.012, 0.05, 0.08, 0.092, 0.115, 0.145][Math.round([0, 0.08, 0.3, 0.6, 0.85, 1].reduce((b, q, i) => (abs(q - v) < abs([0, 0.08, 0.3, 0.6, 0.85, 1][b] - v) ? i : b), 0))]; return [-0.36 + sin(a) * r, 2.04 - v * 0.26, 0.45 + cos(a) * r]; } }); m.sheet({ nu: 16, nv: 5, closed: true, thick: 0.02, mat: MAT.CLOTH, w: w('bell'), ref: [-0.36, 1.85, 0.45], color: PALE, f: (u, v) => { const a = u * 2 * PI, r = 0.125 + 0.02 * sin(v * PI); return [-0.36 + sin(a) * r, 1.84 - v * 0.1, 0.45 + cos(a) * r]; } }); // the bell is wrapped, too
  },

  warden({ m, w, ball, rod }) {
    const BR = hex('#6d5a48'), TOP = hex('#c8834e'), VERD = hex('#3f7f7c'), IRON = hex('#3a3f4c'), CLOTH = hex('#41305e'), LIT = hex('#b794ff'), DARK = hex('#14121c');
    const plate = (p, n) => mix(mix(BR, TOP, smooth(0, 0.85, n[1])), VERD, smooth(0.45, 0.95, 0.5 + 0.5 * sin(p[0] * 7 + p[1] * 5) * cos(p[2] * 8 + p[1] * 3)) * 0.7), metal = (bone, f, lo, hi, cell, color = plate) => m.solid(f, lo, hi, cell, { color, mat: MAT.METAL, w: w(bone) });
    metal('chest', p => { const q = [abs(p[0]), p[1], p[2]]; let d = smin(ellipsoid(p, [0, 3.0, 0], [0.8, 0.58, 0.52]), ellipsoid(p, [0, 2.45, 0.02], [0.5, 0.38, 0.38]), 0.16); d = smin(d, cone(p, [0, 3.25, 0.42], [0, 2.4, 0.42], 0.06, 0.04), 0.12); d = smin(d, ellipsoid(q, [0.34, 3.08, 0.34], [0.33, 0.28, 0.2]), 0.1); return smax(d, -ellipsoid(p, [0, 3.62, 0.05], [0.34, 0.24, 0.32]), 0.04); }, [-0.95, 1.95, -0.65], [0.95, 3.75, 0.7], 0.058);
    m.solid(p => max(abs(Math.hypot(p[0], p[1] - 2.95) - 0.19) - 0.045, abs(p[2] - 0.56) - 0.05), [-0.3, 2.65, 0.45], [0.3, 3.25, 0.68], 0.03, { color: TOP, mat: MAT.METAL, w: w('chest') }); ball('chest', [0, 2.95, 0.55], [0.15, 0.15, 0.07], LIT, MAT.GEM);
    metal('hips', p => smax(ellipsoid(p, [0, 2.08, 0], [0.5, 0.24, 0.4]), 1.9 - p[1], 0.03), [-0.6, 1.8, -0.5], [0.6, 2.4, 0.5], 0.05, IRON);
    for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * PI + PI / 10; if (cos(a) > 0.92) continue; m.sheet({ nu: 6, nv: 6, thick: 0.03, mat: MAT.METAL, w: w('hips'), ref: [0, 1.8, 0], color: (u, v) => (v > 0.84 ? TOP : mix(BR, VERD, v * 0.8)), f: (u, v) => { const t = a + (u - 0.5) * 0.6 * (1 - v * v * 0.3); return [sin(t) * (0.5 + v * 0.2), 2.1 - v * 0.68, cos(t) * (0.41 + v * 0.2)]; } }); }
    m.sheet({ nu: 10, nv: 16, thick: 0.015, mat: MAT.CLOTH, w: w('cloth'), ref: [0, 1.6, 0], color: (u, v) => (abs(u - 0.5) > 0.42 ? TOP : abs(u - 0.5) < 0.05 ? LIT : CLOTH), f: (u, v) => [(u - 0.5) * (0.46 + v * 0.1), 2.05 - v * (1.35 + 0.1 * sin(u * 21) + 0.08 * sin(u * 47)), 0.42 + v * 0.12 + 0.03 * sin(u * 9 + v * 5)] });
    // A helmet like a closed gate, with light behind the bars
    metal('head', p => { let d = smin(ellipsoid(p, [0, 3.82, 0.08], [0.29, 0.36, 0.32]), cone(p, [0, 3.62, 0.14], [0, 3.5, 0.12], 0.25, 0.23), 0.08); d = smax(d, -ellipsoid(p, [0, 3.76, 0.1], [0.23, 0.3, 0.25]), 0.02); const x = ((abs(p[0]) + 0.034) % 0.068) - 0.034; return smax(d, -max(abs(x) - 0.018, abs(p[1] - 3.76) - 0.15, abs(p[0]) - 0.17, 0.1 - p[2]), 0.006); }, [-0.36, 3.2, -0.3], [0.36, 4.26, 0.48], 0.026); ball('head', [0, 3.74, 0.14], [0.2, 0.22, 0.17], LIT, MAT.GEM, 0.05);
    for (const s of [1, -1]) m.lock([[s * 0.24, 3.95, 0.06], [s * 0.5, 4.12, 0.02], [s * 0.62, 4.5, 0.0]], { width: 0.075, thick: 0.8, root: BR, tip: TOP, away: () => [0, 3.8, 0], n: 12, mat: MAT.METAL, w: w('head') });
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R', arm = 'arm' + n, fore = 'fore' + n, leg = 'leg' + n, shin = 'shin' + n;
      for (let k = 0; k < 3; k++) metal(arm, p => smax(ellipsoid(p, [s * (0.95 + k * 0.05), 3.36 - k * 0.19, 0], [0.42 - k * 0.04, 0.34, 0.42 - k * 0.03]), 3.3 - k * 0.2 - p[1], 0.03), [s * 0.98 - 0.55, 2.8, -0.52], [s * 0.98 + 0.55, 3.8, 0.52], 0.056);
      for (let k = 0; k < 3; k++) m.lock([[s * (0.98 + k * 0.1), 3.62 - k * 0.06, -0.12 + k * 0.1], [s * (1.08 + k * 0.13), 3.85 - k * 0.09, -0.16 + k * 0.1], [s * (1.12 + k * 0.17), 4.05 - k * 0.14, -0.2 + k * 0.1]], { width: 0.06, thick: 0.9, root: TOP, tip: LIT, away: () => [s, 3.3, 0], n: 8, mat: MAT.METAL, w: w(arm) });
      rod(arm, [s * 0.92, 3.2, 0], [s * 1.1, 2.55, 0], 0.18, 0.14, IRON, MAT.METAL, 0.05); metal(fore, p => smin(cone(p, [s * 1.1, 2.46, 0], [s * 1.18, 1.86, 0.08], 0.21, 0.18), ellipsoid(p, [s * 1.1, 2.5, -0.09], [0.15, 0.18, 0.17]), 0.08), [s * 1.14 - 0.36, 1.6, -0.36], [s * 1.14 + 0.36, 2.76, 0.38], 0.05); ball(fore, [s * 1.18, 1.72, 0.12], [0.16, 0.15, 0.16], IRON, MAT.METAL, 0.045);
      rod(leg, [s * 0.36, 1.9, 0], [s * 0.42, 1.1, 0.02], 0.25, 0.19, IRON, MAT.METAL, 0.06); metal(shin, p => { let d = smin(cone(p, [s * 0.42, 0.95, 0.02], [s * 0.43, 0.32, -0.02], 0.22, 0.17), ellipsoid(p, [s * 0.42, 1.08, 0.12], [0.18, 0.2, 0.14]), 0.08); return smin(d, smax(ellipsoid(p, [s * 0.44, 0.1, 0.14], [0.2, 0.18, 0.4]), -p[1], 0.02), 0.1); }, [s * 0.43 - 0.36, -0.06, -0.34], [s * 0.43 + 0.36, 1.4, 0.68], 0.052);
    }
    for (let k = 0; k < 3; k++) { const x = (k - 1) * 0.34; rod('coils', [x, 3.0, -0.52], [x * 1.25, 4.3 + (k === 1 ? 0.4 : 0), -0.75], 0.07, 0.035, IRON, MAT.METAL, 0.03); for (let j = 0; j < 4; j++) { const t = 0.35 + j * 0.16; m.solid(p => { const c = [x * (1 + 0.25 * t), 3.0 + (1.3 + (k === 1 ? 0.4 : 0)) * t, -0.52 - 0.23 * t]; return max(Math.hypot(p[0] - c[0], p[2] - c[2]) - 0.13, abs(p[1] - c[1]) - 0.035); }, [x * 1.2 - 0.25, 3.0 + 1.3 * t - 0.12, -0.95], [x * 1.2 + 0.25, 3.0 + 1.7 * t + 0.12, -0.35], 0.035, { color: TOP, mat: MAT.METAL, w: w('coils') }); } ball('coils', [x * 1.25, 4.36 + (k === 1 ? 0.4 : 0), -0.76], [0.08, 0.08, 0.08], LIT, MAT.GEM); }
    // The bar of the gate, carried like a hammer
    rod('foreR', [-1.18, 1.72, -1.0], [-1.18, 1.72, 2.0], 0.065, 0.065, DARK, MAT.METAL, 0.035); metal('foreR', p => { const q = [abs(p[0] + 1.18) - 0.24, abs(p[1] - 1.72) - 0.42, abs(p[2] - 2.05) - 0.26]; return Math.hypot(...q.map(v => max(v, 0))) + min(0, max(...q)) - 0.04; }, [-1.6, 1.15, 1.6], [-0.76, 2.3, 2.5], 0.055, (p, n) => (abs(p[1] - 1.72) > 0.3 ? TOP : BR)); for (const s of [1, -1]) ball('foreR', [-1.18, 1.72 + s * 0.48, 2.05], [0.13, 0.05, 0.13], LIT, MAT.GEM);
  },

  hush({ m, w, ball, rod, leaf }) {
    const NIGHT = hex('#1b2440'), DEEP = hex('#0c1122'), PALE = hex('#dfe8f2'), LIT = hex('#9fe6ff'), SILVER = hex('#aebccd'), veil = (u, v, k = 0) => mix(NIGHT, DEEP, 0.5 + 0.5 * sin(u * 40 + k));
    for (const [bone, y0, y1, r0, r1, n, back] of [['train', 1.95, -0.05, 0.24, 0.95, 9, 0.75], ['body', 2.35, 0.9, 0.22, 0.6, 7, 0.25], ['chest', 2.72, 1.75, 0.2, 0.42, 5, 0.05]]) m.sheet({ nu: 60, nv: 20, closed: true, thick: 0.02, mat: MAT.CLOTH, w: w(bone), ref: [0, 1.6, 0], lining: DEEP, color: (u, v) => (v > 0.95 ? LIT : mix(veil(u, v, y0), PALE, 0.12 * smooth(0.5, 1, v) * (0.5 + 0.5 * sin(u * 2 * PI * n * 3)))), f: (u, v) => { const a = u * 2 * PI, r = lerp(r0, r1, v ** 0.75) * (1 + 0.1 * v * sin(a * n) + 0.04 * v * sin(a * n * 2.7)), b = (0.5 - 0.5 * cos(a)); return [sin(a) * r, lerp(y0, y1, v) + 0.16 * v * sin(a * n + 1), cos(a) * r * 0.85 - b * v * v * back]; } });
    m.solid(p => smin(smin(ellipsoid(p, [0, 2.62, 0], [0.29, 0.26, 0.19]), ellipsoid(p, [0, 2.3, 0], [0.19, 0.3, 0.15]), 0.1), cone(p, [0, 2.75, 0], [0, 3.0, 0.02], 0.09, 0.07), 0.06), [-0.4, 1.95, -0.3], [0.4, 3.08, 0.3], 0.03, { color: NIGHT, mat: MAT.CLOTH, w: w('chest') });
    // The mask: two closed eyes, and no mouth at all
    m.solid(p => { let d = smin(ellipsoid(p, [0, 3.22, 0.03], [0.165, 0.225, 0.16]), ellipsoid(p, [0, 3.08, 0.07], [0.09, 0.1, 0.09]), 0.08); d = smin(d, cone(p, [0, 3.29, 0.175], [0, 3.16, 0.205], 0.018, 0.026), 0.05); for (const s of [1, -1]) d = smax(d, -ellipsoid(p, [s * 0.068, 3.24, 0.215], [0.052, 0.028, 0.045]), 0.02); return d; }, [-0.24, 2.9, -0.2], [0.24, 3.52, 0.28], 0.016, { color: (p, n) => mix(PALE, SILVER, smooth(0.35, 0.9, abs(n[0]))), mat: MAT.METAL, w: w('head') });
    for (const s of [1, -1]) { m.lock([[s * 0.022, 3.235, 0.19], [s * 0.068, 3.215, 0.19], [s * 0.115, 3.24, 0.155]], { width: 0.007, thick: 0.6, root: LIT, tip: LIT, away: () => [0, 3.2, 0], n: 8, blunt: 0.9, sharp: 8, mat: MAT.GEM, w: w('head') }); for (let k = 0; k < 3; k++) m.lock([[s * (0.05 + k * 0.03), 3.205, 0.186 - k * 0.01], [s * (0.055 + k * 0.032), 3.13 - k * 0.012, 0.178 - k * 0.012], [s * (0.05 + k * 0.03), 3.05 - k * 0.025, 0.15 - k * 0.01]], { width: 0.0055, thick: 0.6, root: LIT, tip: NIGHT, away: () => [0, 3.15, 0], n: 6, mat: MAT.GEM, w: w('head') }); }
    for (let k = 0; k < 30; k++) { const a = lerp(0.75, 2 * PI - 0.75, k / 29), r = sin(k * 5.1) * 0.5 + 0.5; leaf('veil', [[sin(a) * 0.12, 3.42, cos(a) * 0.12 - 0.01], [sin(a) * 0.24, 3.22, cos(a) * 0.23 - 0.03], [sin(a) * (0.3 + r * 0.08), 2.7, cos(a) * 0.28 - 0.12], [sin(a) * (0.34 + r * 0.16), 2.05 - r * 0.45, cos(a) * 0.26 - 0.26]], 0.062, NIGHT, r > 0.6 ? LIT : DEEP, { n: 18, blunt: 0.6 }); }
    leaf('veil', [[0, 3.4, 0.13], [0, 3.52, 0.02], [0, 3.4, -0.16]], 0.13, DEEP, NIGHT);
    for (const s of [1, -1]) {
      const n = s > 0 ? 'L' : 'R'; m.sheet({ nu: 18, nv: 8, closed: true, thick: 0.015, mat: MAT.CLOTH, w: w('arm' + n), ref: [s * 0.47, 2.5, 0.04], color: (u, v) => veil(u, v), f: (u, v) => { const a = u * 2 * PI, r = 0.1 + v * 0.05; return [lerp(s * 0.27, s * 0.62, v) + sin(a) * r * 0.7, lerp(2.76, 2.25, v) + sin(a) * s * r * 0.7, lerp(0, 0.08, v) + cos(a) * r]; } });
      m.sheet({ nu: 24, nv: 12, closed: true, thick: 0.015, mat: MAT.CLOTH, w: w('fore' + n), ref: [s * 0.8, 2.0, 0.2], lining: DEEP, color: (u, v) => (v > 0.93 ? LIT : veil(u, v)), f: (u, v) => { const a = u * 2 * PI, r = 0.13 + v * v * 0.2, low = (0.5 - 0.5 * cos(a)) * v * v; return [lerp(s * 0.6, s * 0.92, v) + sin(a) * r * 0.55, lerp(2.27, 1.82, v) + cos(a) * r * 0.6 - low * 0.95, lerp(0.08, 0.34, v) + cos(a) * r * 0.6]; } });
      for (let k = 0; k < 4; k++) { const o = (k - 1.5) * 0.045; m.lock([[s * 0.86, 1.88, 0.3 + o * 0.3], [s * (0.96 + o * 0.4), 1.74, 0.42 + o], [s * (0.98 + o * 0.6), 1.56, 0.48 + o * 1.3], [s * (0.95 + o * 0.6), 1.4, 0.48 + o * 1.4]], { width: 0.021, thick: 0.9, root: PALE, tip: SILVER, away: () => [s * 0.7, 1.7, 0.2], n: 10, blunt: 0.8, sharp: 3, mat: MAT.METAL, w: w('fore' + n) }); }
    }
    // Around the head hang bells without clappers
    for (let k = 0; k < 40; k++) { const a = k / 40 * 2 * PI, b = (k + 1) / 40 * 2 * PI, P = t => [sin(t) * 0.85, 3.1 + cos(t) * 0.85, -0.38]; rod('halo', P(a), P(b), 0.018, 0.018, SILVER, MAT.METAL, 0.012); }
    for (let k = 0; k < 9; k++) { const a = (k - 4) * 0.62, c = [sin(a) * 0.85, 3.1 + cos(a) * 0.85, -0.38], R = [0.012, 0.045, 0.07, 0.08, 0.115]; m.sheet({ nu: 12, vs: [0, 0.25, 0.5, 0.75, 1], closed: true, thick: 0.01, mat: MAT.METAL, w: w('halo'), ref: [c[0], c[1] - 0.1, c[2]], color: (u, v) => (v > 0.8 ? LIT : SILVER), f: (u, v) => { const t = u * 2 * PI, r = R[Math.round(v * 4)]; return [c[0] + sin(t) * r, c[1] - v * 0.2, c[2] + cos(t) * r]; } }); }
  },
};

// Four legs: a walk that turns into a gallop, scaled by how long the legs are
function quadruped(e, t, run, pace, reach) {
  const p = e.stride * pace, s = sin(p), c = cos(p), b = sin(t * 1.6), leg = (o, k = 1) => [sin(p + o) * run * reach * k, 0, 0], bend = o => [max(0, cos(p + o)) * run * reach * 1.1, 0, 0];
  return { y: abs(s) * run * 0.05, body: [c * run * 0.08, 0, 0], neck: [-0.05 + b * 0.04 + run * 0.18 - c * run * 0.1, sin(t * 0.5) * 0.3 * (1 - run), 0], head: [0.1 - run * 0.1, sin(t * 0.7) * 0.2 * (1 - run), 0], jaw: [0.05 + max(0, b) * 0.06, 0, 0], tail: [0.15 - run * 0.35, sin(t * 2.2) * 0.25, 0], tip: [-run * 0.1, sin(t * 2.2 - 0.8) * 0.3, 0], foreL: leg(0), foreR: leg(0.7), shinL: bend(0.2), shinR: bend(0.9), hindL: leg(PI), hindR: leg(PI + 0.7), hockL: bend(PI + 0.4), hockR: bend(PI + 1.1) };
}
const hooves = a => ({ foreL: [a, 0, 0], foreR: [a * 0.8, 0, 0], shinL: [abs(a) * 0.9, 0, 0], shinR: [abs(a) * 0.7, 0, 0] });

export const MORE_POSE = {
  wolf(e, t, run) {
    const p = quadruped(e, t, run, 3.6, 0.85), n = e.move?.name;
    if (e.state === 'wind') return n === 'lunge' ? { ...p, y: -0.16, body: [0.12, 0, 0], neck: [0.3, 0, 0], head: [-0.4, 0, 0], jaw: [0.2, 0, 0], foreL: [-0.7, 0, 0.1], foreR: [-0.7, 0, -0.1], shinL: [1.0, 0, 0], shinR: [1.0, 0, 0], hindL: [-0.5, 0, 0], hindR: [-0.5, 0, 0], hockL: [0.9, 0, 0], hockR: [0.9, 0, 0], tail: [-0.5, 0, 0] } : { ...p, y: -0.05, body: [-0.1, 0, 0], neck: [-0.45, 0.3, 0], head: [0.3, 0, 0], jaw: [0.55, 0, 0] };
    if (e.state === 'strike') return n === 'lunge' ? { ...p, body: [-0.12, 0, 0], neck: [0.1, 0, 0], head: [0.05, 0, 0], jaw: [0.7, 0, 0], foreL: [-1.2, 0, 0.1], foreR: [-1.1, 0, -0.1], shinL: [0.2, 0, 0], shinR: [0.2, 0, 0], hindL: [1.0, 0, 0], hindR: [0.9, 0, 0], hockL: [0.1, 0, 0], hockR: [0.1, 0, 0], tail: [0.2, 0, 0] } : { ...p, body: [0.08, 0, 0], neck: [0.5, -0.35, 0.3], head: [0.1, 0, 0.3], jaw: [0.0, 0, 0] };
    if (e.state === 'stagger') return { ...p, y: -0.14, body: [0.05, 0, 0.35], neck: [0.5, 0.4, 0], head: [0.4, 0, 0.3], foreL: [-0.4, 0, 0.3], foreR: [0.3, 0, 0], shinL: [0.8, 0, 0], shinR: [0.6, 0, 0], tail: [0.8, 0, 0] };
    return p;
  },
  hart(e, t, run) {
    const p = quadruped(e, t, run, 1.35, 0.75), n = e.move?.name;
    if (!e.seen && e.state === 'idle') return { ...p, neck: [0.85, 0.1, 0], head: [0.35, 0, 0] }; // breathing on the ice
    if (e.state === 'wind') return n === 'charge' ? { ...p, y: -0.12, body: [0.08, 0, 0], neck: [0.75, 0, 0], head: [0.5, 0, 0], ...hooves(sin(t * 9) * 0.35 - 0.3), hindL: [0.35, 0, 0], hindR: [0.2, 0, 0] } : n === 'gore' ? { ...p, neck: [0.6, 0.7, 0], head: [0.4, 0.2, -0.3] } : n === 'howl' ? { ...p, body: [-0.08, 0, 0], neck: [-0.55, 0, 0], head: [-0.6, 0, 0], ...hooves(0.1) } : { ...p, y: 0.55, body: [-0.62, 0, 0], neck: [-0.2, 0, 0], head: [0.5, 0, 0], ...hooves(-1.1), hindL: [0.55, 0, 0], hindR: [0.6, 0, 0], hockL: [0.1, 0, 0], hockR: [0.1, 0, 0] };
    if (e.state === 'strike') return n === 'charge' ? { ...quadruped({ stride: t * 5 }, t, 1, 2.1, 0.9), neck: [0.8, 0, 0], head: [0.55, 0, 0] } : n === 'gore' ? { ...p, body: [0, -0.2, 0], neck: [0.25, -0.85, 0], head: [0.2, -0.3, 0.35] } : n === 'howl' ? { ...p, body: [0.05, 0, 0], neck: [0.2, 0, 0], head: [0.1, 0, 0] } : { ...p, y: -0.14, body: [0.12, 0, 0], neck: [0.5, 0, 0], head: [0.3, 0, 0], ...hooves(0.15) };
    if (e.state === 'rest') return { ...p, neck: [0.45, sin(t) * 0.1, 0], head: [0.3, 0, 0] };
    if (e.state === 'stagger') return { ...p, y: -0.75, body: [0.16, 0, 0.06], neck: [0.8, 0.25, 0], head: [0.4, 0, 0.2], foreL: [-1.15, 0, 0.1], foreR: [-1.05, 0, -0.1], shinL: [1.9, 0, 0], shinR: [1.85, 0, 0], hindL: [-0.45, 0, 0], hindR: [-0.5, 0, 0], hockL: [0.75, 0, 0], hockR: [0.8, 0, 0] };
    return p;
  },
  kite(e, t, run) {
    const s = sin(t * (e.state === 'wind' ? 12 : 3.4)), q = sin(t * (e.state === 'wind' ? 12 : 3.4) - 0.9), p = { y: -s * 0.08, body: [run * 0.25 - 0.05, 0, sin(t * 0.9) * 0.12], wingL: [0, 0, 0.1 + s * 0.38], outL: [0, 0, q * 0.5], wingR: [0, 0, -0.1 - s * 0.38], outR: [0, 0, -q * 0.5], tail: [0.1 + sin(t * 2) * 0.12, sin(t * 1.4) * 0.2, 0], tail2: [sin(t * 2 - 0.7) * 0.18, sin(t * 1.4 - 0.7) * 0.25, 0], tail3: [sin(t * 2 - 1.4) * 0.22, sin(t * 1.4 - 1.4) * 0.3, 0] };
    if (e.state === 'wind') return e.move?.name === 'dive' ? { ...p, body: [-0.7, 0, 0], wingL: [0, 0, 0.9], wingR: [0, 0, -0.9] } : { ...p, body: [-0.35, 0, 0], tail: [1.0, 0, 0], tail2: [0.8, 0, 0], tail3: [0.5, 0, 0] };
    if (e.state === 'strike') return e.move?.name === 'dive' ? { ...p, body: [0.55, 0, 0], wingL: [0, -0.7, -0.15], wingR: [0, 0.7, 0.15], outL: [0, -0.5, 0], outR: [0, 0.5, 0] } : { ...p, body: [0.35, 0, 0], tail: [-0.3, 0, 0] };
    if (e.state === 'stagger') return { ...p, body: [0.4, 0, sin(t * 8) * 0.5], wingL: [0, 0, -0.6], wingR: [0, 0, 0.6] };
    return p;
  },
  muffle(e, t, run) {
    const s = sin(e.stride * 4), b = sin(t * 1.1), p = { y: 0.02 * abs(s) * run + b * 0.008, body: [0.05 + run * 0.12, s * run * 0.08, 0], head: [0.12 + b * 0.05, sin(t * 0.45) * 0.3 * (1 - run), 0.08 * sin(t * 0.6)], armL: [b * 0.05, 0, 0], armR: [-0.05 - b * 0.03, 0, 0], staff: [0, 0, 0], bell: [sin(t * 1.8) * 0.12, 0, sin(t * 1.5) * 0.1], hem: [-run * 0.15, s * run * 0.12, 0] };
    if (e.state === 'wind') return e.move?.name === 'hem' ? { ...p, body: [-0.2, -0.4, 0], armR: [-0.9, 0, -0.3], armL: [-0.4, 0, 0.3], head: [0, 0.3, 0] } : { ...p, body: [-0.12, 0, 0], head: [-0.25, 0, 0], armR: [-0.95, 0, 0.1], staff: [0.7, 0, 0], armL: [-1.2, 0, 0.2], bell: [sin(t * 20) * 0.5, 0, 0] };
    if (e.state === 'strike') return { ...p, y: -0.05, body: [0.3, 0.2, 0], head: [0.3, 0, 0], armR: [0.25, 0, 0], armL: [0.2, 0, 0.4], bell: [-0.7, 0, 0] };
    if (e.state === 'stagger') return { ...p, y: -0.2, body: [-0.3, 0, 0.15], head: [-0.4, 0, 0.3], armL: [-0.6, 0, 0.7], armR: [0.2, 0, -0.5] };
    return p;
  },
  warden(e, t, run) {
    const k = e.stride * 1.7, s = sin(k), b = sin(t * 0.8), n = e.move?.name, p = { y: b * 0.02 - abs(s) * run * 0.08, hips: [0.03, s * run * 0.1, 0], chest: [0.1 + b * 0.02, -s * run * 0.15, 0], head: [0.05, sin(t * 0.4) * 0.2 * (1 - run), 0], armL: [-s * run * 0.35 - 0.05, 0, 0.14], foreL: [-0.35, 0, 0], armR: [0.15 + s * run * 0.15, 0, -0.14], foreR: [0.35, 0, 0], legL: [s * run * 0.5, 0, 0.04], shinL: [max(0, -cos(k)) * run * 0.55, 0, 0], legR: [-s * run * 0.5, 0, -0.04], shinR: [max(0, cos(k)) * run * 0.55, 0, 0], cloth: [-abs(s) * run * 0.25 + b * 0.03, 0, 0], coils: [0, 0, sin(t * 30) * 0.004] };
    const wide = { legL: [-0.45, 0, 0.1], shinL: [0.4, 0, 0], legR: [0.35, 0, -0.1], shinR: [0.15, 0, 0] };
    if (!e.seen && e.state === 'idle') return { ...p, head: [0.45, 0, 0], chest: [0.2, 0, 0], foreR: [0.75, 0, 0], armR: [0.2, 0, -0.1] }; // still on duty
    if (e.state === 'wind') return n === 'hammer' ? { ...p, ...wide, y: 0.02, chest: [-0.4, -0.25, 0], head: [0.3, 0.2, 0], armR: [-2.7, 0, 0.15], foreR: [-0.7, 0, 0], armL: [-2.4, 0, -0.35], foreL: [-0.6, 0, 0] } : n === 'sweep' ? { ...p, ...wide, chest: [0.1, -1.0, 0], head: [0, 0.8, 0], armR: [-0.4, 0, -1.1], foreR: [0.1, 0, 0], armL: [-0.7, 0, 0.3] } : n === 'charge' ? { ...p, ...wide, y: -0.25, hips: [0.25, 0, 0], chest: [0.35, 0.5, 0], head: [-0.4, -0.4, 0], armL: [-0.9, 0, 0.2], foreL: [-1.2, 0, 0], armR: [0.6, 0, -0.3] } : { ...p, ...wide, chest: [-0.25, 0, 0], head: [-0.4, 0, 0], armR: [-2.9, 0, -0.2], foreR: [-1.5, 0, 0], armL: [-0.6, 0, 0.9], coils: [0, 0, sin(t * 40) * 0.04] };
    if (e.state === 'strike') return n === 'hammer' ? { ...p, y: -0.38, hips: [0.3, 0, 0], chest: [0.6, 0.15, 0], head: [-0.6, 0, 0], armR: [-0.9, 0, 0.1], foreR: [0.05, 0, 0], armL: [-0.8, 0, -0.2], foreL: [-0.2, 0, 0], legL: [-1.0, 0, 0.1], shinL: [0.8, 0, 0], legR: [0.2, 0, -0.1], shinR: [0.6, 0, 0] } : n === 'sweep' ? { ...p, ...wide, chest: [0.2, 1.0, 0], head: [0, -0.8, 0], armR: [-1.1, 0, 0.7], foreR: [0, 0, 0], armL: [0.3, 0, 0.5] } : n === 'charge' ? { ...p, y: -0.2, hips: [0.3, 0, 0], chest: [0.35, 0.6, 0], head: [-0.45, -0.5, 0], armL: [-1.2, 0, 0.1], foreL: [-1.0, 0, 0], armR: [0.7, 0, -0.3], legL: [sin(t * 13) * 0.8, 0, 0], legR: [-sin(t * 13) * 0.8, 0, 0], shinL: [0.6, 0, 0], shinR: [0.6, 0, 0] } : { ...p, ...wide, y: -0.1, chest: [0.3, 0, 0], armR: [-0.7, 0, -0.1], foreR: [0.6, 0, 0], armL: [-1.4, 0, 0.6] };
    if (e.state === 'rest') return { ...p, ...wide, y: -0.15, chest: [0.42, 0.1, 0], head: [0.1, 0, 0], armR: [-0.5, 0, 0], foreR: [0.4, 0, 0] };
    if (e.state === 'stagger') return { ...p, y: -0.88, hips: [0.1, 0, 0], chest: [0.5, 0, 0.08], head: [0.55, 0, 0.1], armL: [-0.2, 0, 0.3], armR: [-0.6, 0, -0.1], foreR: [0.6, 0, 0], legL: [-1.45, 0, 0.05], shinL: [1.45, 0, 0], legR: [0.15, 0, 0], shinR: [1.55, 0, 0] };
    return p;
  },
  hush(e, t, run) {
    const b = sin(t * 0.9), n = e.move?.name, p = { y: 0.35 + b * 0.12, body: [run * 0.2, 0, sin(t * 0.6) * 0.04], chest: [0.05 + b * 0.03, sin(t * 0.5) * 0.1, 0], head: [0.12 - run * 0.15, sin(t * 0.4) * 0.12, sin(t * 0.7) * 0.06], armL: [-0.25 + b * 0.08, 0, 0.35], foreL: [-0.3, 0, 0.1], armR: [-0.25 - b * 0.08, 0, -0.35], foreR: [-0.3, 0, -0.1], train: [0.05 + run * 0.35 + sin(t * 1.1) * 0.05, 0, sin(t * 0.8) * 0.05], halo: [0, 0, t * 0.12], veil: [0.04 + run * 0.2 + sin(t * 1.3) * 0.05, 0, 0] };
    if (!e.seen && e.state === 'idle') return { ...p, head: [0.45, 0, 0], armL: [-0.75, -0.5, 0], foreL: [-0.9, -0.4, 0], armR: [-0.75, 0.5, 0], foreR: [-0.9, 0.4, 0] };
    if (e.state === 'wind') return n === 'claw' ? { ...p, chest: [-0.1, -0.6, 0], armR: [-1.6, 0, -0.9], foreR: [-0.6, 0, 0], head: [0, 0.5, 0] } : n === 'silence' ? { ...p, y: 1.0, chest: [-0.35, 0, 0], head: [-0.4, 0, 0], armL: [-0.6, 0, 1.5], armR: [-0.6, 0, -1.5], foreL: [-0.2, 0, 0.4], foreR: [-0.2, 0, -0.4], halo: [0, 0, t * 2.5] } : n === 'glide' ? { ...p, y: 0.1, body: [0.5, 0, 0], head: [-0.4, 0, 0], armL: [0.6, 0, 0.6], armR: [0.6, 0, -0.6] } : n === 'gather' ? { ...p, y: 0.6, head: [0.3, 0, 0], armL: [-1.5, -0.6, 0], armR: [-1.5, 0.6, 0], foreL: [-0.6, 0, 0], foreR: [-0.6, 0, 0], halo: [0, 0, -t * 1.5] } : { ...p, chest: [-0.2, 0, 0], armL: [-2.5, 0, 0.5], armR: [-2.5, 0, -0.5], foreL: [-0.2, 0, 0], foreR: [-0.2, 0, 0], halo: [0, 0, t * 1.2] };
    if (e.state === 'strike') return n === 'claw' ? { ...p, chest: [0.25, 0.8, 0], armR: [-1.2, 0, 0.7], foreR: [-0.1, 0, 0], head: [0, -0.5, 0] } : n === 'silence' ? { ...p, y: 0.1, chest: [0.4, 0, 0], head: [0.3, 0, 0], armL: [-0.9, 0, 0.1], armR: [-0.9, 0, -0.1] } : n === 'glide' ? { ...p, y: 0.05, body: [0.75, 0, 0], head: [-0.6, 0, 0], armL: [-1.3, 0, 0.3], armR: [-1.3, 0, -0.3] } : { ...p, chest: [0.2, 0, 0], armL: [-1.4, 0, 0.6], armR: [-1.4, 0, -0.6], foreL: [-0.1, 0, 0], foreR: [-0.1, 0, 0] };
    if (e.state === 'stagger') return { ...p, y: -0.55, body: [0.2, 0, 0.1], chest: [0.5, 0, 0], head: [0.6, 0, 0.2], armL: [-0.7, 0, 0.1], armR: [-0.4, 0, -0.3], halo: [0.5, 0, 0.4] };
    return p;
  },
};
