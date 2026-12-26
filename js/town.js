// Meshes for Weathervale and for the small things one finds: houses, the mill, stalls, lamps, chests, plants and hens.
// Kinds of the prop shader: 0 stone with moss, 2 glowing, 3 stem or petal, 4 window lit at night, 5 painted or wooden.
import { add, cross, lerp, norm, rng, scale, sub } from './math.js';
import { Shape } from './scenery.js';
import { BENCHES, BOARD, CLUTTER, COOP, FENCES, FORGE, FOUNTAIN, HOUSES, LAMPS, MILL, POT, SEALS, STONES, TOWN, TOWN_LAMPS } from './places.js';
import { JETTY } from './coast.js';

const { sin, cos, PI } = Math, UP = [0, 1, 0];
export const PLASTER = [0.8, 0.735, 0.62], TIMBER = [0.4, 0.28, 0.2], DARK = [0.27, 0.19, 0.15], STONE = [0.72, 0.69, 0.63], PALE = [0.85, 0.81, 0.73], WOOD = [0.58, 0.42, 0.28], IRON = [0.24, 0.25, 0.28], BRASS = [0.86, 0.66, 0.3], GLASS = [1, 0.78, 0.42], GREEN = [0.36, 0.56, 0.28], CREAM = [0.95, 0.9, 0.78];
const ROOFS = { teal: [0.25, 0.5, 0.5], red: [0.76, 0.38, 0.27], slate: [0.4, 0.43, 0.54], plum: [0.5, 0.3, 0.4], ochre: [0.76, 0.55, 0.27] };
const COLORS = [[0.85, 0.36, 0.3], [0.95, 0.75, 0.32], [0.3, 0.62, 0.6], [0.94, 0.9, 0.8], [0.52, 0.45, 0.7]];

// Everything below is built in the frame of one object: x along its front, y up, z out of its front
export class Site {
  constructor(s, x, y, z, turn, seed = 1) { Object.assign(this, { s, o: [x, y, z], ax: [cos(turn), 0, -sin(turn)], az: [sin(turn), 0, cos(turn)], turn, R: rng(seed) }); }
  p(x, y, z) { return add(add(add(this.o, this.ax, x), UP, y), this.az, z); }
  quad(a, b, c, d, col, kind = 5) { this.s.quad(this.p(...a), this.p(...b), this.p(...c), this.p(...d), col, kind); }
  tri(a, b, c, col, kind = 5) { this.s.tri(this.p(...a), this.p(...b), this.p(...c), col, kind); }
  box(x, y, z, hx, hy, hz, col, turn = 0, kind = 5) { const n = this.s.v.length; this.s.box(this.p(x, y, z), [hx, hy, hz], this.turn + turn, col); for (let i = n + 11; i < this.s.v.length; i += 12) this.s.v[i] = kind; }
  tube(rings, sides, col, o = {}) { this.s.tube(rings.map(([x, y, z, r]) => [...this.p(x, y, z), r]), sides, col, { kind: 5, ...o }); }
  // A beam between two points
  beam(a, b, w, col, kind = 5) {
    const A = this.p(...a), D = this.p(...b), d = norm(sub(D, A)), u = scale(norm(cross(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : UP, d)), w), v = scale(norm(cross(d, u)), w), at = (p, i, j) => add(add(p, u, i), v, j);
    for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) this.s.quad(at(A, i, j), at(D, i, j), at(D, k, l), at(A, k, l), col, kind, norm(add(scale(u, i + k), scale(v, j + l))));
    for (const [p, e] of [[A, -1], [D, 1]]) this.s.quad(at(p, -1, -1), at(p, 1, -1), at(p, 1, 1), at(p, -1, 1), col, kind, scale(d, e));
  }
  window(x, y, z, w, h, side = 0, box = true) { // side: 0 front, 1 back, 2 and 3 gable ends
    const f = [0, PI, PI / 2, -PI / 2][side], P = this.p(x, y, z), q = new Site(this.s, ...P, this.turn + f);
    q.quad([-w, -h, 0.03], [w, -h, 0.03], [w, h, 0.03], [-w, h, 0.03], GLASS, 4);
    for (const [cx, cy, hx, hy] of [[0, h + 0.05, w + 0.1, 0.06], [0, -h - 0.05, w + 0.14, 0.06], [-w - 0.04, 0, 0.06, h + 0.04], [w + 0.04, 0, 0.06, h + 0.04], [0, 0, 0.025, h], [0, h * 0.2, w, 0.025]]) q.box(cx, cy, 0.05, hx, hy, 0.05, TIMBER);
    for (const s of [-1, 1]) { q.box(s * (w + 0.28), 0, 0.05, 0.17, h + 0.02, 0.025, this.trim, 0); for (const k of [-0.5, 0, 0.5]) q.box(s * (w + 0.28), h * k * 1.3, 0.08, 0.13, 0.02, 0.012, this.trim.map(v => v * 0.75)); }
    if (box) { q.box(0, -h - 0.24, 0.17, w + 0.06, 0.1, 0.12, WOOD); q.bloom(-w, w, -h - 0.13, 0.17, 0.1, 9); }
  }
  bloom(x0, x1, y, z, deep, n) { // flowers spilling over an edge
    for (let k = 0; k < n; k++) {
      const x = lerp(x0, x1, (k + this.R() * 0.8) / n), c = COLORS[Math.floor(this.R() * 5)], dz = (this.R() - 0.5) * deep * 2, h = 0.08 + this.R() * 0.1, r = 0.045 + this.R() * 0.02, t = this.R() * 3;
      for (const a of [t, t + 2.1, t + 4.2]) this.tri([x, y - 0.03, z + dz], [x + cos(a) * 0.1, y + h * 0.5, z + dz + sin(a) * 0.1], [x + cos(a + 0.6) * 0.07, y + h * 0.9, z + dz + sin(a + 0.6) * 0.07], GREEN);
      for (let i = 0; i < 5; i++) { const a = i * 1.2566 + t, b = a + 1.1; this.s.tri(this.p(x, y + h, z + dz), this.p(x + cos(a) * r, y + h + 0.03, z + dz + sin(a) * r), this.p(x + cos(b) * r, y + h + 0.03, z + dz + sin(b) * r), c, 5, UP); }
    }
  }
  // Rows of overlapping tiles on a gabled roof whose ridge runs along x
  roof(hx, hz, y, rise, col, { over = 0.45, end = 0.4, x = 0, z = 0 } = {}) {
    const k = rise / hz, X = hx + end, Z = hz + over, rows = Math.round(Math.hypot(Z, Z * k) / 0.36), cols = Math.round(X * 2 / 0.42), L = Math.hypot(1, k), up = 0.1;
    for (const s of [1, -1]) for (let j = 0; j < rows; j++) {
      const at = (u, lift) => [Math.abs(u) * Z, y + rise - u * Z * k + up + lift], [z0, y0] = at(j / rows, 0.005), [z1, y1] = at((j + 1.12) / rows, 0.055);
      for (let i = 0; i < cols; i++) {
        const shift = j % 2 ? 0.5 : 0, a = Math.max(-X, -X + (i - shift) / cols * 2 * X), b = Math.min(X, -X + (i + 1 - shift) / cols * 2 * X + (j % 2 && i === cols - 1 ? X : 0)), c = col.map(v => v * (0.84 + this.R() * 0.26)), n = add(scale(UP, 1 / L), this.az, s * k / L);
        const A = this.p(x + a, y0, z + s * z0), B = this.p(x + b, y0, z + s * z0), C = this.p(x + b - 0.012, y1, z + s * z1), D = this.p(x + a + 0.012, y1, z + s * z1), lip = 0.045;
        this.s.quad(A, B, C, D, c, 5, n); this.s.quad(D, C, add(C, UP, -lip), add(D, UP, -lip), c.map(v => v * 0.7), 5, scale(this.az, s));
      }
    }
    this.box(x, y + rise + up + 0.03, z, X + 0.03, 0.07, 0.11, col.map(v => v * 0.72));
    for (const e of [1, -1]) for (const s of [1, -1]) { this.beam([x + e * X, y + rise + up - 0.03, z], [x + e * X, y - over * k + up - 0.03, z + s * Z], 0.075, TIMBER); this.beam([x + e * (X - 0.2), y + rise - 0.05, z], [x + e * (X - 0.2), y - over * k, z + s * Z], 0.05, TIMBER); }
    for (const s of [1, -1]) this.quad([x - s * X, y - over * k + 0.06, z + s * Z], [x + s * X, y - over * k + 0.06, z + s * Z], [x + s * X, y + rise * 0.98, z], [x - s * X, y + rise * 0.98, z], WOOD.map(v => v * 0.7)); // boards seen from below
  }
  door(x, z, w, h, col, side = 1) {
    this.box(x, h / 2 + 0.12, z + 0.03 * side, w, h / 2, 0.05, col); for (const k of [-0.5, 0, 0.5]) this.box(x + w * k * 1.3, h / 2 + 0.12, z + 0.085 * side, 0.012, h / 2 - 0.04, 0.006, col.map(v => v * 0.6));
    for (const s of [-1, 1]) this.box(x + s * (w + 0.07), h / 2 + 0.12, z + 0.05 * side, 0.08, h / 2 + 0.08, 0.09, TIMBER); this.box(x, h + 0.2, z + 0.05 * side, w + 0.15, 0.09, 0.1, TIMBER);
    this.box(x, 0.06, z + 0.42 * side, w + 0.3, 0.09, 0.42, PALE, 0, 0); this.tube([[x + w * 0.7, h * 0.48, z + 0.13 * side, 0.035], [x + w * 0.7, h * 0.48 + 0.05, z + 0.13 * side, 0.035]], 8, BRASS);
  }
  chimney(x, y0, z, top) { this.box(x, (y0 + top) / 2, z, 0.38, (top - y0) / 2, 0.38, STONE, 0, 0); this.box(x, top + 0.06, z, 0.47, 0.1, 0.47, PALE, 0, 0); this.tube([[x, top + 0.1, z, 0.17], [x, top + 0.5, z, 0.14]], 10, [0.7, 0.4, 0.3]); }
  sign(x, y, z, paint) { this.beam([x, y, z], [x, y, z + 1.15], 0.045, IRON); this.beam([x, y - 0.35, z], [x, y, z + 0.5], 0.03, IRON); const q = new Site(this.s, ...this.p(x, y - 0.42, z + 0.72), this.turn + PI / 2); q.box(0, 0, 0, 0.36, 0.28, 0.035, WOOD); q.box(0, 0, 0, 0.31, 0.23, 0.045, CREAM); for (const s of [1, -1]) paint(new Site(this.s, ...this.p(x + s * 0.05, y - 0.42, z + 0.72), this.turn + s * PI / 2)); q.box(-0.25, 0.35, 0, 0.012, 0.08, 0.012, IRON); q.box(0.25, 0.35, 0, 0.012, 0.08, 0.012, IRON); }
  vane(x, y, z, k = 1) { // an arrow with a cockerel's tail
    this.tube([[x, y, z, 0.045 * k], [x, y + 1.5 * k, z, 0.03 * k]], 6, IRON); this.tube([[x, y + 0.5 * k, z, 0.02], [x, y + 0.6 * k, z, 0.1 * k], [x, y + 0.7 * k, z, 0.02]], 8, BRASS);
    for (const [dx, dz] of [[1, 0], [0, 1]]) this.beam([x - dx * 0.45 * k, y + 0.85 * k, z - dz * 0.45 * k], [x + dx * 0.45 * k, y + 0.85 * k, z + dz * 0.45 * k], 0.018 * k, BRASS);
    this.beam([x - 0.75 * k, y + 1.35 * k, z - 0.2 * k], [x + 0.75 * k, y + 1.35 * k, z + 0.2 * k], 0.022 * k, BRASS);
    for (const s of [1, -1]) { const n = scale(this.az, s); this.s.tri(this.p(x + 0.7 * k, y + 1.22 * k, z + 0.19 * k), this.p(x + 1.05 * k, y + 1.35 * k, z + 0.28 * k), this.p(x + 0.7 * k, y + 1.48 * k, z + 0.19 * k), BRASS, 5, n); for (const h of [-0.05, 0.14, 0.33]) this.s.tri(this.p(x - 0.35 * k, y + 1.35 * k, z - 0.09 * k), this.p(x - 0.85 * k, y + (1.35 + h) * k, z - 0.23 * k), this.p(x - 0.62 * k, y + (1.52 + h) * k, z - 0.16 * k), BRASS, 5, n); }
  }
}

