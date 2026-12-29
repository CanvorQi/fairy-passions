// The shared body: skeleton, anatomy as distance functions, skin weights, head and hands.
// Rest pose: facing +z, arms held 40 degrees out. +x is her left. Metres.
import { add, dot, len, norm, scale, smooth, sub } from './math.js';
import { MAT, cone, ellipsoid, smax, smin } from './sculpt.js';

export const ARM_ANGLE = 40 * Math.PI / 180;
const sa = Math.sin(ARM_ANGLE), ca = Math.cos(ARM_ANGLE);
export const armDir = s => [s * sa, -ca, 0];
const shoulder = s => [s * 0.146, 1.383, -0.008];
const elbow = s => add(shoulder(s), armDir(s), 0.25), wrist = s => add(shoulder(s), armDir(s), 0.47);
const side = (s, n) => [
  [`arm${n}`, 'chest', shoulder(s)], [`fore${n}`, `arm${n}`, elbow(s)], [`hand${n}`, `fore${n}`, wrist(s)],
  [`thigh${n}`, 'hips', [s * 0.083, 0.9, 0]], [`shin${n}`, `thigh${n}`, [s * 0.077, 0.485, 0.008]], [`foot${n}`, `shin${n}`, [s * 0.073, 0.085, -0.02]],
];
// name, parent, joint position
export const BONES = [
  ['hips', null, [0, 0.96, 0]], ['spine', 'hips', [0, 1.06, 0]], ['chest', 'spine', [0, 1.19, -0.005]],
  ['neck', 'chest', [0, 1.425, -0.012]], ['head', 'neck', [0, 1.505, -0.004]], ...side(1, 'L'), ...side(-1, 'R'),
];
export const B = Object.fromEntries(BONES.map(([n], i) => [n, i]));
export const BUST = 1.252; // height of the bust
export const HEAD = [0, 1.605, 0]; // centre of the skull
const J = Object.fromEntries(BONES.map(([n, , p]) => [n, p]));

// ---------- Anatomy ----------

// Differences between people, set while a model is made. The playable cast uses these defaults
export const STATURE = { bust: 1, belly: 0, broad: 0, heel: 0.03 };
export const stature = { ...STATURE };

export function torso(p) {
  const m = [Math.abs(p[0]), p[1], p[2]];
  const { bust, belly, broad } = stature;
  let d = ellipsoid(p, [0, 1.25, -0.012], [0.113 + broad * 0.018, 0.165, 0.081 + broad * 0.01]);
  d = smin(d, ellipsoid(p, [0, 1.085, -0.002], [0.075 + broad * 0.03, 0.13, 0.061 + broad * 0.015]), 0.05);
  d = smin(d, ellipsoid(p, [0, 0.955, -0.006], [0.138 - broad * 0.006, 0.1, 0.092]), 0.07);
  d = smin(d, ellipsoid(m, [0.066, 0.925, -0.052], [0.078, 0.085, 0.07]), 0.04);
  if (bust) d = smin(d, ellipsoid(m, [0.058, 1.252, 0.062], [0.058, 0.06, 0.05]), 0.03);
  if (belly) d = smin(d, ellipsoid(p, [0, 1.075, 0.045], [0.118 * belly, 0.125 * belly, 0.092 * belly]), 0.05);
  d = smin(d, cone(m, [0.03, 1.402, -0.018], [0.142, 1.386, -0.01], 0.03 + broad * 0.008, 0.033 + broad * 0.012), 0.05);
  return smin(d, cone(p, [0, 1.37, -0.02], [0, 1.53, 0], 0.032 + broad * 0.012, 0.0275 + broad * 0.012), 0.05);
}
export const leg = s => p => {
  let d = cone(p, [s * 0.085, 0.93, 0], [s * 0.077, 0.5, 0.006], 0.08, 0.043);
  d = smin(d, ellipsoid(p, [s * 0.084, 0.76, 0.012], [0.067, 0.17, 0.068]), 0.05);
  d = smin(d, cone(p, [s * 0.077, 0.49, 0.006], [s * 0.073, 0.1, -0.018], 0.04, 0.0245), 0.03);
  return smin(d, ellipsoid(p, [s * 0.079, 0.35, -0.022], [0.037, 0.105, 0.041]), 0.045);
};
export const arm = s => {
  const a = shoulder(s), b = elbow(s), c = wrist(s), mid = add(a, armDir(s), 0.1), belly = add(b, armDir(s), 0.06), k = stature.broad * 0.011;
  return p => smin(smin(cone(p, a, b, 0.035, 0.027), cone(p, b, c, 0.027, 0.0195), 0.02), Math.min(len(sub(p, mid)) - 0.0345, len(sub(p, belly)) - 0.029), 0.03) - k;
};

// Skull, jaw, chin, nose, lips and eye sockets; hair is fitted to this, without the ears
export function skull(p) {
  const q = sub(p, HEAD), m = [Math.abs(q[0]), q[1], q[2]];
  let d = ellipsoid(q, [0, 0.03, -0.014], [0.08, 0.086, 0.096]);
  d = smin(d, ellipsoid(q, [0, -0.019, 0.026], [0.067, 0.061, 0.057]), 0.03);
  d = smin(d, cone(m, [0.0405, -0.042, 0.01], [0.007, -0.0815, 0.0565], 0.0185, 0.0145), 0.034);
  d = smin(d, ellipsoid(m, [0.038, -0.034, 0.05], [0.023, 0.02, 0.0175]), 0.03);
  d = smax(d, -ellipsoid(m, [0.036, -0.012, 0.107], [0.028, 0.021, 0.021]), 0.02);
  d = smin(d, cone(q, [0, -0.004, 0.078], [0, -0.0375, 0.0915], 0.0026, 0.0036), 0.013);
  return smin(d, ellipsoid(q, [0, -0.0585, 0.077], [0.0115, 0.006, 0.0065]), 0.012);
}
export function head(p) {
  const m = [Math.abs(p[0]), p[1] - HEAD[1], p[2]];
  const ear = smax(ellipsoid(m, [0.082, -0.012, -0.006], [0.008, 0.027, 0.017]), -ellipsoid(m, [0.091, -0.01, 0], [0.007, 0.017, 0.009]), 0.004);
  return smin(skull(p), ear, 0.008);
}

