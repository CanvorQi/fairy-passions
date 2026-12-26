// Weapon models and where they are: in the hand, or stowed on the body.
// Models are built around the grip: y runs along the weapon, z is its flat or front side.
import { add, clamp, cross, lerp, norm, qrot, scale, sub } from './math.js';
import { MAT, Sculpt, cone, ellipsoid, hex } from './sculpt.js';
import { B, armDir } from './body.js';

const w0 = () => [0, 1], w1 = () => [1, 1];
const GOLD = hex('#e3b355'), STEEL = hex('#d3dee8'), DARK = hex('#3a2a28');
// A flat double-edged blade between two heights
function blade(m, y0, y1, width, thick, color, { edge = color, curve = 0, w = w0, x0 = 0 } = {}) {
  m.sheet({
    nu: 12, closed: true, w, mat: MAT.METAL, vs: [0, 0.02, 0.2, 0.4, 0.6, 0.75, 0.88, 0.95, 1], us: [0, 0.08, 0.17, 0.25, 0.33, 0.42, 0.5, 0.58, 0.67, 0.75, 0.83, 0.92, 1], color: u => (Math.abs(Math.sin(u * Math.PI * 2)) > 0.8 ? edge : color),
    f: (u, v) => { const a = u * Math.PI * 2, k = (v < 0.02 ? 0.85 : 1) * (1 - 0.25 * v) * (v > 0.8 ? 1 - ((v - 0.8) / 0.2) ** 1.6 * 0.985 : 1); return [x0 + Math.sin(a) * width * k + curve * v * v, lerp(y0, y1, v), Math.cos(a) * thick * k * (1 - Math.abs(Math.sin(a)) * 0.6)]; },
  });
}
const rod = (m, a, b, ra, rb, color, mat = MAT.LEATHER, w = w0, cell = 0.006) => { const pad = Math.max(ra, rb) + cell * 1.5, p = Array(3).fill(pad); m.solid(q => cone(q, a, b, ra, rb), sub([0, 1, 2].map(k => Math.min(a[k], b[k])), p), add([0, 1, 2].map(k => Math.max(a[k], b[k])), p), cell, { color, mat, w }); };
const ball = (m, p, r, color, mat = MAT.GEM, w = w0) => { const pad = r.map(v => v * 1.6); m.solid(q => ellipsoid(q, p, r), sub(p, pad), add(p, pad), Math.min(...r) * 0.42, { color, mat, w }); };