export function house(s, h, y) {
  const q = new Site(s, h.x, y, h.z, h.turn, Math.round(h.x * 7 + h.z * 3) + 900), { hx, hz, h: H, rise } = h, col = ROOFS[h.roof], two = H > 4;
  q.trim = { teal: [0.72, 0.4, 0.3], red: [0.32, 0.5, 0.5], slate: [0.36, 0.5, 0.38], plum: [0.3, 0.44, 0.5], ochre: [0.3, 0.36, 0.52] }[h.roof];
  q.box(0, 0.1, 0, hx + 0.09, 0.5, hz + 0.09, STONE, 0, 0); // foundation
  q.box(0, H / 2 + 0.25, 0, hx, H / 2 - 0.25, hz, PLASTER);
  for (const e of [1, -1]) q.tri([e * hx, H, -hz * e], [e * hx, H + rise, 0], [e * hx, H, hz * e], PLASTER);
  // Timber frame
  const sill = 0.62, mid = two ? H * 0.52 : null, F = hz + 0.03;
  for (const f of [1, -1]) {
    for (const yy of [sill, mid, H - 0.09].filter(Boolean)) q.box(0, yy, f * F, hx + 0.06, 0.085, 0.05, TIMBER);
    const n = Math.round(hx / 1.05); for (let i = -n; i <= n; i++) q.box(i / n * (hx - 0.02), H / 2 + 0.3, f * F, 0.085, H / 2 - 0.3, 0.05, TIMBER);
    for (const e of [1, -1]) { q.beam([e * (hx - 0.1), sill, f * F], [e * (hx - hx / n + 0.05), (mid || H) - 0.1, f * F], 0.06, TIMBER); if (mid) q.beam([e * (hx - 0.1), H - 0.1, f * F], [e * (hx - hx / n + 0.05), mid, f * F], 0.06, TIMBER); }
  }
  for (const e of [1, -1]) {
    const X = e * (hx + 0.03);
    for (const yy of [sill, mid, H - 0.02].filter(Boolean)) q.box(X, yy, 0, 0.05, 0.085, hz + 0.05, TIMBER);
    for (const z of [-1, -0.34, 0.34, 1]) q.box(X, H / 2 + 0.3, z * (hz - 0.03), 0.05, H / 2 - 0.3, 0.085, TIMBER);
    q.box(X, H + rise * 0.42, 0, 0.05, rise * 0.42, 0.08, TIMBER); q.beam([X, H, hz * 0.6], [X, H + rise * 0.55, 0], 0.06, TIMBER); q.beam([X, H, -hz * 0.6], [X, H + rise * 0.55, 0], 0.06, TIMBER);
    if (rise > 2.4) q.window(X, H + rise * 0.36, 0, 0.3, 0.36, e > 0 ? 2 : 3, false);
  }
  q.roof(hx, hz, H, rise, col);
  const wy = 1.62;
  if (h.kind === 'cottage') {
    q.door(-hx * 0.28, hz, 0.46, 1.9, q.trim); q.window(hx * 0.48, wy, hz, 0.42, 0.42); for (const e of [2, 3]) q.window((e === 2 ? 1 : -1) * hx, wy, 0, 0.36, 0.42, e); q.window(0, wy, -hz, 0.42, 0.42, 1);
    q.chimney(hx * 0.45, H + 0.4, -hz * 0.35, H + rise + 0.75);
  } else if (h.kind === 'inn') {
    q.door(0, hz, 0.72, 2.15, [0.5, 0.26, 0.2]); for (const x of [-4.4, -2.4, 2.4, 4.4]) q.window(x, 1.68, hz, 0.5, 0.46); for (const x of [-4.4, -2.2, 0, 2.2, 4.4]) q.window(x, 4.05, hz, 0.42, 0.5); for (const x of [-4, -1.4, 1.4, 4]) { q.window(x, 1.68, -hz, 0.45, 0.45, 1); q.window(x, 4.05, -hz, 0.42, 0.48, 1); }
    for (const e of [2, 3]) for (const yy of [1.68, 4.05]) q.window((e === 2 ? 1 : -1) * hx, yy, 0.0, 0.42, 0.46, e);
    // Porch with a kettle above the door
    for (const x of [-1.5, 1.5]) { q.box(x, 1.4, hz + 1.5, 0.09, 1.4, 0.09, TIMBER); q.box(x, 0.12, hz + 1.5, 0.16, 0.14, 0.16, STONE, 0, 0); }
    q.quad([-1.85, 2.72, hz + 1.8], [1.85, 2.72, hz + 1.8], [1.85, 3.25, hz], [-1.85, 3.25, hz], col); q.quad([1.85, 2.66, hz + 1.8], [-1.85, 2.66, hz + 1.8], [-1.85, 3.19, hz], [1.85, 3.19, hz], WOOD); q.box(0, 2.69, hz + 1.8, 1.88, 0.07, 0.05, TIMBER);
    q.sign(3.35, 3.2, hz, p => { p.box(0, -0.03, 0, 0.11, 0.085, 0.012, IRON); p.box(0.14, 0.02, 0, 0.05, 0.025, 0.012, IRON); p.box(0, 0.09, 0, 0.07, 0.02, 0.012, IRON); p.box(-0.13, 0.02, 0, 0.03, 0.05, 0.012, IRON); });
    q.chimney(-3.9, H + 0.6, -hz * 0.4, H + rise + 0.9); q.chimney(3.9, H + 0.6, -hz * 0.4, H + rise + 0.7);
    for (const x of [-0.95, 0.95]) q.lantern(x, 2.25, hz + 1.5);
  } else if (h.kind === 'shop') {
    q.door(-2.3, hz, 0.48, 1.95, [0.3, 0.45, 0.5]); q.window(0.9, 1.7, hz, 1.05, 0.55); for (const e of [2, 3]) q.window((e === 2 ? 1 : -1) * hx, wy, 0, 0.4, 0.42, e);
    // Counter under a striped awning
    q.box(0.9, 0.5, hz + 1.25, 1.9, 0.5, 0.35, WOOD); q.box(0.9, 1.03, hz + 1.25, 2.0, 0.05, 0.45, TIMBER);
    for (let i = 0; i < 9; i++) { const a = -1.35 + i * 0.5, b = a + 0.5, c = i % 2 ? CREAM : [0.8, 0.36, 0.28]; q.quad([a, 2.28, hz + 2.0], [b, 2.28, hz + 2.0], [b, 2.95, hz + 0.05], [a, 2.95, hz + 0.05], c); q.quad([b, 2.26, hz + 2.0], [a, 2.26, hz + 2.0], [a, 2.93, hz + 0.05], [b, 2.93, hz + 0.05], c.map(v => v * 0.8)); q.tri([a, 2.28, hz + 2.0], [(a + b) / 2, 2.05, hz + 2.02], [b, 2.28, hz + 2.0], c); q.tri([b, 2.28, hz + 2.0], [(a + b) / 2, 2.05, hz + 2.0], [a, 2.28, hz + 2.0], c); }
    for (const x of [-1.3, 3.1]) q.box(x, 1.14, hz + 1.95, 0.05, 1.14, 0.05, TIMBER);
    for (let k = 0; k < 5; k++) { const x = -0.65 + k * 0.78, c = [[0.95, 0.62, 0.25], [0.76, 0.28, 0.25], [0.55, 0.7, 0.35], [0.92, 0.82, 0.5], [0.6, 0.45, 0.7]][k]; q.box(x, 1.13, hz + 1.25, 0.32, 0.07, 0.27, WOOD.map(v => v * 1.2)); for (let i = 0; i < 9; i++) { const u = x - 0.22 + (i % 3) * 0.22, w = hz + 1.07 + Math.floor(i / 3) * 0.18; q.tube([[u, 1.17, w, 0.05], [u, 1.23, w, 0.088], [u, 1.3, w, 0.05]], 7, c.map(v => v * (0.85 + q.R() * 0.25))); } }
    q.sign(-3.35, 2.75, hz, p => { p.box(0, 0, 0, 0.13, 0.09, 0.012, [0.3, 0.45, 0.6]); p.beam([-0.13, 0.09, 0.014], [0, -0.01, 0.014], 0.008, CREAM); p.beam([0.13, 0.09, 0.014], [0, -0.01, 0.014], 0.008, CREAM); });
    q.chimney(hx * 0.5, H + 0.4, -hz * 0.4, H + rise + 0.6);
  } else if (h.kind === 'forge') {
    q.door(-1.9, hz, 0.55, 1.95, DARK); for (const e of [2, 3]) q.window((e === 2 ? 1 : -1) * hx, wy, 0, 0.36, 0.42, e, false);
    // Lean-to over the hearth
    for (const x of [0.1, 3.3]) q.box(x, 1.25, hz + 2.1, 0.09, 1.25, 0.09, TIMBER); q.quad([-0.2, 2.45, hz + 2.4], [3.7, 2.45, hz + 2.4], [3.7, 3.05, hz], [-0.2, 3.05, hz], col); q.quad([3.7, 2.39, hz + 2.4], [-0.2, 2.39, hz + 2.4], [-0.2, 2.99, hz], [3.7, 2.99, hz], WOOD.map(v => v * 0.7));
    q.box(1.7, 1.75, hz + 0.3, 0.75, 1.75, 0.3, STONE, 0, 0); q.chimney(1.7, H + 0.2, hz * 0.35, H + rise + 1.0);
    for (let k = 0; k < 4; k++) q.beam([2.9, 1.0 + k * 0.3, hz + 0.1], [2.9 + (k % 2 ? 0.02 : -0.02), 1.0 + k * 0.3, hz + 0.75], 0.02, IRON);
    q.sign(-3.3, 2.75, hz, p => { p.box(0, 0.05, 0, 0.13, 0.04, 0.012, IRON); p.box(0, -0.03, 0, 0.05, 0.06, 0.012, IRON); p.box(0, -0.1, 0, 0.09, 0.025, 0.012, IRON); });
    // Anvil on a block
    const a = new Site(s, FORGE.x + q.ax[0] * -1.75, y, FORGE.z + q.ax[2] * -1.75, h.turn + 0.5); a.tube([[0, -0.1, 0, 0.3], [0, 0.5, 0, 0.27]], 9, WOOD, { flat: true }); a.box(0, 0.58, 0, 0.16, 0.08, 0.1, IRON); a.box(0, 0.75, 0, 0.27, 0.09, 0.12, IRON); a.box(0.36, 0.78, 0, 0.13, 0.04, 0.06, IRON);
  } else { // the hall of the Weatherwarden, with its tower
    q.door(-1.2, hz, 0.66, 2.25, [0.24, 0.42, 0.46]); for (const x of [-3.4, 1.3, 3.2]) { q.window(x, 1.75, hz, 0.42, 0.62); } for (const x of [-3.2, -1.2, 1.3, 3.2]) q.window(x, 3.55, hz, 0.36, 0.42, 0, false); for (const x of [-2.6, 0, 2.6]) q.window(x, 1.75, -hz, 0.42, 0.55, 1); for (const e of [2, 3]) q.window((e === 2 ? 1 : -1) * hx, 1.75, 0, 0.4, 0.55, e);
    const t = new Site(s, ...q.p(2.7, H + rise * 0.25, 0), h.turn), th = rise + 2.3; t.trim = q.trim;
    t.box(0, th / 2, 0, 1.25, th / 2, 1.25, PLASTER); for (const a of [-1, 1]) for (const b of [-1, 1]) t.box(a * 1.22, th / 2, b * 1.22, 0.1, th / 2, 0.1, TIMBER); for (const yy of [th - 1.75, th - 0.08]) t.box(0, yy, 0, 1.34, 0.09, 1.34, TIMBER);
    for (let k = 0; k < 4; k++) { const f = new Site(s, ...t.p(0, th - 0.92, 0), h.turn + k * PI / 2), D = 1.28; f.tube([[0, 0, D - 0.02, 0.01]], 3, BRASS); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI, b = (i + 1) / 24 * 2 * PI; f.tri([0, 0, D + 0.04], [sin(b) * 0.55, cos(b) * 0.55, D + 0.02], [sin(a) * 0.55, cos(a) * 0.55, D + 0.02], CREAM); f.beam([sin(a) * 0.58, cos(a) * 0.58, D + 0.02], [sin(b) * 0.58, cos(b) * 0.58, D + 0.02], 0.045, BRASS); if (i % 2 === 0) f.box(sin(a) * 0.47, cos(a) * 0.47, D + 0.05, 0.02, 0.02, 0.01, DARK); } f.beam([0, 0, D + 0.07], [0.12, 0.38, D + 0.07], 0.016, DARK); f.beam([0, 0, D + 0.07], [-0.26, 0.08, D + 0.07], 0.022, DARK); }
    for (let k = 0; k < 4; k++) { const f = new Site(s, ...t.p(0, th, 0), h.turn + k * PI / 2, k + 5); for (let j = 0; j < 6; j++) { const a = 1 - j / 6, b = 1 - (j + 1.08) / 6, W = 1.62; f.quad([-W * a, 0.05 + (1 - a) * 2.1 + 0.05, W * a], [W * a, 0.05 + (1 - a) * 2.1 + 0.05, W * a], [Math.max(0, W * b), 0.05 + (1 - b) * 2.1, Math.max(0, W * b)], [-Math.max(0, W * b), 0.05 + (1 - b) * 2.1, Math.max(0, W * b)], col.map(v => v * (0.88 + f.R() * 0.2))); } f.box(0, 0.02, 1.58, 1.62, 0.06, 0.05, TIMBER); }
    t.vane(0, th + 2.0, 0, 1.15);
  }
}

