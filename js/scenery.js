// Turns the world into meshes and textures: terrain, trees, rocks, ruins, flowers, grass and wings.
import { add, clamp, cross, lerp, norm, rng, scale, smooth, sub } from './math.js';
import { HALF, N, SIZE, noise } from './world.js';
import { drawTown, pieces, sailMesh, townMesh } from './town.js';
import { MILL } from './places.js';
import { coastMesh } from './coasttown.js';
import { COAST_HOUSES } from './coast.js';

const PROP = [3, 3, 2, 4], { sin, cos, PI } = Math;

export class Shape {
  constructor() { this.v = []; }
  tri(a, b, c, col, kind = 0, n = null, uv = [[0, 0], [0, 0], [0, 0]]) {
    const f = n || norm(cross(sub(b, a), sub(c, a)));
    [a, b, c].forEach((p, i) => this.v.push(...p, ...(Array.isArray(f[0]) ? f[i] : f), ...uv[i], ...(Array.isArray(col[0]) ? col[i] : col), kind));
  }
  quad(a, b, c, d, col, kind, n, uv) {
    const pick = (o, k) => (Array.isArray(o?.[0]) ? k.map(i => o[i]) : o);
    this.tri(a, b, c, pick(col, [0, 1, 2]), kind, pick(n, [0, 1, 2]), uv && pick(uv, [0, 1, 2]));
    this.tri(a, c, d, pick(col, [0, 2, 3]), kind, pick(n, [0, 2, 3]), uv && pick(uv, [0, 2, 3]));
  }
  // Rings of [x, y, z, radius]; the last one is closed off
  tube(rings, sides, col, { flute = 0, cap = true, kind = 0, flat = false } = {}) {
    const P = rings.map(([x, y, z, r]) => Array.from({ length: sides + 1 }, (_, i) => { const a = i / sides * PI * 2, q = r * (1 - flute * (i % 2)); return [x + sin(a) * q, y, z + cos(a) * q]; }));
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
      const nn = k => { const a = k / sides * PI * 2; return norm([sin(a), (rings[j][3] - rings[j + 1][3]) / (Math.abs(rings[j + 1][1] - rings[j][1]) + 0.01) * 0.6, cos(a)]); };
      this.quad(P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i], col, kind, flat ? null : [nn(i), nn(i + 1), nn(i + 1), nn(i)]);
    }
    if (cap) { const t = rings.at(-1), T = P.at(-1); for (let i = 0; i < sides; i++) this.tri([t[0], t[1], t[2]], T[i], T[i + 1], col, kind, [0, 1, 0]); }
  }
  box(c, half, turn, col) {
    const x = [cos(turn) * half[0], 0, -sin(turn) * half[0]], z = [sin(turn) * half[2], 0, cos(turn) * half[2]], y = [0, half[1], 0], at = (i, j, k) => add(add(add(c, x, i), y, j), z, k);
    for (const [a, b, d, e] of [[[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]]]) this.quad(at(...a), at(...b), at(...d), at(...e), col);
  }
}

// ---------- Textures ----------

export function noiseTexture(size = 256) {
  const out = new Uint8Array(size * size * 4), R = rng(5);
  for (let ch = 0; ch < 3; ch++) {
    const grids = [4, 8, 16, 32, 64].map(n => ({ n, g: Float32Array.from({ length: n * n }, R) }));
    let lo = 9, hi = -9; const v = new Float32Array(size * size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      let s = 0, a = 0.5;
      for (const { n, g } of grids.slice(ch)) {
        const u = x / size * n, w = y / size * n, i = Math.floor(u), j = Math.floor(w), p = smooth(0, 1, u - i), q = smooth(0, 1, w - j), at = (k, l) => g[(k % n) + (l % n) * n];
        s += a * lerp(lerp(at(i, j), at(i + 1, j), p), lerp(at(i, j + 1), at(i + 1, j + 1), p), q); a *= 0.5;
      }
      v[y * size + x] = s; lo = Math.min(lo, s); hi = Math.max(hi, s);
    }
    v.forEach((s, i) => { out[i * 4 + ch] = (s - lo) / (hi - lo) * 255; });
  }
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  return out;
}

