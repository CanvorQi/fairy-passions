// Enemy models and how they move. Each is a small tree of rigid joints, posed by a few angles.
import { add, clamp, ease, lerp, norm, qeuler, qmul, qrot, rng, scale, smooth, sub } from './math.js';
import { MAT, Sculpt, cone, ellipsoid, hex, smax, smin } from './sculpt.js';
import { MORE_BUILD, MORE_JOINTS, MORE_POSE } from './beasts.js';

const { sin, cos, PI } = Math;
// name, parent, joint position in the rest pose (facing +z, +x is its left)
const SKELETON = {
  bramble: [['body', null, [0, 0.4, 0]], ['head', 'body', [0, 0.66, 0]], ['crown', 'head', [0, 0.95, -0.02]], ['armL', 'body', [0.17, 0.58, 0]], ['foreL', 'armL', [0.33, 0.47, 0.04]], ['armR', 'body', [-0.17, 0.58, 0]], ['foreR', 'armR', [-0.33, 0.47, 0.04]], ['legL', 'body', [0.09, 0.32, 0]], ['legR', 'body', [-0.09, 0.32, 0]]],
  guard: [['hips', null, [0, 1.02, 0]], ['chest', 'hips', [0, 1.2, 0]], ['head', 'chest', [0, 1.7, 0]], ['armL', 'chest', [0.31, 1.56, 0]], ['foreL', 'armL', [0.4, 1.24, 0]], ['armR', 'chest', [-0.31, 1.56, 0]], ['foreR', 'armR', [-0.4, 1.24, 0]], ['legL', 'hips', [0.13, 0.98, 0]], ['shinL', 'legL', [0.15, 0.53, 0.02]], ['legR', 'hips', [-0.13, 0.98, 0]], ['shinR', 'legR', [-0.15, 0.53, 0.02]], ['cloth', 'hips', [0, 1.0, 0.13]], ['cape', 'chest', [0, 1.6, -0.2]], ['shield', 'foreL', [0.43, 0.93, 0.06]]],
  moth: [['body', null, [0, 0.45, 0]], ['head', 'body', [0, 0.55, 0.16]], ['tail', 'body', [0, 0.42, -0.12]], ['wingL', 'body', [0.08, 0.56, 0.02]], ['wingR', 'body', [-0.08, 0.56, 0.02]], ['hindL', 'body', [0.07, 0.48, -0.08]], ['hindR', 'body', [-0.07, 0.48, -0.08]]],
  cairn: [['hips', null, [0, 1.1, 0]], ['chest', 'hips', [0, 1.35, 0]], ['head', 'chest', [0, 2.25, 0.25]], ['armL', 'chest', [0.85, 2.05, 0]], ['foreL', 'armL', [1.05, 1.35, 0.05]], ['armR', 'chest', [-0.85, 2.05, 0]], ['foreR', 'armR', [-1.05, 1.35, 0.05]], ['legL', 'hips', [0.38, 0.95, 0]], ['shinL', 'legL', [0.42, 0.45, 0.02]], ['legR', 'hips', [-0.38, 0.95, 0]], ['shinR', 'legR', [-0.42, 0.45, 0.02]]],
  ...MORE_JOINTS,
};
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], clamp(t)));

function toolbox(kind) {
  const m = new Sculpt(), id = Object.fromEntries(SKELETON[kind].map(([n], i) => [n, i])), w = n => () => [id[n], 1];
  const box = (a, b, r) => [[0, 1, 2].map(k => Math.min(a[k], b[k]) - r), [0, 1, 2].map(k => Math.max(a[k], b[k]) + r)];
  return {
    m, w,
    ball: (bone, c, r, color, mat = MAT.CLOTH, cell = Math.min(...r) * 0.34) => m.solid(p => ellipsoid(p, c, r), sub(c, r.map(v => v + cell * 2)), add(c, r.map(v => v + cell * 2)), cell, { color, mat, w: w(bone) }),
    rod: (bone, a, b, ra, rb, color, mat = MAT.LEATHER, cell = Math.max(Math.min(ra, rb) * 0.45, 0.006)) => m.solid(p => cone(p, a, b, ra, rb), ...box(a, b, Math.max(ra, rb) + cell * 2), cell, { color, mat, w: w(bone) }),
    leaf: (bone, path, width, root, tip, o = {}) => m.lock(path, { width, thick: 0.22, root, tip, away: p => [p[0], p[1] - 1, p[2] - 0.3], n: 8, blunt: 0.25, mat: MAT.CLOTH, w: w(bone), ...o }),
    // A weathered stone: a cluster of cuts around a centre
    stone: (bone, c, r, seed, { cell = 0.07, base = '#8f8a84', moss = 0.5 } = {}) => {
      const g = rng(seed), cuts = Array.from({ length: 15 }, (_, i) => { const y = 1 - 2 * (i + 0.5) / 15, a = i * 2.4 + g(); return [norm([cos(a) * Math.sqrt(1 - y * y), y, sin(a) * Math.sqrt(1 - y * y)]), 0.78 + g() * 0.17]; }), B = hex(base), M = hex('#7c9a4a'), D = scale(B, 0.72), s = Math.min(...r);
      const f = p => { const q = [0, 1, 2].map(k => (p[k] - c[k]) / r[k]); let d = -9; for (const [n, o] of cuts) d = Math.max(d, n[0] * q[0] + n[1] * q[1] + n[2] * q[2] - o); return d * s; };
      m.solid(f, sub(c, r.map(v => v + cell)), add(c, r.map(v => v + cell)), cell, { mat: MAT.CLOTH, w: w(bone), color: (p, n) => mix(mix(B, D, 0.5 + 0.5 * sin(p[0] * 9 + p[1] * 13 + seed)), M, smooth(0.45, 0.85, n[1]) * moss * 1.6) });
    },
  };
}