Site.prototype.lantern = function (x, y, z, k = 1, glass = GLASS, kind = 4) { // hangs or stands; the glass lights up at night
  this.box(x, y + 0.2 * k, z, 0.13 * k, 0.025 * k, 0.13 * k, IRON); this.box(x, y - 0.2 * k, z, 0.12 * k, 0.025 * k, 0.12 * k, IRON); this.box(x, y, z, 0.085 * k, 0.17 * k, 0.085 * k, glass, 0, kind);
  for (const a of [-1, 1]) for (const b of [-1, 1]) this.box(x + a * 0.095 * k, y, z + b * 0.095 * k, 0.014 * k, 0.19 * k, 0.014 * k, IRON); this.tube([[x, y + 0.22 * k, z, 0.12 * k], [x, y + 0.36 * k, z, 0.02 * k]], 8, IRON);
};
function lamp(s, l, y, turn, road) {
  const q = new Site(s, l.x, y, l.z, turn); q.tube([[0, -0.2, 0, 0.2], [0, 0.18, 0, 0.17], [0, 0.26, 0, 0.09]], 8, STONE, { kind: 0 }); q.tube([[0, 0.2, 0, 0.065], [0, 2.62, 0, 0.05]], 8, IRON); q.tube([[0, 1.1, 0, 0.075], [0, 1.16, 0, 0.075]], 8, BRASS); q.lantern(0, 2.85, 0, 1.25, road ? [0.5, 0.52, 0.5] : GLASS, road ? 5 : 4);
}