// Relaxed hand; the palm faces the thigh and the thumb points forward
export function hand(s, grow = 0) {
  const o = wrist(s), a = armDir(s), z = [0, 0, 1], n = [-s * ca, -sa, 0]; // n: towards the palm
  const at = (along, across, palm) => add(add(add(o, a, along), z, across), n, palm);
  const bones = [];
  [[-0.026, 0.053, 0.006], [-0.0095, 0.063, 0.0068], [0.0085, 0.066, 0.0068], [0.0255, 0.06, 0.0066]].forEach(([across, l, r], i) => {
    let pos = [0.078 - Math.abs(i - 1.8) * 0.004, across, 0.002], bend = 0.2 + (3 - i) * 0.07;
    for (const part of [0.44, 0.31, 0.25]) {
      const next = [pos[0] + Math.cos(bend) * l * part, pos[1] * 1.02, pos[2] + Math.sin(bend) * l * part];
      bones.push([at(...pos), at(...next), r + grow, r * 0.9 + grow]);
      pos = next; bend += 0.34;
    }
  });
  const thumb = [[0.016, 0.02, 0.006], [0.044, 0.041, 0.014], [0.066, 0.047, 0.02], [0.082, 0.047, 0.025]].map(t => at(...t));
  const palm = [[at(0.02, -0.014, 0), at(0.074, -0.02, 0.001)], [at(0.02, 0.01, 0), at(0.076, 0.018, 0.001)], [at(-0.02, 0, 0), at(0.02, 0, 0)]];
  return p => {
    let d = 1;
    for (const [x, y] of palm) d = smin(d, cone(p, x, y, 0.0165 + grow, 0.0125 + grow), 0.018);
    let t = 1;
    for (let k = 0; k < 3; k++) t = smin(t, cone(p, thumb[k], thumb[k + 1], (k ? 0.0085 : 0.012) + grow, 0.0072 + grow), 0.006);
    d = smin(d, t, 0.012);
    for (const b of bones) d = Math.min(d, smin(d, cone(p, ...b), 0.005));
    return d;
  };
}

// ---------- Weights: flat lists of bone, weight ----------

export const W = {
  torso(p) {
    const y = p[1], hip = 1 - smooth(1.0, 1.1, y), chest = smooth(1.1, 1.24, y), neck = smooth(1.39, 1.45, y), head = smooth(1.47, 1.525, y);
    return [B.hips, hip, B.spine, (1 - hip) * (1 - chest), B.chest, chest * (1 - neck), neck > 0 ? B.neck : B.chest, neck * (1 - head), B.head, head].slice(neck > 0 ? 2 : 0, neck > 0 ? 10 : 6);
  },
  arm: s => p => {
    const n = s > 0 ? 'L' : 'R', t = dot(sub(p, J[`arm${n}`]), armDir(s));
    const chest = 1 - smooth(-0.05, 0.03, t), fore = smooth(0.215, 0.285, t), h = smooth(0.445, 0.49, t);
    return [B.chest, chest, B[`arm${n}`], (1 - chest) * (1 - fore), B[`fore${n}`], fore * (1 - h), B[`hand${n}`], h];
  },
  leg: s => p => {
    const n = s > 0 ? 'L' : 'R', hip = smooth(0.84, 0.97, p[1]), shin = 1 - smooth(0.43, 0.54, p[1]), foot = 1 - smooth(0.06, 0.13, p[1]);
    return [B.hips, hip, B[`thigh${n}`], (1 - hip) * (1 - shin), B[`shin${n}`], shin * (1 - foot), B[`foot${n}`], foot];
  },
  bone: name => { const w = [B[name], 1]; return () => w; },
};

// ---------- Skin ----------

export function addSkin(m, { skin }) {
  // Soft, sphere-like normals keep the shading on the face clean
  m.solid(head, [-0.1, 1.485, -0.125], [0.1, 1.735, 0.115], 0.0036, {
    color: skin, mat: MAT.FACE, w: W.bone('head'),
    normal: (p, g) => norm(add(scale(g, 0.45), norm(sub(p, [0, 1.6, -0.03])), p[2] > 0.02 ? 0.55 : 0.2)),
  });
  m.wrap(torso, [0, 1.428, -0.012], [0, 1.53, -0.002], { off: 0, nu: 28, nv: 12, color: skin, mat: MAT.SKIN, w: W.torso });
  for (const s of [-1, 1]) {
    m.wrap(arm(s), add(shoulder(s), armDir(s), 0.07), wrist(s), { off: 0, nu: 20, nv: 24, color: skin, mat: MAT.SKIN, w: W.arm(s), max: 0.08 });
  }
}
export function addHands(m, color, mat, grow = 0) {
  for (const s of [-1, 1]) {
    const c = add(wrist(s), armDir(s), 0.07), r = [0.085, 0.085, 0.07];
    m.solid(hand(s, grow), sub(c, r), add(c, r), 0.0034, { color, mat, w: W.bone(s > 0 ? 'handL' : 'handR') });
  }
}
export { shoulder };