const BUILD = {
  bramble({ m, w, ball, rod, leaf }) {
    const BARK = hex('#6b4a33'), DARK = hex('#2a1a1c'), MOSS = hex('#6f9440'), L1 = hex('#3f7a3a'), L2 = hex('#a9cf57'), THORN = hex('#e6d3a0'), EYE = hex('#ffd23f');
    const grain = p => 0.5 + 0.5 * sin(p[1] * 46 + sin(p[0] * 24) * 2.4 + p[2] * 11);
    m.solid(p => smin(ellipsoid(p, [0, 0.46, 0], [0.19, 0.2, 0.165]), ellipsoid(p, [0, 0.36, 0.01], [0.15, 0.13, 0.14]), 0.08) + grain(p) * 0.006, [-0.26, 0.17, -0.24], [0.26, 0.72, 0.24], 0.019, { mat: MAT.CLOTH, w: w('body'), color: p => mix(mix(BARK, DARK, grain(p) * 0.4), MOSS, smooth(0.55, 0.3, p[1]) * 0.5) });
    const hollow = p => ellipsoid(p, [0, 0.795, 0.17], [0.135, 0.09, 0.1]);
    m.solid(p => smax(smin(ellipsoid(p, [0, 0.82, 0], [0.205, 0.185, 0.185]), ellipsoid(p, [0, 0.98, -0.03], [0.09, 0.1, 0.08]), 0.09) + grain(p) * 0.005, -hollow(p), 0.02), [-0.26, 0.58, -0.25], [0.26, 1.13, 0.25], 0.016, { mat: MAT.CLOTH, w: w('head'), color: p => (hollow(p) < 0.012 ? DARK : mix(mix(BARK, hex('#93683f'), 0.5), DARK, grain(p) * 0.32)) });
    for (const s of [1, -1]) {
      ball('head', [s * 0.058, 0.8, 0.095], [0.03, 0.036, 0.022], EYE, MAT.GEM);
      rod(s > 0 ? 'armL' : 'armR', [s * 0.15, 0.58, 0], [s * 0.33, 0.47, 0.04], 0.036, 0.026, BARK); const fore = s > 0 ? 'foreL' : 'foreR', leg = s > 0 ? 'legL' : 'legR';
      rod(fore, [s * 0.33, 0.47, 0.04], [s * 0.4, 0.28, 0.13], 0.03, 0.036, BARK);
      for (const k of [-1, 0, 1]) leaf(fore, [[s * 0.4, 0.29, 0.13], [s * (0.42 + k * 0.025), 0.2, 0.17 + k * 0.02], [s * (0.41 + k * 0.045), 0.1, 0.25 + k * 0.03]], 0.021, BARK, THORN, { thick: 0.7, mat: MAT.LEATHER });
      leaf(fore, [[s * 0.34, 0.5, 0.0], [s * 0.45, 0.58, -0.03], [s * 0.54, 0.53, -0.08]], 0.045, L1, L2);
      rod(leg, [s * 0.09, 0.33, 0], [s * 0.115, 0.05, 0.02], 0.045, 0.03, BARK);
      for (const a of [-0.7, 0.1, 0.9, 2.6]) leaf(leg, [[s * 0.115, 0.07, 0.02], [s * 0.115 + sin(a) * 0.07, 0.035, 0.02 + cos(a) * 0.07], [s * 0.115 + sin(a) * 0.12, 0.005, 0.02 + cos(a) * 0.12]], 0.022, BARK, DARK, { thick: 0.8, mat: MAT.LEATHER });
    }
    for (let k = 0; k < 11; k++) { const a = k * 0.571 + 0.3, up = k % 2, r = up ? 0.2 : 0.3, front = Math.max(0, cos(a)); leaf('crown', [[sin(a) * 0.05, 0.99, cos(a) * 0.05 - 0.03], [sin(a) * r * 0.7, 1.09 + up * 0.07, cos(a) * r * 0.7 - 0.03], [sin(a) * r * 1.35, 1.0 + up * 0.2 + front * 0.03, cos(a) * r * 1.35 - 0.05]], up ? 0.05 : 0.062, L1, L2); }
    for (let k = 0; k < 12; k++) { const a = k * PI / 6; leaf('body', [[sin(a) * 0.1, 0.665, cos(a) * 0.09], [sin(a) * 0.23, 0.62, cos(a) * 0.2], [sin(a) * 0.27, 0.47 - (k % 2) * 0.05, cos(a) * 0.24]], 0.056, L1, k % 2 ? L2 : MOSS); }
    for (const [x, y, z] of [[0, 0.62, -0.13], [0.08, 0.5, -0.14], [-0.08, 0.44, -0.14], [0.01, 0.36, -0.13]]) leaf('body', [[x, y, z], [x * 1.3, y + 0.03, z - 0.09], [x * 1.4, y + 0.09, z - 0.17]], 0.027, BARK, THORN, { thick: 0.9, mat: MAT.LEATHER });
  },

  guard({ m, w, ball, rod }) {
    const BR = hex('#8a7550'), TOP = hex('#c4a468'), VERD = hex('#4f8d80'), IRON = hex('#59626e'), CLOTH = hex('#3c4a66'), GHOST = hex('#6ff5e0'), DARK = hex('#15181f');
    const plate = (p, n) => mix(mix(BR, TOP, smooth(-0.1, 0.8, n[1])), VERD, smooth(0.35, 0.95, 0.5 + 0.5 * sin(p[0] * 17 + p[1] * 11) * cos(p[2] * 19 + p[1] * 7)) * 0.75);
    const metal = (bone, f, lo, hi, cell, color = plate) => m.solid(f, lo, hi, cell, { color, mat: MAT.METAL, w: w(bone) });
    // Cuirass with a keel, open at the neck
    metal('chest', p => { const q = [Math.abs(p[0]), p[1], p[2]]; let d = smin(ellipsoid(p, [0, 1.45, 0], [0.29, 0.22, 0.205]), ellipsoid(p, [0, 1.2, 0.005], [0.2, 0.17, 0.155]), 0.06); d = smin(d, cone(p, [0, 1.52, 0.17], [0, 1.2, 0.165], 0.02, 0.012), 0.05); d = smin(d, ellipsoid(q, [0.13, 1.48, 0.13], [0.13, 0.11, 0.08]), 0.04); return smax(d, -ellipsoid(p, [0, 1.7, 0.01], [0.12, 0.1, 0.11]), 0.015); }, [-0.36, 0.98, -0.28], [0.36, 1.74, 0.28], 0.021);
    ball('chest', [0, 1.45, 0.205], [0.04, 0.05, 0.02], GHOST, MAT.GEM);
    metal('hips', p => smax(ellipsoid(p, [0, 1.03, 0], [0.2, 0.09, 0.16]), -(p[1] - 0.95), 0.01), [-0.25, 0.9, -0.2], [0.25, 1.15, 0.2], 0.02, IRON);
    for (let k = 0; k < 8; k++) { // hanging plates around the hips
      const a = k / 8 * PI * 2 + PI / 8; if (cos(a) > 0.9) continue;
      m.sheet({ nu: 6, nv: 6, thick: 0.012, mat: MAT.METAL, w: w('hips'), ref: [0, 0.9, 0], color: (u, v) => (v > 0.86 ? TOP : mix(BR, VERD, v * 0.8)), f: (u, v) => { const t = a + (u - 0.5) * 0.74 * (1 - v * v * 0.25); return [sin(t) * (0.2 + v * 0.07), 1.04 - v * 0.27, cos(t) * (0.165 + v * 0.07)]; } });
    }
    m.sheet({ nu: 8, nv: 14, thick: 0.006, mat: MAT.CLOTH, w: w('cloth'), ref: [0, 0.8, 0], color: (u, v) => (Math.abs(u - 0.5) > 0.42 ? TOP : CLOTH), f: (u, v) => [(u - 0.5) * (0.2 + v * 0.05), 1.02 - v * (0.62 + 0.05 * sin(u * 21) + 0.03 * sin(u * 47)), 0.165 + v * 0.05 + 0.012 * sin(u * 9 + v * 5)] });
    m.sheet({ nu: 22, nv: 18, thick: 0.006, mat: MAT.CLOTH, w: w('cape'), ref: [0, 1.2, 0.3], color: (u, v) => mix(CLOTH, DARK, v * 0.5), f: (u, v) => { const a = (u - 0.5) * lerp(2.1, 1.7, v), r = 0.215 + v * 0.13 + 0.02 * sin(u * 30) * v; return [sin(a) * (r + 0.04), 1.62 - v * (1.0 + 0.09 * sin(u * 19) + 0.05 * sin(u * 43)), -cos(a) * r]; } });
    // A helmet with nobody in it
    const slit = p => Math.min(Math.max(Math.abs(p[1] - 1.83) - 0.014, Math.abs(p[0]) - 0.105, -p[2]), Math.max(Math.abs(p[0]) - 0.01, Math.abs(p[1] - 1.75) - 0.065, -p[2]));
    metal('head', p => { let d = smin(ellipsoid(p, [0, 1.85, -0.005], [0.132, 0.165, 0.15]), cone(p, [0, 1.76, 0.03], [0, 1.7, 0.02], 0.112, 0.1), 0.05); d = smin(d, cone(p, [0, 1.96, 0.1], [0, 1.69, 0.145], 0.018, 0.012), 0.04); d = smax(d, -ellipsoid(p, [0, 1.8, 0.0], [0.105, 0.14, 0.12]), 0.01); return smax(d, -slit(p), 0.004); }, [-0.18, 1.55, -0.2], [0.18, 2.05, 0.2], 0.0125);
    ball('head', [0, 1.8, 0.02], [0.095, 0.1, 0.085], GHOST, MAT.GEM, 0.025);
    m.lock([[0, 1.98, 0.09], [0, 2.1, -0.02], [0, 2.06, -0.2], [0, 1.86, -0.3], [0, 1.68, -0.3]], { width: 0.05, thick: 0.6, root: CLOTH, tip: hex('#7a8fc0'), away: () => [0, 1.8, 0], n: 16, mat: MAT.CLOTH, w: w('head') });
    for (const s of [1, -1]) {
      const [arm, fore, leg, shin] = (s > 0 ? ['armL', 'foreL', 'legL', 'shinL'] : ['armR', 'foreR', 'legR', 'shinR']);
      for (let k = 0; k < 3; k++) metal(arm, p => smax(ellipsoid(p, [s * (0.33 + k * 0.025), 1.6 - k * 0.07, 0], [0.135 - k * 0.012, 0.115, 0.14 - k * 0.01]), 1.575 - k * 0.075 - p[1], 0.012), [s * 0.34 - 0.2, 1.36, -0.18], [s * 0.34 + 0.2, 1.76, 0.18], 0.02);
      rod(arm, [s * 0.33, 1.54, 0], [s * 0.4, 1.26, 0], 0.062, 0.05, IRON, MAT.METAL);
      metal(fore, p => smin(cone(p, [s * 0.4, 1.22, 0], [s * 0.43, 1.0, 0.03], 0.068, 0.058), ellipsoid(p, [s * 0.4, 1.24, -0.03], [0.05, 0.06, 0.06]), 0.03), [s * 0.41 - 0.12, 0.9, -0.13], [s * 0.41 + 0.12, 1.34, 0.14], 0.018);
      rod(fore, [s * 0.435, 0.96, 0.04], [s * 0.43, 0.91, 0.06], 0.05, 0.045, IRON, MAT.METAL);
      rod(leg, [s * 0.13, 0.95, 0], [s * 0.15, 0.56, 0.01], 0.092, 0.07, IRON, MAT.METAL);
      metal(shin, p => { let d = smin(cone(p, [s * 0.15, 0.46, 0.005], [s * 0.155, 0.14, -0.01], 0.078, 0.058), ellipsoid(p, [s * 0.15, 0.53, 0.05], [0.062, 0.075, 0.05]), 0.03); d = smin(d, cone(p, [s * 0.15, 0.4, 0.07], [s * 0.155, 0.16, 0.045], 0.012, 0.01), 0.03); return smin(d, smax(ellipsoid(p, [s * 0.16, 0.045, 0.065], [0.068, 0.07, 0.15]), -p[1], 0.01), 0.04); }, [s * 0.155 - 0.13, -0.03, -0.13], [s * 0.155 + 0.13, 0.65, 0.26], 0.02);
    }
    // Shield on the left forearm, sword in the right hand
    m.sheet({ nu: 14, nv: 18, thick: 0.03, mat: MAT.METAL, w: w('shield'), ref: [0.4, 1.1, -0.5], us: [0, 0.055, 0.056, 0.15, 0.3, 0.44, 0.5, 0.56, 0.7, 0.85, 0.944, 0.945, 1], vs: [0, 0.035, 0.036, 0.15, 0.3, 0.45, 0.6, 0.72, 0.84, 0.92, 0.963, 0.964, 1], color: (u, v) => (Math.min(u, 1 - u) < 0.0555 || Math.min(v, 1 - v) < 0.0355 || Math.abs(u - 0.5) < 0.07 ? TOP : mix(IRON, VERD, 0.5 + 0.4 * sin(u * 13 + v * 9))), f: (u, v) => { const x = (u - 0.5) * 2, half = v < 0.6 ? 0.28 : 0.28 * Math.sqrt(Math.max(0.0004, 1 - ((v - 0.6) / 0.4) ** 2.2)); return [0.36 + x * half, 1.45 - v * 1.08 + 0.05 * (1 - x * x) * (v < 0.1 ? 1 - v * 10 : 0), 0.19 - 0.075 * x * x + 0.05 * (1 - Math.abs(x)) ** 2]; } });
    ball('shield', [0.36, 1.07, 0.245], [0.055, 0.055, 0.03], GHOST, MAT.GEM);
    rod('foreR', [-0.43, 0.92, -0.14], [-0.43, 0.92, 0.2], 0.02, 0.02, DARK); rod('foreR', [-0.57, 0.92, 0.22], [-0.29, 0.92, 0.22], 0.024, 0.024, TOP, MAT.METAL); ball('foreR', [-0.43, 0.92, -0.16], [0.035, 0.035, 0.035], TOP, MAT.METAL);
    m.sheet({ nu: 8, closed: true, vs: [0, 0.3, 0.6, 0.85, 0.95, 1], mat: MAT.METAL, w: w('foreR'), color: (u, v) => mix(hex('#b9c3c9'), VERD, 0.35 * (1 - v)), f: (u, v) => { const a = u * PI * 2, k = v > 0.85 ? 1 - ((v - 0.85) / 0.15) * 0.97 : 1 + v * 0.18; return [-0.43 + sin(a) * 0.011 * k, 0.92 + cos(a) * 0.052 * k, 0.24 + v * 1.12]; } });
  },

  moth({ m, w, ball, rod, leaf }) {
    const FUR = hex('#5b3a4a'), PALE = hex('#f1cfa4'), FIRE = hex('#ff9a3d'), DARK = hex('#2c1a26'), RED = hex('#c8432f'), GOLD = hex('#ffcf6a');
    ball('body', [0, 0.48, 0.02], [0.115, 0.115, 0.16], FUR); ball('head', [0, 0.57, 0.22], [0.08, 0.075, 0.075], FUR);
    for (let k = 0; k < 22; k++) { const a = k * 2.4, r = 0.09 + (k % 3) * 0.02, z = 0.13 - (k % 4) * 0.028; leaf('body', [[sin(a) * 0.05, 0.52 + cos(a) * 0.05, z], [sin(a) * r * 1.25, 0.51 + cos(a) * r * 1.2, z - 0.01], [sin(a) * r * 1.6, 0.48 + cos(a) * r * 1.5, z - 0.07]], 0.034, k % 2 ? PALE : hex('#d79a72'), PALE); } // ruff
    for (let k = 0; k < 6; k++) { const z = -0.13 - k * 0.075, r = 0.105 - k * 0.0135; ball('tail', [0, 0.42 - k * 0.035, z], [r, r, 0.052], k % 2 ? FIRE : DARK, k % 2 ? MAT.GEM : MAT.CLOTH, 0.018); }
    for (const s of [1, -1]) {
      ball('head', [s * 0.05, 0.585, 0.265], [0.034, 0.042, 0.028], GOLD, MAT.GEM);
      leaf('head', [[s * 0.03, 0.63, 0.24], [s * 0.1, 0.76, 0.3], [s * 0.22, 0.83, 0.3], [s * 0.31, 0.8, 0.24]], 0.03, FUR, PALE, { n: 14, away: p => add(p, [0, 0, -1]) });
      for (const z of [0.1, 0.02, -0.05]) rod('body', [s * 0.06, 0.42, z], [s * 0.13, 0.26, z + 0.04], 0.012, 0.007, DARK);
      const wing = (bone, at, L, W, sweep, low) => {
        const paint = (u, v) => { const e = Math.hypot((u - 0.56) * 1.5, (v - 0.47) * 1.15), rim = Math.max(u, Math.abs(v - 0.5) * 2 * 0.95); if (e < 0.05) return DARK; if (e < 0.1) return GOLD; if (e < 0.155) return FIRE; if (e < 0.185) return DARK; if (rim > 0.93) return DARK; if (rim > 0.84) return FIRE; return mix(mix(RED, FUR, smooth(0.15, 0.7, u)), PALE, 0.35 * smooth(0.75, 1, sin(v * 40 + u * 6))); };
        m.sheet({ nu: 34, nv: 30, thick: 0.012, mat: MAT.CLOTH, w: w(bone), ref: [0, -9, 0], color: paint, f: (u, v) => { const t = (v - 0.5) * 2, span = Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 2.4)) * (1 - 0.06 * Math.abs(sin(v * 19))), x = u * L * (0.25 + 0.75 * span), z = t * W * (0.22 + 0.78 * smooth(0, 0.7, u)) + sweep * u; return add(at, [s * x, 0.07 * sin(u * 2.6) - low * u, -z]); } });
      };
      wing(s > 0 ? 'wingL' : 'wingR', [s * 0.07, 0.57, 0.04], 0.92, 0.36, -0.24, 0); wing(s > 0 ? 'hindL' : 'hindR', [s * 0.06, 0.5, -0.09], 0.62, 0.3, 0.26, 0.06);
    }
  },

  cairn({ m, w, stone, ball, leaf }) {
    const RUNE = hex('#ffb648');
    stone('hips', [0, 1.08, 0], [0.5, 0.3, 0.4], 3); stone('chest', [0, 1.78, -0.02], [0.82, 0.6, 0.58], 5, { cell: 0.08, moss: 0.65 }); stone('chest', [0.42, 2.16, -0.12], [0.46, 0.34, 0.42], 8); stone('chest', [-0.46, 2.12, -0.1], [0.44, 0.36, 0.44], 9);
    stone('head', [0, 2.38, 0.3], [0.32, 0.29, 0.31], 11, { cell: 0.045 }); stone('head', [0, 2.52, 0.4], [0.3, 0.09, 0.24], 12, { cell: 0.04 });
    for (const s of [1, -1]) {
      ball('head', [s * 0.115, 2.4, 0.555], [0.05, 0.032, 0.05], RUNE, MAT.GEM); const [arm, fore, leg, shin] = (s > 0 ? ['armL', 'foreL', 'legL', 'shinL'] : ['armR', 'foreR', 'legR', 'shinR']), k = s > 0 ? 20 : 40;
      stone(arm, [s * 0.96, 1.98, 0], [0.32, 0.34, 0.32], k, { cell: 0.06 }); stone(arm, [s * 1.03, 1.58, 0.02], [0.21, 0.26, 0.21], k + 1, { cell: 0.05 });
      stone(fore, [s * 1.08, 1.12, 0.08], [0.29, 0.34, 0.29], k + 2, { cell: 0.06 }); stone(fore, [s * 1.09, 0.72, 0.13], [0.34, 0.28, 0.34], k + 3, { cell: 0.06 }); ball(fore, [s * 1.35, 1.12, 0.1], [0.05, 0.13, 0.08], RUNE, MAT.GEM, 0.022);
      for (const z of [-0.12, 0.08, 0.27]) stone(fore, [s * 1.07, 0.5, z + 0.1], [0.13, 0.17, 0.11], k + 5 + Math.round(z * 10), { cell: 0.035, moss: 0 });
      stone(leg, [s * 0.4, 0.72, 0], [0.26, 0.29, 0.26], k + 8, { cell: 0.055 }); stone(shin, [s * 0.43, 0.3, 0.03], [0.29, 0.24, 0.3], k + 9, { cell: 0.055 }); stone(shin, [s * 0.44, 0.09, 0.12], [0.34, 0.14, 0.42], k + 10, { cell: 0.055, moss: 0.2 });
    }
    // Runes on the chest, grass and a sapling on the back
    for (const [x, y, r, h] of [[0, 1.8, 0.075, 0.16], [0.2, 1.72, 0.035, 0.12], [-0.2, 1.72, 0.035, 0.12], [0, 1.5, 0.03, 0.06]]) ball('chest', [x, y, 0.49 - Math.abs(x) * 0.12 - (y < 1.6 ? 0.03 : 0)], [r, h, 0.06], RUNE, MAT.GEM, 0.02);
    const g = rng(4); for (let k = 0; k < 40; k++) { const x = (g() - 0.5) * 1.5, z = -0.1 + (g() - 0.5) * 0.5, y = 2.36 - Math.abs(x) ** 2 * 0.24 + g() * 0.03; leaf('chest', [[x, y - 0.06, z], [x + (g() - 0.5) * 0.1, y + 0.14, z - 0.04], [x + (g() - 0.5) * 0.3, y + 0.22 + g() * 0.1, z - 0.12]], 0.024, hex('#4d7a34'), hex('#b7d465')); }
    leaf('chest', [[0.5, 2.4, -0.2], [0.54, 2.7, -0.24], [0.5, 2.98, -0.22]], 0.035, hex('#6b4a33'), hex('#8a6a44'), { thick: 1 });
    for (let k = 0; k < 14; k++) { const a = k * 2.4, y = 2.72 + k * 0.02; leaf('chest', [[0.52, y, -0.22], [0.52 + sin(a) * 0.13, y + 0.08, -0.22 + cos(a) * 0.13], [0.52 + sin(a) * 0.24, y + 0.03, -0.22 + cos(a) * 0.24]], 0.05, hex('#4f8a3a'), hex('#c6e06a')); }
  },
  ...MORE_BUILD,
};
export function buildCreature(kind) { const t = toolbox(kind); BUILD[kind](t); return t.m.finish(); }