// What stands in the streets of any town
export function furnish(s, Y, { board, benches, pot, lamps, clutter, stones }) {
  { // Notice board
    const q = new Site(s, board.x, Y(board.x, board.z), board.z, board.turn, 12); for (const e of [-1, 1]) q.box(e * 0.95, 1.05, 0, 0.07, 1.15, 0.07, TIMBER);
    q.box(0, 1.3, 0, 0.9, 0.6, 0.04, WOOD); q.roof(1.05, 0.28, 2.02, 0.26, ROOFS.red, { over: 0.1, end: 0.08 });
    for (const [x, y, w, h, t, c] of [[-0.55, 1.45, 0.2, 0.26, 0.04, CREAM], [-0.08, 1.5, 0.18, 0.22, -0.05, [0.95, 0.85, 0.6]], [0.46, 1.38, 0.26, 0.32, 0.03, CREAM], [-0.3, 0.98, 0.17, 0.17, 0.06, [0.88, 0.9, 0.84]]]) { const u = (a, b) => [x + a * w * cos(t) - b * h * sin(t), y + a * w * sin(t) + b * h * cos(t), 0.055]; q.quad(u(-1, -1), u(1, -1), u(1, 1), u(-1, 1), c); for (let k = 0; k < 4; k++) { const a = u(-0.7, 0.55 - k * 0.32), b = u(k === 3 ? 0.1 : 0.7, 0.55 - k * 0.32); q.beam([a[0], a[1], 0.057], [b[0], b[1], 0.057], 0.007, DARK); } q.box(...u(0, 0.85), 0.018, 0.018, 0.012, [0.8, 0.3, 0.25]); }
  }
  for (const b of benches) { const q = new Site(s, b.x, Y(b.x, b.z), b.z, b.turn); for (const z of [-0.13, 0, 0.13]) q.box(0, 0.45, z, 0.85, 0.03, 0.055, WOOD); for (const x of [-0.62, 0.62]) { q.box(x, 0.2, 0, 0.05, 0.24, 0.2, IRON); q.box(x, 0.72, -0.21, 0.035, 0.28, 0.03, IRON); } for (const y of [0.72, 0.9]) q.box(0, y, -0.2, 0.85, 0.065, 0.025, WOOD); }
  { // Cooking pot over a ring of stones
    const q = new Site(s, pot.x, Y(pot.x, pot.z), pot.z, 0.7, 4); for (let k = 0; k < 9; k++) { const a = k / 9 * 2 * PI; q.box(sin(a) * 0.58, 0.06, cos(a) * 0.58, 0.14, 0.12, 0.1, STONE.map(v => v * (0.85 + q.R() * 0.2)), a, 0); }
    for (let k = 0; k < 4; k++) q.beam([sin(k * 1.6) * 0.4, 0.08, cos(k * 1.6) * 0.4], [-sin(k * 1.6) * 0.1, 0.2, -cos(k * 1.6) * 0.1], 0.05, DARK);
    for (let k = 0; k < 3; k++) q.beam([sin(k * 2.09) * 0.85, 0, cos(k * 2.09) * 0.85], [0, 1.75, 0], 0.03, IRON); q.beam([0, 1.7, 0], [0, 1.0, 0], 0.012, IRON);
    q.tube([[0, 0.42, 0, 0.2], [0, 0.5, 0, 0.36], [0, 0.72, 0, 0.42], [0, 0.88, 0, 0.36], [0, 0.93, 0, 0.4]], 16, IRON, { cap: false }); q.tube([[0, 0.8, 0, 0.36], [0, 0.85, 0, 0.36]], 16, [0.78, 0.5, 0.25]);
  }
  for (const l of lamps) lamp(s, l, Y(l.x, l.z), l.id * 0.7);
  // Bunting from lamp to lamp across the square
  lamps.forEach((l, i) => {
    const n = lamps[(i + 1) % lamps.length], q = new Site(s, 0, 0, 0, 0), A = [l.x, Y(l.x, l.z) + 2.55, l.z], D = [n.x, Y(n.x, n.z) + 2.55, n.z], N = 14, at = t => { const p = [0, 1, 2].map(k => lerp(A[k], D[k], t)); p[1] += 0.55 * (1 - 4 * t * (1 - t)) - 0.0; p[1] += 0.5 * 4 * t * (1 - t) * 0.4; return p; };
    if (Math.hypot(D[0] - A[0], D[2] - A[2]) > 13) return;
    for (let k = 0; k < N; k++) { const a = at(k / N), b = at((k + 1) / N); q.beam(a, b, 0.008, DARK); const c = COLORS[k % 5], u = [0, 1, 2].map(j => lerp(a[j], b[j], 0.12)), v = [0, 1, 2].map(j => lerp(a[j], b[j], 0.88)), w = [0, 1, 2].map(j => lerp(a[j], b[j], 0.5) - (j === 1 ? 0.3 : 0)); s.tri(u, w, v, c, 5); s.tri(v, w, u, c, 5); }
  });
  for (const c of clutter) {
    const q = new Site(s, c.x, Y(c.x, c.z), c.z, c.turn, Math.round(c.x * 31 + c.z * 17) + 500);
    if (c.kind === 'barrel') { q.tube([[0, -0.05, 0, 0.32], [0, 0.42, 0, 0.41], [0, 0.88, 0, 0.32]], 12, WOOD, { flat: true }); for (const [y, r] of [[0.16, 0.368], [0.7, 0.372]]) q.tube([[0, y, 0, r + 0.01], [0, y + 0.06, 0, r + 0.012]], 12, IRON, { cap: false }); }
    if (c.kind === 'crate') { q.box(0, 0.34, 0, 0.36, 0.36, 0.36, WOOD.map(v => v * 1.15)); for (const y of [0.05, 0.64]) q.box(0, y, 0, 0.385, 0.05, 0.385, TIMBER); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) q.box(a * 0.345, 0.34, b * 0.345, 0.045, 0.36, 0.045, TIMBER); }
    if (c.kind === 'sacks') for (const [x, z, h, t] of [[0, 0.12, 0.55, 0], [0.32, -0.2, 0.5, 1], [-0.3, -0.18, 0.46, 2]]) q.tube([[x, -0.05, z, 0.24], [x, h * 0.4, z, 0.28], [x, h * 0.85, z, 0.17], [x + 0.02, h * 0.95, z, 0.06], [x + 0.03, h * 1.12, z + 0.02 * t, 0.12]], 9, [0.83, 0.74, 0.56].map(v => v * (0.92 + q.R() * 0.12)));
    if (c.kind === 'planter') { q.box(0, 0.22, 0, 0.75, 0.24, 0.24, WOOD); q.box(0, 0.44, 0, 0.79, 0.03, 0.28, TIMBER); q.box(0, 0.45, 0, 0.68, 0.03, 0.18, [0.3, 0.22, 0.16]); q.bloom(-0.65, 0.65, 0.5, 0, 0.15, 22); }
    if (c.kind === 'cart') {
      q.box(0, 0.72, 0, 1.0, 0.04, 0.55, WOOD); for (const z of [-0.56, 0.56]) { q.box(0, 0.9, z, 1.0, 0.16, 0.03, TIMBER); const w = new Site(s, ...q.p(-0.1, 0.5, z * 1.2), c.turn); for (let k = 0; k < 14; k++) { const a = k / 14 * 2 * PI, b = (k + 1) / 14 * 2 * PI; w.beam([sin(a) * 0.47, cos(a) * 0.47, 0], [sin(b) * 0.47, cos(b) * 0.47, 0], 0.045, DARK); if (k % 2 === 0) w.beam([0, 0, 0], [sin(a) * 0.45, cos(a) * 0.45, 0], 0.025, WOOD); } w.box(0, 0, 0, 0.07, 0.07, 0.07, IRON); q.beam([0.9, 0.72, z * 0.8], [2.1, 0.42, z * 0.8], 0.035, TIMBER); }
      for (let k = 0; k < 7; k++) q.tube([[-0.7 + (k % 4) * 0.42, 0.74, k > 3 ? 0.2 : -0.2, 0.2], [-0.7 + (k % 4) * 0.42, 1.0 + q.R() * 0.12, k > 3 ? 0.2 : -0.2, 0.16]], 8, [0.86, 0.74, 0.4]);
    }
  }
  for (const o of stones) { const q = new Site(s, o.x, Y(o.x, o.z), o.z, o.id * 1.3 + 0.4); q.tube([[0, -0.4, 0, 0.62], [0, 0.12, 0, 0.56]], 7, STONE, { kind: 0, flat: true }); q.box(0, 0.85, 0, 0.42, 0.8, 0.17, STONE, 0, 0); q.box(0, 1.68, 0, 0.32, 0.1, 0.15, STONE, 0, 0); for (let k = 0; k < 6; k++) q.box((k % 2 ? 0.05 : -0.04), 1.42 - k * 0.17, 0.175, 0.26 - (k % 3) * 0.05, 0.022, 0.008, [0.35, 0.95, 0.78], 0, 2); q.box(0, 1.6, 0.16, 0.06, 0.05, 0.012, [0.35, 0.95, 0.78], PI / 4, 2); }
}
// A landing stage with a small sailing boat
export function pier(s, { x, z0, z1, side }) {
  const q = new Site(s, x, 0.95, z0, 0, 31), n = Math.round((z1 - z0) / 0.34), W = [0.55, 0.45, 0.34];
  for (let k = 0; k < n; k++) q.box(0, -0.04, (k + 0.5) * (z1 - z0) / n, 1.25 + (q.R() - 0.5) * 0.09, 0.04, 0.15, W.map(v => v * (0.8 + q.R() * 0.35)));
  for (const e of [-1, 1]) q.box(e * 1.05, -0.16, (z1 - z0) / 2, 0.09, 0.09, (z1 - z0) / 2, TIMBER);
  for (let z = 1.4; z <= z1 - z0; z += 3) for (const e of [-1, 1]) { q.tube([[e * 1.2, -9, z, 0.13], [e * 1.2, 0.55, z, 0.12], [e * 1.2, 0.6, z, 0.06]], 8, TIMBER); if (z > 6) q.tube([[e * 1.2, 0.2, z, 0.15], [e * 1.2, 0.34, z, 0.15]], 8, [0.75, 0.68, 0.52], { cap: false }); }
  q.box(-side * 1.15, 1.3, 1.5, 0.05, 1.4, 0.05, TIMBER); q.lantern(-side * 1.15, 2.9, 1.5, 1.1); q.box(-side * 1.15, 1.9, 1.5, 0.06, 0.2, 0.5, WOOD);
  const b = new Site(s, x + side * 2.7, 0, z1 - 4, 0, 5), HULL = [0.3, 0.4, 0.42], rib = t => { const w = Math.sin(Math.min(1, t * 1.25 + 0.12) * PI * 0.5) * (t > 0.72 ? Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** 2)) : 1), z = lerp(-2.7, 2.9, t), up = 0.62 + 0.4 * (2 * t - 1) ** 2; return [[-w, up, z], [-w * 0.82, 0.05, z], [0, -0.32 + 0.2 * t * t, z], [w * 0.82, 0.05, z], [w, up, z]]; };
  for (let k = 0; k < 14; k++) { const A = rib(k / 14), D = rib((k + 1) / 14); for (let i = 0; i < 4; i++) { const c = i === 0 || i === 3 ? HULL : HULL.map(v => v * 0.7); b.quad(A[i], A[i + 1], D[i + 1], D[i], c); b.quad(D[i], D[i + 1], A[i + 1], A[i], WOOD); } b.quad([A[0][0] * 0.92, 0.3, A[0][2]], [D[0][0] * 0.92, 0.3, D[0][2]], [-D[0][0] * 0.92, 0.3, D[0][2]], [-A[0][0] * 0.92, 0.3, A[0][2]], WOOD.map(v => v * (0.85 + (k % 2) * 0.12))); for (const e of [0, 4]) b.beam(A[e], D[e], 0.05, TIMBER); }
  b.quad(rib(0)[0], rib(0)[1], rib(0)[3], rib(0)[4], HULL.map(v => v * 0.85)); for (const z of [-1.7, 0.1, 1.5]) b.box(0, 0.55, z, 0.8, 0.035, 0.17, WOOD);
  b.tube([[0, 0.2, 0.7, 0.085], [0, 5.4, 0.7, 0.05]], 8, TIMBER); b.beam([0, 1.25, 0.65], [0, 1.3, -2.5], 0.045, TIMBER);
  for (let j = 0; j < 8; j++) for (let i = 0; i < 5; i++) { const P = (u, v) => [Math.sin(u * PI) * 0.28 * (1 - v * 0.7), lerp(1.36, 5.1, v), lerp(0.62, lerp(-2.4, 0.5, v ** 1.1), u)], a = P(i / 5, j / 8), c = P((i + 1) / 5, j / 8), d = P((i + 1) / 5, (j + 1) / 8), e = P(i / 5, (j + 1) / 8), col = j === 5 ? [0.62, 0.24, 0.2] : [0.93, 0.88, 0.76]; b.quad(a, c, d, e, col); b.quad(e, d, c, a, col.map(v => v * 0.9)); }
}