export function leafTexture(size = 256) {
  const canvas = document.createElement('canvas'), R = rng(11);
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d');
  c.translate(size / 2, size / 2);
  for (let k = 0; k < 46; k++) {
    const ring = k / 46, a = k * 2.4 + R() * 0.5, d = size * 0.39 * Math.sqrt(1 - ring) * (0.9 + R() * 0.15), l = size * (0.1 + R() * 0.045), g = Math.round(172 + ring * 70 + R() * 13);
    c.save(); c.translate(cos(a) * d, sin(a) * d); c.rotate(a + (R() - 0.5) * 1.3);
    c.fillStyle = `rgb(${g},${g},${g})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * 0.1, -l * 0.72, l, 0); c.quadraticCurveTo(-l * 0.1, l * 0.72, -l, 0); c.fill();
    c.strokeStyle = 'rgba(110,120,110,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-l * 0.8, 0); c.lineTo(l * 0.8, 0); c.stroke(); c.restore();
  }
  const d = c.getImageData(0, 0, size, size).data;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] < 8) d[i] = d[i + 1] = d[i + 2] = 200;
  return new Uint8Array(d.buffer);
}

// ---------- Plants and stones ----------

function tree(kind) {
  const s = new Shape(), R = rng({ oak: 3, pine: 8, blossom: 21 }[kind]), bark = kind === 'pine' ? [0.36, 0.27, 0.23] : kind === 'blossom' ? [0.36, 0.27, 0.29] : [0.45, 0.34, 0.26];
  const puff = (c, r, n, squash = 0.8, size = 1) => {
    for (let k = 0; k < n; k++) {
      const y = 1 - (k + 0.5) / n * 1.75, a = k * 2.39996 + R() * 0.4, q = Math.sqrt(Math.max(0, 1 - y * y)), d = [cos(a) * q, y, sin(a) * q], at = add(c, [d[0], d[1] * squash, d[2]], r * (0.72 + R() * 0.2));
      const h = r * (0.42 + R() * 0.14) * size, side = norm(cross(d, [0.01, 1, 0.02])), up = cross(side, d), t = R() * 6.28, u = add(scale(side, cos(t)), up, sin(t)), v = add(scale(side, -sin(t)), up, cos(t));
      const lean = norm(add(d, [R() - 0.5, R() - 0.5, R() - 0.5], 0.7)), corner = (i, j) => { const p = add(add(at, u, i * h), v, j * h); return add(p, lean, (i * j) * h * 0.18); };
      const pts = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], shade = 0.68 + 0.36 * smooth(-0.9, 0.9, y), nn = pts.map(p => norm(add(norm(sub(p, c)), [0, 0.25, 0])));
      s.quad(...pts, [shade, shade, shade], 1, nn, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };
  if (kind === 'pine') {
    s.tube([[0, 0, 0, 0.32], [0, 0.5, 0, 0.2], [0.03, 3, 0, 0.14], [0, 6.6, 0, 0.03]], 7, bark);
    for (let k = 0; k < 6; k++) { const y = 1.7 + k * 0.92, r = lerp(1.75, 0.42, k / 5); for (let i = 0; i < 5 - (k > 3 ? 1 : 0); i++) { const a = i * 1.2566 + k * 0.8; puff([sin(a) * r * 0.52, y - 0.12, cos(a) * r * 0.52], r * 0.62, 9, 0.5, 1.15); } }
    puff([0, 6.55, 0], 0.42, 8, 1.5);
  } else {
    const h = kind === 'oak' ? 2.5 : 2.1, bend = kind === 'oak' ? 0.18 : 0.45;
    s.tube([[0, -0.1, 0, 0.48], [0.02, 0.28, 0, 0.29], [bend * 0.5, h * 0.5, 0.05, 0.22], [bend, h, 0, 0.19], [bend * 0.7, h * 1.45, 0.1, 0.1]], 8, bark);
    const blobs = kind === 'oak' ? [[0, 4.3, 0, 1.5], [1.25, 3.55, 0.3, 1.1], [-1.1, 3.7, 0.5, 1.15], [0.1, 3.45, -1.25, 1.1], [0.2, 3.35, 1.3, 1], [-0.7, 4.75, -0.6, 1]] : [[0.3, 3.7, 0, 1.25], [1.6, 3.2, 0.2, 0.95], [-1.15, 3.15, 0.5, 1], [0.4, 3.05, -1.4, 0.95], [0.5, 2.9, 1.45, 0.9]];
    for (const [x, y, z, r] of blobs) { const mid = [lerp(bend, x, 0.5), lerp(h, y, 0.4), z * 0.4]; s.tube([[bend, h * 0.92, 0, 0.13], [...mid, 0.09], [x * 0.9, y - 0.2, z * 0.9, 0.04]], 5, bark, { cap: false }); puff([x, y, z], r, Math.round(30 * r), 0.78); }
  }
  return s.v;
}

function rock(seed) {
  const s = new Shape(), R = rng(seed), cuts = Array.from({ length: 13 }, () => ({ n: norm([R() - 0.5, (R() - 0.35) * 0.9, R() - 0.5]), d: 0.66 + R() * 0.24 })), n = 12;
  const at = (i, j) => { // a sphere trimmed by random planes gives clean chiselled faces
    const a = i / n * PI * 2, e = (j / 8 - 0.5) * PI, d = [cos(a) * cos(e), sin(e), sin(a) * cos(e)]; let r = 1;
    for (const c of cuts) { const k = d[0] * c.n[0] + d[1] * c.n[1] + d[2] * c.n[2]; if (k > 0) r = Math.min(r, c.d / k); }
    return [d[0] * r, d[1] * r * 0.85, d[2] * r];
  };
  for (let j = 0; j < 8; j++) for (let i = 0; i < n; i++) { const p = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; if (j) s.tri(p[0], p[1], p[3], [0.62, 0.6, 0.6]); if (j < 7) s.tri(p[1], p[2], p[3], [0.62, 0.6, 0.6]); if (!j) s.tri(p[0], p[1], p[2], [0.62, 0.6, 0.6]); }
  return s.v;
}

function flower(kind) {
  const s = new Shape(), green = [0.33, 0.58, 0.3], petals = [6, 5, 8, 5][kind], h = [0.34, 0.28, 0.4, 0.3][kind], col = [[0.98, 0.97, 0.93], [0.55, 0.62, 0.98], [0.99, 0.8, 0.35], [0.97, 0.6, 0.66]][kind];
  for (const [x, z, k] of [[0, 0, 1], [0.12, 0.07, 0.75], [-0.09, 0.1, 0.62]]) {
    const y = h * k, up = [0, 1, 0];
    s.quad([x - 0.007, 0, z], [x + 0.007, 0, z], [x + 0.005, y, z], [x - 0.005, y, z], green, 3, up);
    s.tri([x, 0.02, z], [x + 0.07, 0.1, z + 0.03], [x + 0.02, 0.05, z + 0.04], green, 3, up);
    for (let p = 0; p < petals; p++) {
      const a = p / petals * PI * 2, r = 0.05 * k + 0.012, d = [sin(a), 0, cos(a)], e = [cos(a), 0, -sin(a)], c = [x, y, z], w = r * (kind === 2 ? 0.3 : 0.5), tip = add(add(c, d, r), up, r * 0.35), mid = add(add(c, d, r * 0.6), up, r * 0.36);
      s.quad(c, add(mid, e, w), tip, add(mid, e, -w), [col.map(v => v * 0.8), col, col, col], 3, up);
    }
    s.tri([x - 0.012, y + 0.008, z - 0.009], [x, y + 0.01, z + 0.014], [x + 0.012, y + 0.008, z - 0.009], kind === 2 ? [0.6, 0.36, 0.2] : [0.98, 0.82, 0.35], 3, up);
  }
  return s.v;
}

const STONE = [0.79, 0.76, 0.69], PALE = [0.88, 0.85, 0.77], GOLD = [0.86, 0.68, 0.34], GLOW = [0.35, 0.95, 0.75];
function ruins(world) {
  const s = new Shape();
  for (const b of world.blocks) {
    if (b.type === 'drum') s.tube([[b.x, b.y - 1, b.z, b.r], [b.x, b.y + b.h - 0.06, b.z, b.r], [b.x, b.y + b.h, b.z, b.r - 0.06]], b.r > 2 ? 40 : 16, b.r > 2 ? STONE : PALE);
    if (b.type === 'column') {
      const rings = Array.from({ length: 7 }, (_, k) => [b.x, b.y + b.h * k / 6, b.z, b.r * (1 - 0.14 * k / 6)]);
      s.tube(rings, 20, STONE, { flute: 0.09 });
      if (b.broken) s.box([b.x + 0.08, b.y + b.h, b.z], [b.r * 0.5, 0.22, b.r * 0.42], 0.6, STONE);
      s.tube([[b.x, b.y, b.z, b.r * 1.18], [b.x, b.y + 0.16, b.z, b.r * 1.06]], 16, PALE);
    }
    if (b.type === 'cap') { const k = b.small ? 0.7 : 1; s.tube([[b.x, b.y - 0.1, b.z, 0.5 * k], [b.x, b.y + 0.14, b.z, 0.74 * k]], 16, PALE); s.box([b.x, b.y + 0.27, b.z], [0.78 * k, 0.13, 0.78 * k], b.turn, PALE); if (b.small) s.tube([[b.x, b.y + 0.4, b.z, 0.2], [b.x, b.y + 0.62, b.z, 0.26], [b.x, b.y + 0.95, b.z, 0.02]], 6, GLOW, { kind: 2, flat: true }); }
    if (b.type === 'beam') { const [p, q] = b.from.map(a => [b.cx + sin(a) * b.r, b.y, b.cz + cos(a) * b.r]), y = Math.max(world.height(p[0], p[2]), world.height(q[0], q[2])) + 6.42, d = sub(q, p); s.box([(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2], [Math.hypot(d[0], d[2]) / 2 + 0.7, 0.3, 0.6], Math.atan2(-d[2], d[0]), STONE); }
    if (b.type === 'fallen') { // a column lying on its side
      const P = new Shape(); P.tube([[0, -b.h / 2, 0, b.r], [0, b.h / 2, 0, b.r * 0.92]], 20, STONE, { flute: 0.09 }); P.tube([[0, -b.h / 2 - 0.01, 0, 0.01], [0, -b.h / 2, 0, b.r]], 20, STONE, { cap: false });
      const t = v => { const [x, y, z] = v; return [x * cos(b.turn) + y * sin(b.turn), -z, -x * sin(b.turn) + y * cos(b.turn)]; };
      for (let i = 0; i < P.v.length; i += 12) s.v.push(...add(t(P.v.slice(i, i + 3)), [b.x, b.y + b.r * 0.7, b.z]), ...t(P.v.slice(i + 3, i + 6)), ...P.v.slice(i + 6, i + 12));
    }
  }
  for (const w of world.waystones) {
    s.tube([[w.x, w.y - 0.6, w.z, 1.25], [w.x, w.y + 0.1, w.z, 1.25], [w.x, w.y + 0.16, w.z, 1.15]], 8, STONE, { flat: true });
    s.tube([[w.x, w.y + 0.1, w.z, 0.72], [w.x, w.y + 0.45, w.z, 0.56], [w.x, w.y + 0.5, w.z, 0.38], [w.x, w.y + 1.55, w.z, 0.24], [w.x, w.y + 1.62, w.z, 0.38], [w.x, w.y + 1.74, w.z, 0.38]], 6, PALE, { flat: true });
    s.tube([[w.x, w.y + 0.82, w.z, 0.36], [w.x, w.y + 0.88, w.z, 0.36]], 6, GOLD, { flat: true });
  }
  return s.v;
}

// The turning crystal above a waystone, modelled around the origin
function crystal() {
  const s = new Shape();
  s.tube([[0, -0.42, 0, 0.001], [0, 0.05, 0, 0.2], [0, 0.5, 0, 0.001]], 6, [1, 1, 1], { kind: 2, flat: true });
  for (let i = 0; i < 24; i++) { // thin halo
    const a = i / 24 * PI * 2, b = (i + 1) / 24 * PI * 2, p = (t, r, y) => [sin(t) * r, y + sin(t) * 0.08, cos(t) * r];
    s.quad(p(a, 0.36, -0.015), p(b, 0.36, -0.015), p(b, 0.36, 0.015), p(a, 0.36, 0.015), [1, 1, 1], 2); s.quad(p(b, 0.36, -0.015), p(a, 0.36, -0.015), p(a, 0.36, 0.015), p(b, 0.36, 0.015), [1, 1, 1], 2);
  }
  return s.v;
}

export function wingMesh() {
  const v = [], out = [];
  // [length, width, angle up, sweep]: a tall upper wing and a lower one, on both sides
  for (const s of [1, -1]) for (const [L, w, up, sweep] of [[1.5, 0.36, 0.42, 0.25], [1.05, 0.28, -0.42, 0.18]]) {
    const at = (x, y) => { const l = y * L, wide = w * Math.sin(PI * Math.min(1, y ** 0.7 * 0.97 + 0.01)) ** 0.75, a = up + 0.28 * y * (up > 0 ? 1 : -0.5), q = (x * 2 - 1) * wide; return [s * (0.04 + l * cos(a) - q * sin(a)), l * sin(a) + q * cos(a), -0.02 - sweep * l * l * 0.35 - Math.abs(q) * 0.12]; };
    for (let j = 0; j < 16; j++) for (let i = 0; i < 8; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const x = (i + a) / 8, y = (j + b) / 16; out.push(...at(x, y), 0, 1, 0, x, y); }
  }
  return v.concat(out);
}

// ---------- Everything together ----------

export const CHUNK = 48;
// `kin` is a finished scene of another land: what does not depend on the place is taken from there
export function buildScenery(r, world, tufts, kin = null) {
  const m = {}, isle = world.id === 'isle', pos = new Float32Array(N * N * 6), index = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const h = (a, b) => world.h[clamp(b, 0, N - 1) * N + clamp(a, 0, N - 1)], n = norm([h(i - 1, j) - h(i + 1, j), 2, h(i, j - 1) - h(i, j + 1)]);
    pos.set([i - HALF, h(i, j), j - HALF, ...n], (j * N + i) * 6);
  }
  m.chunks = [];
  for (let cj = 0; cj < SIZE; cj += CHUNK) for (let ci = 0; ci < SIZE; ci += CHUNK) {
    const first = index.length;
    for (let j = cj; j < cj + CHUNK; j++) for (let i = ci; i < ci + CHUNK; i++) { const o = j * N + i; index.push(o, o + N, o + 1, o + 1, o + N, o + N + 1); }
    m.chunks.push({ x: ci + CHUNK / 2 - HALF, z: cj + CHUNK / 2 - HALF, first, count: index.length - first });
  }
  m.terrain = r.mesh({ data: pos, layout: [3, 3], index });

  const tints = world.tints || { oak: [[0.43, 0.63, 0.32], [0.6, 0.7, 0.35]], pine: [[0.22, 0.5, 0.36], [0.3, 0.57, 0.36]], blossom: [[1.0, 0.68, 0.76], [1.0, 0.8, 0.84]] };
  m.trees = Object.keys(tints).map(kind => r.mesh({ data: tree(kind === 'frost' ? 'pine' : kind), layout: PROP, instances: world.trees.filter(t => t.kind === kind).flatMap(t => [t.x, t.y, t.z, t.scale, t.turn, ...tints[kind][0].map((c, k) => lerp(c, tints[kind][1][k], t.tint))]) }));
  m.rocks = [0, 1, 2].map(k => r.mesh({ data: rock(k * 7 + 2), layout: PROP, instances: world.rocks.filter(o => o.kind === k).flatMap(o => [o.x, o.y, o.z, o.scale, o.turn, 1, 1, 1]) }));
  m.flowers = [0, 1, 2, 3].map(k => r.mesh({ data: flower(k), layout: PROP, instances: world.flowers.filter(o => o.kind === k).flatMap(o => [o.x, o.y, o.z, o.scale, o.turn, 1, 1, 1]) }));
  m.ruins = r.mesh({ data: ruins(world), layout: PROP, instances: [0, 0, 0, 1, 0, 1, 1, 1] });
  m.crystals = kin?.crystals || r.mesh({ data: crystal(), layout: PROP, instances: [0, 0, 0, 1, 0, 1, 1, 1] });
  m.town = r.mesh({ data: isle ? townMesh(world) : coastMesh(world), layout: PROP, instances: [0, 0, 0, 1, 0, 1, 1, 1] });
  if (kin) { for (const k of ['pieces', 'wings', 'water', 'arcs', 'sprites', 'grass', 'noise', 'leaf']) m[k] = kin[k]; return m; }
  m.sails = r.mesh({ data: sailMesh(), layout: PROP, instances: [MILL.x + sin(MILL.turn) * 3.5, world.height(MILL.x, MILL.z) + MILL.h + 0.95, MILL.z + cos(MILL.turn) * 3.5, 1, MILL.turn, 1, 1, 1] });
  m.pieces = Object.fromEntries(Object.entries(pieces()).map(([k, data]) => [k, r.mesh({ data, layout: PROP, instances: [0, 0, 0, 1, 0, 1, 1, 1] })]));
  m.wings = r.mesh({ data: wingMesh(), layout: [3, 3, 2] });
  m.water = r.mesh({ data: [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1].flatMap((v, i, a) => (i % 2 ? [] : [v * 900, 0, -a[i + 1] * 900])), layout: [3] });
  const strip = [], NU = 56, NV = 5;
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) strip.push((i + a) / NU, (j + b) / NV);
  m.arcs = r.mesh({ data: strip, layout: [2], instances: new Array(12).fill(0), each: [4, 4, 4] });
  m.sprites = r.mesh({ data: [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], layout: [2], instances: [0, 0, 0, 0, 0, 0, 0, 0] });

  // One tuft: five bent blades
  const blades = [], R = rng(3);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.2566 + R(), d = 0.03 + R() * 0.12, x = sin(a) * d, z = cos(a) * d, t = R() * 3.14, w = 0.016 + R() * 0.008, h = 0.7 + R() * 0.45, p = (o, y) => [x + cos(t) * o + sin(a) * y * y * 0.13, y * h, z + sin(t) * o + cos(a) * y * y * 0.13];
    blades.push(p(-w, 0), p(w, 0), p(w * 0.75, 0.55), p(-w, 0), p(w * 0.75, 0.55), p(-w * 0.75, 0.55), p(-w * 0.75, 0.55), p(w * 0.75, 0.55), p(0, 1));
  }
  const G = rng(99), inst = new Float32Array(tufts * 4).map(() => G());
  m.grass = r.mesh({ data: blades.flat(), layout: [3], instances: inst, each: [4] });
  return m;
}

// Shaded relief for the maps
export function drawMap(world) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = N;
  const c = canvas.getContext('2d'), img = c.createImageData(N, N), { h, ground: g } = world;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const o = j * N + i, y = h[o], dx = h[o + (i < N - 1 ? 1 : 0)] - h[o - (i ? 1 : 0)], dz = h[Math.min(N * N - 1, o + N)] - h[Math.max(0, o - N)], cliff = smooth(1.6, 3.4, Math.hypot(dx, dz));
    let l = clamp(0.94 - dx * 0.09 - dz * 0.09, 0.55, 1.25), col = [0, 1, 2].map(k => lerp(g[o * 4 + k], [150, 138, 124][k], cliff));
    if (y > 0) { l *= 1 - 0.07 * (Math.floor(y / 5) % 2); col = col.map((v, k) => lerp(v, [226, 214, 178][k], 0.3) * l); } else { const d = smooth(0, -7, y), wave = noise(i * 0.08, j * 0.3) * 6; col = [lerp(142, 58, d), lerp(205, 122, d), lerp(196, 142, d)].map(v => v + wave); }
    img.data.set([...col.map(v => clamp(v, 0, 255)), 255], o * 4);
  }
  c.putImageData(img, 0, 0);
  // Trees and paths as small marks
  c.lineWidth = 1;
  for (const t of world.trees) { c.fillStyle = t.kind === 'blossom' ? '#e79bb0' : t.kind === 'pine' ? '#3f7a58' : t.kind === 'frost' ? '#8fb3bd' : world.white ? '#c98436' : '#5f9444'; c.beginPath(); c.arc(t.x + HALF, t.z + HALF, 1.5 * t.scale, 0, 7); c.fill(); }
  if (world.id === 'isle') drawTown(c, HALF); else drawTown(c, HALF, COAST_HOUSES);
  return canvas;
}