// ---------- Movement ----------

// Angles per joint [pitch, yaw, roll] for what the enemy is doing. y: raise the root, tip: lean it as a whole
const POSE = {
  bramble(e, t, run) {
    const s = sin(e.stride * 7), hop = Math.abs(cos(e.stride * 7)), b = sin(t * 2.6), p = { body: [run * 0.2, s * run * 0.12, 0], head: [b * 0.04 - run * 0.15, sin(t * 0.7) * 0.25 * (1 - run), b * 0.05], crown: [b * 0.08 + run * 0.25, 0, sin(t * 1.9) * 0.06], armL: [-s * run * 0.8, 0, 0.1 + b * 0.06], armR: [s * run * 0.8, 0, -0.1 - b * 0.06], foreL: [-0.4 * run, 0, 0], foreR: [-0.4 * run, 0, 0], legL: [s * run * 0.95, 0, 0], legR: [-s * run * 0.95, 0, 0], y: hop * run * 0.07 + b * 0.008 };
    const m = e.move?.name;
    if (e.state === 'wind') return m === 'pounce' ? { ...p, y: -0.13, body: [0.5, 0, 0], head: [-0.6, 0, 0], armL: [1.1, 0, 0.3], armR: [1.1, 0, -0.3], legL: [-0.5, 0, 0], legR: [0.4, 0, 0] } : { ...p, y: -0.03, body: [-0.15, -0.6, 0], head: [0.1, 0.5, 0], armR: [-2.5, 0, -0.5], foreR: [-0.5, 0, 0], armL: [0.4, 0, 0.3] };
    if (e.state === 'strike') return m === 'pounce' ? { ...p, body: [0.7, 0, 0], head: [-0.5, 0, 0], armL: [-1.9, 0, 0.2], armR: [-1.9, 0, -0.2], legL: [0.8, 0, 0], legR: [0.6, 0, 0] } : { ...p, body: [0.35, 0.7, 0], head: [-0.2, -0.5, 0], armR: [-0.7, 0, 0.7], foreR: [-0.2, 0, 0], armL: [0.7, 0, 0.2] };
    if (e.state === 'stagger') return { ...p, body: [-0.35, 0, sin(t * 22) * 0.07], head: [-0.4, 0, 0.3], armL: [-0.6, 0, 0.9], armR: [-0.6, 0, -0.9] };
    return p;
  },
  guard(e, t, run) {
    const s = sin(e.stride * 3.6), b = sin(t * 1.3), up = e.shield > 0 && e.seen, p = { hips: [0.04, s * run * 0.1, 0], chest: [0.06 + b * 0.02, -s * run * 0.12, 0], head: [b * 0.03, sin(t * 0.5) * 0.2 * (1 - run), 0], armL: up ? [-0.85, -0.45, -0.1] : [-0.1 - s * run * 0.2, 0, 0.12], foreL: up ? [-0.75, 0, 0] : [-0.15, 0, 0], armR: [0.1 + s * run * 0.3, 0, -0.12], foreR: [-0.1, 0, 0], legL: [s * run * 0.55, 0, 0.03], shinL: [Math.max(0, -cos(e.stride * 3.6)) * run * 0.7, 0, 0], legR: [-s * run * 0.55, 0, -0.03], shinR: [Math.max(0, cos(e.stride * 3.6)) * run * 0.7, 0, 0], cloth: [-Math.abs(s) * run * 0.3 - 0.04 + b * 0.03, 0, 0], cape: [0.12 + run * 0.3 + b * 0.04, 0, 0], y: -Math.abs(s) * run * 0.03 };
    const m = e.move?.name;
    if (e.state === 'wind') return m === 'bash' ? { ...p, chest: [0.1, 0.6, 0], armL: [-0.2, -0.3, 0.3], foreL: [-1.3, 0, 0], legL: [0.3, 0, 0], legR: [-0.3, 0, 0] } : { ...p, chest: [-0.15, -0.75, 0], head: [0.05, 0.6, 0], armR: [-2.5, 0, -0.45], foreR: [-0.7, 0, 0], armL: [-0.3, 0, 0.35], legL: [-0.35, 0, 0], legR: [0.35, 0, 0] };
    if (e.state === 'strike') return m === 'bash' ? { ...p, hips: [0.2, 0, 0], chest: [0.2, -0.5, 0], armL: [-1.45, -0.2, 0], foreL: [-0.15, 0, 0], legL: [-0.6, 0, 0], legR: [0.5, 0, 0] } : { ...p, y: -0.07, hips: [0.15, 0.2, 0], chest: [0.35, 0.75, 0], head: [-0.2, -0.5, 0], armR: [-0.95, 0, 0.55], foreR: [-0.1, 0, 0], legL: [-0.65, 0, 0], shinL: [0.35, 0, 0], legR: [0.5, 0, 0] };
    if (e.state === 'rest') return { ...p, chest: [0.35, 0.3, 0], armR: [-0.5, 0, 0.2], armL: [-0.2, 0, 0.35] };
    if (e.state === 'stagger') return { ...p, y: -0.42, hips: [0.1, 0, 0], chest: [0.4, 0, 0.1], head: [0.5, 0, 0.15], armL: [-0.2, 0, 0.5], armR: [-0.5, 0, -0.3], legL: [-1.4, 0, 0], shinL: [1.45, 0, 0], legR: [0.1, 0, 0], shinR: [1.5, 0, 0] };
    return p;
  },
  moth(e, t, run) {
    const w = sin(t * (e.state === 'wind' ? 26 : 13)), flap = 0.35 + w * 0.75, p = { body: [-0.25 + run * 0.35, 0, 0], head: [0.2, 0, 0], tail: [0.35 + sin(t * 1.7) * 0.2, 0, 0], wingL: [0, 0, flap], wingR: [0, 0, -flap], hindL: [0, 0, flap * 0.8 - 0.1], hindR: [0, 0, 0.1 - flap * 0.8], y: -w * 0.05 };
    if (e.state === 'wind') return { ...p, body: [-0.8, 0, 0], tail: [1.4, 0, 0], head: [0.6, 0, 0] };
    if (e.state === 'strike') return { ...p, body: [0.6, 0, 0], tail: [0.1, 0, 0], head: [-0.4, 0, 0] };
    if (e.state === 'stagger') return { ...p, body: [0.4, 0, sin(t * 9) * 0.5], wingL: [0, 0, 0.9], wingR: [0, 0, -0.9] };
    return p;
  },
  cairn(e, t, run) {
    const s = sin(e.stride * 2.4), b = sin(t * 0.9), p = { hips: [0.02, s * run * 0.12, s * run * 0.05], chest: [0.08 + b * 0.02, -s * run * 0.2, 0], head: [b * 0.03, sin(t * 0.4) * 0.25 * (1 - run), 0], armL: [-s * run * 0.5 - 0.05, 0, 0.06 + b * 0.02], foreL: [-0.18, 0, 0], armR: [s * run * 0.5 - 0.05, 0, -0.06 - b * 0.02], foreR: [-0.18, 0, 0], legL: [s * run * 0.5, 0, 0], shinL: [Math.max(0, -cos(e.stride * 2.4)) * run * 0.5, 0, 0], legR: [-s * run * 0.5, 0, 0], shinR: [Math.max(0, cos(e.stride * 2.4)) * run * 0.5, 0, 0], y: b * 0.012 - Math.abs(s) * run * 0.05 };
    const m = e.move?.name;
    if (!e.seen && e.state === 'idle') return { ...p, y: -0.42, chest: [0.45, 0, 0], head: [0.55, 0, 0], armL: [-0.35, 0, 0.1], armR: [-0.35, 0, -0.1], foreL: [-0.5, 0, 0], foreR: [-0.5, 0, 0], legL: [-1.1, 0, 0.1], shinL: [1.1, 0, 0], legR: [-1.1, 0, -0.1], shinR: [1.1, 0, 0] }; // asleep
    if (e.state === 'wind') return m === 'slam' ? { ...p, y: 0.05, chest: [-0.45, 0, 0], head: [0.3, 0, 0], armL: [-2.75, 0, -0.15], armR: [-2.75, 0, 0.15], foreL: [-0.3, 0, 0], foreR: [-0.3, 0, 0] } : m === 'throw' ? { ...p, chest: [-0.3, -0.5, 0], head: [0.1, 0.4, 0], armR: [-2.9, 0, 0], foreR: [-0.5, 0, 0], armL: [-0.8, 0, 0.2] } : { ...p, chest: [0.1, -0.8, 0], head: [0, 0.6, 0], armR: [-0.7, 0, -1.0], foreR: [-0.3, 0, 0] };
    if (e.state === 'strike') return m === 'slam' ? { ...p, y: -0.3, hips: [0.3, 0, 0], chest: [0.65, 0, 0], head: [-0.6, 0, 0], armL: [-1.25, 0, -0.1], armR: [-1.25, 0, 0.1], legL: [-0.8, 0, 0], shinL: [0.6, 0, 0], legR: [-0.8, 0, 0], shinR: [0.6, 0, 0] } : m === 'throw' ? { ...p, chest: [0.45, 0.4, 0], armR: [-1.1, 0, 0.1], armL: [0.4, 0, 0.2] } : { ...p, chest: [0.25, 0.9, 0], head: [0, -0.6, 0], armR: [-1.15, 0, 0.75] };
    if (e.state === 'rest') return { ...p, y: -0.12, chest: [0.4, 0, 0], head: [0.1, 0, 0], armL: [-0.75, 0, 0], armR: [-0.75, 0, 0] };
    if (e.state === 'stagger') return { ...p, y: -0.5, chest: [0.6, 0, 0.08], head: [0.5, 0, 0.1], armL: [-0.6, 0, 0.25], armR: [-0.6, 0, -0.25], legL: [-1.25, 0, 0], shinL: [1.3, 0, 0], legR: [-1.25, 0, 0], shinR: [1.3, 0, 0] };
    return p;
  },
  ...MORE_POSE,
};