export function townMesh(world) {
  const s = new Shape(), Y = (x, z) => world.height(x, z);
  furnish(s, Y, { board: BOARD, benches: BENCHES, pot: POT, lamps: TOWN_LAMPS, clutter: CLUTTER, stones: STONES }); pier(s, JETTY.isle);
  for (const l of LAMPS) lamp(s, l, Y(l.x, l.z), l.id * 0.7, true); // dark until someone lights them
  for (const h of HOUSES) house(s, h, Y(h.x, h.z));
  { // Windmill
    const q = new Site(s, MILL.x, Y(MILL.x, MILL.z), MILL.z, MILL.turn, 77), H = MILL.h; q.trim = [0.72, 0.4, 0.3];
    q.tube([[0, -0.6, 0, 3.15], [0, 1.5, 0, 2.95], [0, 1.6, 0, 2.95]], 12, STONE, { kind: 0, flat: true, cap: false }); q.tube([[0, 1.5, 0, 2.78], [0, H, 0, 1.9]], 12, PLASTER, { flat: true });
    for (let k = 0; k < 12; k++) { const a = (k + 0.0) / 12 * 2 * PI; q.beam([sin(a) * 2.8, 1.5, cos(a) * 2.8], [sin(a) * 1.93, H, cos(a) * 1.93], 0.075, TIMBER); }
    for (const [y, r] of [[1.6, 2.87], [4.3, 2.5], [H, 2.02]]) for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI, b = (k + 1) / 12 * 2 * PI; q.beam([sin(a) * r, y, cos(a) * r], [sin(b) * r, y, cos(b) * r], 0.08, TIMBER); }
    // Gallery around the tower
    for (let k = 0; k < 24; k++) { const a = k / 24 * 2 * PI, b = (k + 1) / 24 * 2 * PI, y = 4.3; q.quad([sin(a) * 2.3, y + 0.06, cos(a) * 2.3], [sin(a) * 3.35, y + 0.06, cos(a) * 3.35], [sin(b) * 3.35, y + 0.06, cos(b) * 3.35], [sin(b) * 2.3, y + 0.06, cos(b) * 2.3], WOOD); q.quad([sin(b) * 2.3, y, cos(b) * 2.3], [sin(b) * 3.35, y, cos(b) * 3.35], [sin(a) * 3.35, y, cos(a) * 3.35], [sin(a) * 2.3, y, cos(a) * 2.3], WOOD.map(v => v * 0.7)); q.beam([sin(a) * 3.3, y, cos(a) * 3.3], [sin(a) * 3.3, y + 0.95, cos(a) * 3.3], 0.035, TIMBER); q.beam([sin(a) * 3.3, y + 0.92, cos(a) * 3.3], [sin(b) * 3.3, y + 0.92, cos(b) * 3.3], 0.04, TIMBER); q.beam([sin(a) * 3.3, y + 0.05, cos(a) * 3.3], [sin(b) * 3.3, y + 0.05, cos(b) * 3.3], 0.05, TIMBER); if (k % 2) q.beam([sin(a) * 2.55, y - 1.1, cos(a) * 2.55], [sin(a) * 3.25, y - 0.02, cos(a) * 3.25], 0.05, TIMBER); }
    q.box(0, 1.05, 2.72, 0.75, 1.18, 0.3, STONE, 0, 0); q.door(0, 3.0, 0.52, 1.95, [0.24, 0.42, 0.46]); q.window(0, 3.2, 2.56, 0.32, 0.38, 0, false); q.window(0, 5.6, 2.27, 0.32, 0.42, 0, false);
    const c = [0.25, 0.5, 0.5]; for (let j = 0; j < 7; j++) { const f = j / 7, g = (j + 1.1) / 7, r = v => 2.25 * Math.sqrt(Math.max(0, 1 - Math.min(1, v) ** 1.7)); q.tube([[0, H + 0.1 + f * 2.5 + 0.04, 0, r(f)], [0, H + 0.1 + Math.min(1, g) * 2.5, 0, r(g) + 0.02]], 16, c.map(v => v * (0.88 + (j % 2) * 0.14)), { flat: true, cap: j === 6 }); }
    q.beam([0, H + 0.95, -1.2], [0, H + 0.95, 3.45], 0.16, TIMBER); q.vane(0, H + 2.5, -0.1, 0.8);
  }
  { // Fountain with a brass vane of its own
    const q = new Site(s, FOUNTAIN.x, Y(FOUNTAIN.x, FOUNTAIN.z), FOUNTAIN.z, 0.4), r = FOUNTAIN.r;
    q.tube([[0, -0.3, 0, r + 0.25], [0, 0.12, 0, r + 0.25], [0, 0.16, 0, r + 0.1]], 24, PALE, { kind: 0 }); q.tube([[0, 0.1, 0, r], [0, 0.58, 0, r], [0, 0.62, 0, r - 0.04]], 24, STONE, { kind: 0, cap: false });
    q.tube([[0, 0.62, 0, r - 0.02], [0, 0.6, 0, r - 0.3], [0, 0.3, 0, r - 0.32]], 24, PALE, { cap: false }); q.tube([[0, 0.3, 0, r - 0.3], [0, 0.46, 0, r - 0.3]], 24, [0.32, 0.66, 0.7]);
    q.tube([[0, 0.3, 0, 0.42], [0, 0.55, 0, 0.3], [0, 1.25, 0, 0.2], [0, 1.4, 0, 0.35], [0, 1.45, 0, 0.8], [0, 1.6, 0, 0.92]], 16, PALE, { kind: 0 }); q.tube([[0, 1.6, 0, 0.75], [0, 1.61, 0, 0.75]], 16, [0.32, 0.66, 0.7]); q.tube([[0, 1.5, 0, 0.14], [0, 1.95, 0, 0.1]], 12, PALE); q.vane(0, 1.9, 0, 0.62);
  }
  { // Hearth of the forge
    const q = new Site(s, FORGE.x, Y(FORGE.x, FORGE.z), FORGE.z, HOUSES[2].turn, 6); q.tube([[0, -0.2, 0, 0.72], [0, 0.72, 0, 0.66], [0, 0.8, 0, 0.72]], 10, STONE, { kind: 0, flat: true }); for (let k = 0; k < 14; k++) q.box(sin(k * 2.4) * 0.12 * Math.sqrt(k), 0.84, cos(k * 2.4) * 0.12 * Math.sqrt(k), 0.09, 0.07, 0.08, [0.13, 0.12, 0.13], k);
  }
  for (const f of FENCES) for (let i = 1; i < f.length; i++) {
    const [a, b] = [f[i - 1], f[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.3), q = new Site(s, 0, 0, 0, 0), P = t => { const x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t); return [x, Y(x, z), z]; };
    for (let k = 0; k <= n; k++) { const p = P(k / n); q.box(p[0], p[1] + 0.45, p[2], 0.06, 0.55, 0.06, TIMBER, k * 0.4); if (k < n) for (const h of [0.42, 0.8]) { const r = P((k + 1) / n); q.beam([p[0], p[1] + h, p[2]], [r[0], r[1] + h, r[2]], 0.035, WOOD); } }
  }
  { // Hen house
    const q = new Site(s, COOP.x, Y(COOP.x, COOP.z), COOP.z, -2.2, 3); for (const [x, z] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) q.box(x, 0.25, z, 0.05, 0.3, 0.05, TIMBER); q.box(0, 0.85, 0, 0.75, 0.42, 0.55, [0.72, 0.4, 0.3]); q.box(0, 0.75, 0.56, 0.17, 0.24, 0.02, DARK); q.beam([0, 0.5, 0.6], [0, 0.02, 1.35], 0.08, WOOD); for (const e of [1, -1]) q.tri([e * 0.75, 1.27, -0.55 * e], [e * 0.75, 1.75, 0], [e * 0.75, 1.27, 0.55 * e], [0.72, 0.4, 0.3]); q.roof(0.75, 0.55, 1.27, 0.48, ROOFS.slate, { over: 0.14, end: 0.12 });
  }
  // Inscribed stones, and the four that answer elements
  for (const o of SEALS) { const q = new Site(s, o.x, Y(o.x, o.z), o.z, 0.52); q.tube([[0, -0.4, 0, 0.66], [0, 0.14, 0, 0.62], [0, 0.18, 0, 0.5]], 8, PALE, { kind: 0, flat: true }); q.tube([[0, 0.16, 0, 0.42], [0, 1.0, 0, 0.32], [0, 1.08, 0, 0.44], [0, 1.2, 0, 0.44]], 8, STONE, { kind: 0, flat: true }); q.tube([[0, 0.6, 0, 0.385], [0, 0.66, 0, 0.38]], 8, BRASS, { flat: true, cap: false }); }
  return s.v;
}