const BUILD = {
  Sword(m) {
    const E = hex('#1f6e5c');
    blade(m, 0.075, 0.78, 0.0185, 0.0055, STEEL, { edge: hex('#f2f8fb') }); blade(m, 0.07, 0.4, 0.006, 0.0075, GOLD);
    rod(m, [0, -0.075, 0], [0, 0.06, 0], 0.0105, 0.0105, E, MAT.LEATHER, w0, 0.0045); ball(m, [0, -0.09, 0], [0.016, 0.016, 0.016], hex('#4ff0c0'));
    for (const s of [1, -1]) m.lock([[0, 0.066, 0], [s * 0.04, 0.074, 0], [s * 0.088, 0.108, 0]], { width: 0.013, thick: 0.6, root: GOLD, tip: GOLD, away: p => [p[0], p[1], p[2] - 1], n: 8, mat: MAT.METAL, w: w0 });
    ball(m, [0, 0.068, 0], [0.018, 0.016, 0.014], GOLD, MAT.METAL);
  },
  Spear(m) {
    const F = hex('#c93a2b');
    rod(m, [0, -0.75, 0], [0, 0.78, 0], 0.0115, 0.0125, DARK, MAT.LEATHER, w0, 0.0075);
    for (const [y, l] of [[-0.74, 0.05], [-0.25, 0.02], [0.35, 0.02], [0.72, 0.07]]) rod(m, [0, y, 0], [0, y + l, 0], 0.017, 0.017, GOLD, MAT.METAL);
    blade(m, 0.79, 1.22, 0.036, 0.009, STEEL, { edge: hex('#ffd9a8') });
    for (const s of [1, -1]) { m.lock([[0, 0.79, 0], [s * 0.055, 0.83, 0], [s * 0.06, 0.93, 0], [s * 0.035, 1.0, 0]], { width: 0.014, thick: 0.45, root: GOLD, tip: F, away: p => [p[0], p[1], p[2] - 1], n: 10, mat: MAT.METAL, w: w0 }); }
    ball(m, [0, 0.83, 0.006], [0.015, 0.02, 0.014], hex('#ff9a3c')); m.lock([[0, 0.74, 0], [0.02, 0.6, 0.02], [0.035, 0.45, 0.01]], { width: 0.016, thick: 0.5, root: F, tip: F, away: p => [p[0], p[1], p[2] - 1], n: 9, mat: MAT.CLOTH, w: w0 });
    blade(m, -0.76, -0.86, 0.013, 0.013, GOLD);
  },
  Book(m) { // two halves around the spine; bones 0 and 1 turn them
    const N = hex('#2a3f78'), S = hex('#cfd9e6'), PAGE = hex('#f4efe2');
    for (const [s, w] of [[1, w0], [-1, w1]]) {
      const slab = (x0, x1, h, z0, z1, color, mat) => m.solid(p => { const q = [Math.abs(p[0] - s * (x0 + x1) / 2) - (x1 - x0) / 2, Math.abs(p[1]) - h, Math.abs(p[2] - (z0 + z1) / 2) - (z1 - z0) / 2].map(v => v + 0.002); return Math.hypot(...q.map(v => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - 0.002; }, [Math.min(s * x0, s * x1) - 0.01, -h - 0.01, z0 - 0.01], [Math.max(s * x0, s * x1) + 0.01, h + 0.01, z1 + 0.01], 0.0055, { color, mat, w });
      slab(0, 0.125, 0.092, -0.012, 0, N, MAT.LEATHER); slab(0.004, 0.115, 0.083, 0, 0.02, PAGE, MAT.CLOTH);
      for (const y of [1, -1]) ball(m, [s * 0.112, y * 0.08, -0.007], [0.018, 0.018, 0.009], S, MAT.METAL, w);
    }
    ball(m, [0.062, 0, -0.013], [0.017, 0.022, 0.007], hex('#66e4ff'));
  },
  Bow(m) { // bone 1 is the middle of the string
    const L = hex('#7a5532'), G = hex('#86b04a'), limb = v => [0, v * 0.62, 0.1 - 0.2 * Math.abs(v) ** 1.7 + (Math.abs(v) > 0.85 ? (Math.abs(v) - 0.85) * 0.5 : 0)];
    for (const s of [1, -1]) {
      m.sheet({ nu: 10, nv: 22, closed: true, mat: MAT.LEATHER, w: w0, color: (u, v) => (v > 0.88 ? GOLD : v < 0.16 ? DARK : L), f: (u, v) => { const a = u * Math.PI * 2, r = lerp(0.0165, 0.005, v ** 1.4), c = limb(s * v); return [c[0] + Math.sin(a) * r * 1.25, c[1], c[2] + Math.cos(a) * r]; } });
      for (const [v, l] of [[0.3, 0.06], [0.5, 0.05], [0.7, 0.04]]) m.lock([limb(s * v), add(limb(s * v), [0.012, s * 0.02, l * 0.5]), add(limb(s * v), [0.004, s * 0.045, l])], { width: 0.0125, thick: 0.25, root: G, tip: G, away: p => [p[0] - 1, p[1], p[2]], n: 7, blunt: 0.2, mat: MAT.CLOTH, w: w0 });
      const end = limb(s * 0.97), mid = [0, 0, -0.105];
      m.sheet({ nu: 4, nv: 1, closed: true, mat: MAT.CLOTH, color: hex('#f7f0dc'), w: p => (Math.abs(p[1]) < 0.05 ? [1, 1] : [0, 1]), f: (u, v) => { const a = u * Math.PI * 2, c = [0, lerp(end[1], 0, v), lerp(end[2], mid[2], v)]; return [c[0] + Math.sin(a) * 0.0022, c[1], c[2] + Math.cos(a) * 0.0022]; } });
    }
    ball(m, [0, 0.07, 0.112], [0.01, 0.014, 0.009], hex('#b8f05a'));
  },
  Arrow(m) {
    rod(m, [0, -0.36, 0], [0, 0.36, 0], 0.0045, 0.0045, hex('#8a6a44'), MAT.LEATHER, w0, 0.004); blade(m, 0.35, 0.43, 0.014, 0.006, STEEL);
    for (let k = 0; k < 3; k++) { const a = k * 2.094, d = [Math.sin(a), 0, Math.cos(a)]; m.lock([[0, -0.24, 0], add([0, -0.32, 0], d, 0.016), add([0, -0.38, 0], d, 0.02)], { width: 0.016, thick: 0.16, root: hex('#86b04a'), tip: hex('#e6d9bd'), away: p => add(p, [d[2], 0, -d[0]]), n: 5, blunt: 0.4, sharp: 9, mat: MAT.CLOTH, w: w0 }); }
  },
  Rock(m) {
    const cuts = Array.from({ length: 12 }, (_, i) => { const a = i * 2.4, y = 1 - (i + 0.5) / 6; return [norm([Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y)]), 0.36 + 0.07 * Math.sin(i * 5.1)]; });
    m.solid(p => Math.max(...cuts.map(([n, d]) => n[0] * p[0] + n[1] * p[1] + n[2] * p[2] - d)), [-0.6, -0.6, -0.6], [0.6, 0.6, 0.6], 0.06, { color: hex('#8d867d'), mat: MAT.CLOTH, w: w0 });
  },
};
export function buildWeapon(kind) { const m = new Sculpt(); BUILD[kind](m); return m.finish(); }

// Writes one rigid frame (origin, y, z, size) as a bone
export function frame(out, i, p, y, z, size = 1) {
  y = norm(y); const x = norm(cross(y, z)); z = cross(x, y);
  for (let r = 0; r < 3; r++) out.set([x[r] * size, y[r] * size, z[r] * size, p[r]], i * 12 + r * 4);
  return out;
}

// Where an actor's weapon is right now. grow: 0..1 while it appears in the hand
export function placeWeapon(actor, who, armed, grow, time) {
  const out = actor.weapon ||= new Float32Array(24), { weapon: kind, sheath } = who, stowed = !armed;
  if (kind === 'Book') {
    const open = armed ? 0.18 : 1.5, b = B[sheath.bone];
    let p, y, z;
    if (stowed) { p = actor.bone(sheath.bone, sheath.at); y = qrot(actor.rot[b], sheath.dir); z = qrot(actor.rot[b], sheath.front); }
    else { const [x, up, f] = actor.axes('hips'); p = add(add(add(actor.pos[B.chest], x, 0.36), f, 0.34), [0, 1, 0], 0.02 + Math.sin(time * 2.2) * 0.025); y = norm(add([0, 1, 0], f, 0.75)); z = norm(add(add(scale(f, -1), [0, 1, 0], 0.7), x, -0.5)); void up; }
    const x = norm(cross(y, z)); z = cross(x, norm(y));
    [1, -1].forEach((s, i) => { const flap = armed ? open + Math.sin(time * 1.7 + i * 2) * 0.05 : open, z2 = add(scale(z, Math.cos(flap)), x, -s * Math.sin(flap)); frame(out, i, p, y, z2, grow * 1.15); });
    return out;
  }
  actor.nock = null;
  if (stowed) { const b = B[sheath.bone], p = actor.bone(sheath.bone, sheath.at), y = qrot(actor.rot[b], sheath.dir), z = qrot(actor.rot[b], sheath.front); frame(out, 0, p, y, z, 1); frame(out, 1, p, y, z, 1); return out; }
  const n = kind === 'Bow' ? 'L' : 'R', s = n === 'L' ? 1 : -1, i = B['hand' + n], q = actor.rot[i], a = qrot(q, armDir(s)), thumb = qrot(q, [0, 0, 1]), palm = cross(a, thumb), side = scale(palm, s);
  const p = add(add(actor.pos[i], a, 0.074), side, -0.016), g = actor.grip || 0;
  if (kind === 'Bow') {
    frame(out, 0, p, thumb, a, grow); frame(out, 1, p, thumb, a, grow);
    if (actor.pull > 0.02) { // the string follows the right hand
      const h = actor.pos[B.handR], hand = add(h, qrot(actor.rot[B.handR], armDir(-1)), 0.09), rest = add(p, a, -0.105 * grow), d = scale(sub(hand, rest), clamp(actor.pull) * 0.9);
      for (let r = 0; r < 3; r++) out[12 + r * 4 + 3] += d[r];
      actor.nock = [add(rest, d), p];
    }
    return out;
  }
  const y = add(scale(thumb, Math.cos(g)), a, Math.sin(g)); frame(out, 0, p, y, palm, grow); frame(out, 1, p, y, palm, grow);
  return out;
}