export class Beast {
  constructor(kind) {
    this.kind = kind; this.bones = SKELETON[kind]; this.at = Object.fromEntries(this.bones.map(([n], i) => [n, i]));
    this.palette = new Float32Array(this.bones.length * 12); this.now = {}; this.y = 0; this.run = 0; this.stride = 0; this.t = Math.random() * 9;
  }
  update(dt, e) {
    this.t += dt;
    const pace = dt ? (e.stride - this.stride) / dt : 0; this.stride = e.stride;
    this.run = lerp(this.run, smooth(0.1, 1.6, pace), ease(9, dt));
    const p = POSE[this.kind](e, this.t, this.run), k = ease(e.state === 'strike' ? 32 : e.state === 'wind' ? 9 : e.state === 'stagger' ? 16 : 11, dt), wing = (this.kind === 'moth' || this.kind === 'kite') && e.state !== 'stagger';
    this.y = lerp(this.y, p.y || 0, k);
    const pos = [], rot = [], root = qeuler(0, e.yaw, 0), out = this.palette, back = e.hurt > 0 ? e.hurt * 1.2 : 0;
    this.bones.forEach(([n, parent, j], i) => {
      const want = p[n] || [0, 0, 0], a = this.now[n] ||= [...want], q = wing && /wing|hind|out/.test(n) ? 1 : k;
      for (let c = 0; c < 3; c++) a[c] = lerp(a[c], want[c], q);
      const local = qeuler(...a);
      if (parent) { const o = this.at[parent]; pos[i] = add(pos[o], qrot(rot[o], sub(j, this.bones[o][2]))); rot[i] = n === 'shield' ? qmul(root, qeuler(0, -0.2, 0)) : qmul(rot[o], local); } // a shield stays upright however the arm is bent
      else { rot[i] = qmul(qmul(root, qeuler(-back, 0, 0)), local); pos[i] = add([e.x, e.y + this.y, e.z], qrot(root, j)); }
      const [x, y, z, w] = rot[i], t = sub(pos[i], qrot(rot[i], j)), o = i * 12;
      out.set([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), t[0], 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), t[1], 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y), t[2]], o);
    });
    this.pos = pos; this.rot = rot;
  }
  bone(name, p) { const i = this.at[name]; return add(this.pos[i], qrot(this.rot[i], sub(p, this.bones[i][2]))); }
}
export const JOINTS = Object.fromEntries(Object.entries(SKELETON).map(([k, b]) => [k, b.length]));