// The sails, built around the hub; uv.x = 9 tells the shader to turn them
export function sailMesh() {
  const s = new Shape(), q = new Site(s, 0, 0, 0, 0);
  q.tube([[0, 0, 0, 0.01]], 3, BRASS);
  for (let k = 0; k < 4; k++) {
    const a = k * PI / 2 + 0.4, d = [sin(a), cos(a)], e = [cos(a), -sin(a)], at = (l, w, z) => [d[0] * l + e[0] * w, d[1] * l + e[1] * w, z];
    q.beam(at(0, 0, 0), at(5.6, 0, 0), 0.085, TIMBER); for (const w of [0.55, 1.15]) q.beam(at(1.1, w, 0.03 + w * 0.16), at(5.5, w, 0.03 + w * 0.16), 0.03, WOOD); for (let j = 0; j < 10; j++) q.beam(at(1.1 + j * 0.489, -0.12, 0), at(1.1 + j * 0.489, 1.18, 0.2), 0.025, WOOD);
    const c = k % 2 ? CREAM : [0.92, 0.82, 0.62]; q.quad(at(1.3, 0.05, 0.02), at(1.3, 1.1, 0.19), at(5.45, 1.1, 0.19), at(5.45, 0.05, 0.02), c); q.quad(at(5.45, 0.05, 0), at(5.45, 1.1, 0.17), at(1.3, 1.1, 0.17), at(1.3, 0.05, 0), c);
  }
  for (let k = 0; k < 12; k++) { const a = k / 12 * 2 * PI, b = (k + 1) / 12 * 2 * PI, r = 0.3; q.tri([0, 0, 0.32], [sin(b) * r, cos(b) * r, 0.14], [sin(a) * r, cos(a) * r, 0.14], BRASS); q.quad([sin(a) * r, cos(a) * r, 0.14], [sin(b) * r, cos(b) * r, 0.14], [sin(b) * r, cos(b) * r, -0.14], [sin(a) * r, cos(a) * r, -0.14], IRON); }
  for (let i = 6; i < s.v.length; i += 12) s.v[i] = 9;
  return s.v;
}

// ---------- Small things, each around its own origin ----------

const PIECES = {
  chest(q) {
    q.box(0, 0.24, 0, 0.42, 0.22, 0.27, [0.5, 0.33, 0.2]); for (const x of [-0.36, 0, 0.36]) q.box(x, 0.24, 0, 0.045, 0.235, 0.285, [1, 1, 1]); q.box(0, 0.045, 0, 0.44, 0.045, 0.29, [1, 1, 1]); q.box(0, 0.44, 0, 0.44, 0.03, 0.29, [1, 1, 1]);
    q.box(0, 0.455, 0, 0.37, 0.02, 0.22, [0.16, 0.1, 0.09]);
  },
  lid(q) {
    const n = 6, at = (k, x) => { const a = k / n * PI; return [x, sin(a) * 0.22, cos(a) * 0.27]; };
    for (let k = 0; k < n; k++) { q.quad(at(k, 0.42), at(k + 1, 0.42), at(k + 1, -0.42), at(k, -0.42), [0.56, 0.37, 0.22]); for (const x of [-0.36, 0, 0.36]) { const g = (j, u) => { const p = at(j, u); return [p[0], p[1] * 1.06, p[2] * 1.06]; }; q.quad(g(k, x + 0.045), g(k + 1, x + 0.045), g(k + 1, x - 0.045), g(k, x - 0.045), [1, 1, 1]); } for (const e of [1, -1]) q.tri(e > 0 ? at(k, 0.42) : at(k + 1, -0.42), [e * 0.42, 0, 0], e > 0 ? at(k + 1, 0.42) : at(k, -0.42), [0.45, 0.29, 0.18]); }
    q.box(0, 0.0, 0.285, 0.075, 0.085, 0.025, [1, 1, 1]); q.box(0, -0.005, 0.315, 0.02, 0.03, 0.008, [0.4, 1, 0.8], 0, 2);
  },
  sunroot(q) { for (const [x, z, h, r] of [[0, 0, 0.24, 0.13], [0.13, 0.07, 0.16, 0.09], [-0.1, 0.1, 0.13, 0.075], [0.04, -0.12, 0.1, 0.06]]) { q.tube([[x, -0.05, z, r * 0.36], [x + 0.01, h, z, r * 0.27]], 7, [0.95, 0.88, 0.72]); q.tube([[x, h - 0.025, z, r * 0.5], [x, h - 0.012, z, r], [x, h + r * 0.38, z, r * 0.82], [x, h + r * 0.72, z, r * 0.36], [x, h + r * 0.8, z, 0.005]], 10, [0.95, 0.66, 0.24]); for (let k = 0; k < 4; k++) q.tube([[x + sin(k * 1.7) * r * 0.55, h + r * 0.52, z + cos(k * 1.7) * r * 0.55, 0.014], [x + sin(k * 1.7) * r * 0.55, h + r * 0.66, z + cos(k * 1.7) * r * 0.55, 0.01]], 5, [1, 0.94, 0.75]); } },
  lakemint(q) { for (let k = 0; k < 7; k++) { const a = k * 0.9 + 0.3, d = k ? 0.09 : 0, x = sin(a) * d, z = cos(a) * d, h = 0.2 + q.R() * 0.16; q.beam([x, -0.03, z], [x * 1.3, h, z * 1.3], 0.006, [0.3, 0.55, 0.42], 3); for (let j = 1; j < 5; j++) for (const s of [0, PI]) { const b = a + j * 1.57 + s, y = h * j / 4.3, l = 0.085 * (1.25 - j * 0.17), t = [x * 1.2 + sin(b) * l, y + 0.03, z * 1.2 + cos(b) * l], w = [cos(b) * l * 0.35, 0, -sin(b) * l * 0.35], m = [x * 1.2 + sin(b) * l * 0.5, y + 0.03, z * 1.2 + cos(b) * l * 0.5]; q.quad([x * 1.2, y, z * 1.2], add(m, w, -1), t, add(m, w), [0.5, 0.86, 0.66], 3); } } },
  amberberry(q) { for (let k = 0; k < 34; k++) { const y = 1 - (k + 0.5) / 34 * 1.5, a = k * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)), c = [sin(a) * r * 0.3, 0.22 + y * 0.2, cos(a) * r * 0.3], n = norm([c[0], y * 0.3 + 0.12, c[2]]), u = norm(cross(n, [0.1, 1, 0.2])), v = cross(n, u), g = 0.75 + (k % 4) * 0.12; q.quad(add(add(c, u, -0.11), v, -0.02), add(c, v, -0.1), add(add(c, u, 0.11), n, 0.03), add(c, v, 0.1), [0.3 * g, 0.55 * g, 0.24 * g], 3); if (k % 3 === 0) { const p = add(c, n, 0.055); q.tube([[p[0], p[1] - 0.032, p[2], 0.008], [p[0], p[1], p[2], 0.034], [p[0], p[1] + 0.03, p[2], 0.01]], 7, [1, 0.62, 0.16]); } } },
  windbell(q) { for (const [x, z, h, b] of [[0, 0, 0.46, 0.1], [0.1, 0.05, 0.36, -0.09], [-0.08, 0.08, 0.3, 0.08]]) { const top = [x + b, h, z]; q.beam([x, -0.03, z], [x + b * 0.3, h * 0.7, z], 0.007, [0.4, 0.62, 0.42], 3); q.beam([x + b * 0.3, h * 0.7, z], top, 0.006, [0.4, 0.62, 0.42], 3); for (const [d, k] of [[0, 1], [0.35, 0.8]]) { const y = h - d * h * 0.55 - 0.03, u = lerp(top[0], x + b * 0.3, d) + (d ? 0.05 : 0); q.tube([[u, y + 0.03, z, 0.012], [u, y, z, 0.034 * k], [u, y - 0.055 * k, z, 0.04 * k], [u, y - 0.085 * k, z, 0.058 * k]], 9, [0.66, 0.72, 1], { kind: 3 }); q.tube([[u, y - 0.1 * k, z, 0.004], [u, y - 0.085 * k, z, 0.013], [u, y - 0.07 * k, z, 0.004]], 6, [0.8, 0.9, 1], { kind: 2 }); } for (let k = 0; k < 3; k++) { const a = k * 2.1 + x * 9; q.tri([x, 0, z], [x + sin(a) * 0.16, 0.1, z + cos(a) * 0.16], [x + sin(a + 0.3) * 0.05, 0.07, z + cos(a + 0.3) * 0.05], [0.4, 0.62, 0.42], 3); } } },
  frostcap(q) { for (const [x, z, h, r] of [[0, 0, 0.2, 0.12], [0.14, 0.03, 0.13, 0.08], [-0.06, 0.13, 0.15, 0.085], [-0.1, -0.09, 0.09, 0.055]]) { q.tube([[x, -0.05, z, r * 0.34], [x, h, z, r * 0.24]], 7, [0.86, 0.9, 0.94]); q.tube([[x, h - 0.03, z, r], [x, h + r * 0.35, z, r * 0.86], [x, h + r * 0.95, z, r * 0.42], [x, h + r * 1.25, z, 0.005]], 10, [0.52, 0.76, 0.92]); q.tube([[x, h - 0.035, z, r * 0.4], [x, h - 0.03, z, r]], 10, [0.8, 0.95, 1], { kind: 2, cap: false }); } },
  shard(q) { for (const [x, z, h, l, r] of [[0, 0, 0.55, 0.05, 0.06], [0.13, 0.05, 0.34, 0.12, 0.045], [-0.12, 0.06, 0.4, -0.14, 0.045], [0.02, -0.13, 0.28, 0.02, 0.04]]) q.tube([[x, -0.08, z, r * 0.7], [x + l * 0.4, h * 0.45, z, r], [x + l * 0.2, h * 0.75, z + 0.03, r * 0.6], [x + l, h, z, 0.004]], 5, [0.7, 0.72, 1], { flat: true, kind: 2 }); },
  ore(q) { q.tube([[0, -0.15, 0, 0.34], [0.02, 0.13, 0, 0.3], [0.03, 0.26, 0.01, 0.13]], 7, [0.5, 0.48, 0.5], { flat: true, kind: 0 }); for (const [x, z, h, l] of [[0.03, 0.02, 0.52, 0.02], [0.17, 0.06, 0.36, 0.1], [-0.14, 0.08, 0.38, -0.09], [0.02, -0.17, 0.34, 0.02], [0.1, 0.18, 0.26, 0.06]]) q.tube([[x * 0.8, 0.02, z * 0.8, 0.062], [x + l * 0.4, h * 0.72, z, 0.055], [x + l * 0.6, h, z, 0.004]], 5, [0.5, 0.78, 0.95], { flat: true }); },
  hen(q) {
    const W = [1, 1, 1], R = [0.86, 0.24, 0.2], Y = [0.95, 0.7, 0.25];
    const ring = (y, z, r, k = 1) => Array.from({ length: 9 }, (_, i) => { const a = i / 8 * 2 * PI; return [sin(a) * r * k, y + cos(a) * r, z]; }), skin = (rows, c) => { for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < 8; i++) { const f = p => norm([p[0], p[1] - rows[j].c, p[2] * 0.0 + (j - rows.length / 2) * 0.03]); q.s.quad(rows[j].p[i], rows[j].p[i + 1], rows[j + 1].p[i + 1], rows[j + 1].p[i], c, 5, [rows[j].p[i], rows[j].p[i + 1], rows[j + 1].p[i + 1], rows[j + 1].p[i]].map(f)); } };
    skin([[0.33, -0.17, 0.02], [0.27, -0.13, 0.08], [0.22, -0.04, 0.118], [0.22, 0.05, 0.11], [0.29, 0.11, 0.072], [0.36, 0.13, 0.05], [0.41, 0.145, 0.047], [0.44, 0.15, 0.012]].map(([y, z, r]) => ({ p: ring(y, z, r, 0.86), c: y })), W);
    for (let k = -2; k <= 2; k++) q.beam([0, 0.28, -0.13], [k * 0.025, 0.42 - Math.abs(k) * 0.02, -0.25], 0.02, [0.85, 0.85, 0.85]); for (const s of [1, -1]) { q.beam([s * 0.095, 0.25, 0.07], [s * 0.1, 0.23, -0.13], 0.042, [0.88, 0.88, 0.88]); q.beam([s * 0.045, 0.12, 0], [s * 0.045, 0.0, 0.01], 0.008, Y); q.beam([s * 0.045, 0.006, -0.02], [s * 0.045, 0.006, 0.05], 0.007, Y); q.box(s * 0.041, 0.415, 0.165, 0.007, 0.009, 0.009, [0.1, 0.08, 0.08]); }
    q.beam([0, 0.41, 0.18], [0, 0.4, 0.225], 0.012, Y); for (const z of [0.12, 0.145, 0.17]) q.box(0, 0.465, z, 0.008, 0.022, 0.014, R); q.box(0, 0.37, 0.185, 0.009, 0.02, 0.01, R);
  },
  gear(q) { const n = 10; for (let k = 0; k < n * 2; k++) { const a = k / n * PI, b = (k + 1) / n * PI, r = k % 2 ? 0.27 : 0.34, P = (t, u, z) => [sin(t) * u, cos(t) * u, z]; for (const s of [1, -1]) q.quad(...(s > 0 ? [P(a, 0.11, 0.045), P(b, 0.11, 0.045), P(b, r, 0.045), P(a, r, 0.045)].reverse() : [P(a, 0.11, -0.045), P(b, 0.11, -0.045), P(b, r, -0.045), P(a, r, -0.045)]), BRASS); q.quad(P(a, r, 0.045), P(b, r, 0.045), P(b, r, -0.045), P(a, r, -0.045), BRASS.map(v => v * 0.8)); q.quad(P(b, 0.11, 0.045), P(a, 0.11, 0.045), P(a, 0.11, -0.045), P(b, 0.11, -0.045), BRASS.map(v => v * 0.6)); q.quad(P(b, 0.27, 0.045), P(b, 0.34, 0.045), P(b, 0.34, -0.045), P(b, 0.27, -0.045), BRASS.map(v => v * 0.7)); } },
  letter(q) { for (const s of [1, -1]) { q.quad(...[[-0.16, -0.1, s * 0.004], [0.16, -0.1, s * 0.004], [0.16, 0.1, s * 0.004], [-0.16, 0.1, s * 0.004]][s > 0 ? 'slice' : 'reverse'](), CREAM); q.beam([-0.16, 0.1, s * 0.006], [0, -0.01, s * 0.006], 0.005, [0.7, 0.6, 0.45]); q.beam([0.16, 0.1, s * 0.006], [0, -0.01, s * 0.006], 0.005, [0.7, 0.6, 0.45]); q.box(0, -0.012, s * 0.008, 0.024, 0.024, 0.006, [0.8, 0.25, 0.22], PI / 4); } },
};
export function pieces() {
  const out = Object.fromEntries(Object.entries(PIECES).map(([k, build]) => { const s = new Shape(); build(new Site(s, 0, 0, 0, 0, 8)); return [k, s.v]; }));
  const o = out.open = [...out.lid], c = cos(-1.9), n = sin(-1.9); // the lid thrown back on its hinge
  for (let i = 0; i < o.length; i += 12) { const y = o[i + 1], z = o[i + 2] + 0.27, ny = o[i + 4], nz = o[i + 5]; o[i + 1] = y * c - z * n; o[i + 2] = y * n + z * c - 0.27; o[i + 4] = ny * c - nz * n; o[i + 5] = ny * n + nz * c; }
  return out;
}

// Houses on the map, in the picture's own metres
export function drawTown(c, off, houses = HOUSES) {
  for (const h of houses) { c.save(); c.translate(h.x + off, h.z + off); c.rotate(-h.turn); c.fillStyle = `rgb(${ROOFS[h.roof].map(v => v * 235).join()})`; c.strokeStyle = '#3a2a22'; c.lineWidth = 0.7; c.fillRect(-h.hx - 0.4, -h.hz - 0.4, h.hx * 2 + 0.8, h.hz * 2 + 0.8); c.strokeRect(-h.hx - 0.4, -h.hz - 0.4, h.hx * 2 + 0.8, h.hz * 2 + 0.8); c.beginPath(); c.moveTo(-h.hx, 0); c.lineTo(h.hx, 0); c.stroke(); c.restore(); }
  if (houses !== HOUSES) return;
  c.fillStyle = '#efe2c4'; c.strokeStyle = '#3a2a22'; c.lineWidth = 0.7; c.beginPath(); c.arc(MILL.x + off, MILL.z + off, 3, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#6fc0c8'; c.beginPath(); c.arc(TOWN.x + off, TOWN.z + off, 2.2, 0, 7); c.fill(); c.stroke();
}
