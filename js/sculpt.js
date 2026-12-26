// Sculpting tools: signed distance shapes, a mesher for them, and cloth and hair sheets fitted around them.
import { add, clamp, cross, dot, len, lerp, norm, scale, sub } from './math.js';

export const VERTEX = 20; // pos3 normal3 uv2 colour3 material1 bones4 weights4
export const MAT = { SKIN: 0, CLOTH: 1, HAIR: 2, METAL: 3, FACE: 4, GEM: 5, LEATHER: 6 };

// ---------- Distance functions ----------

export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
export const ellipsoid = (p, c, r) => {
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2];
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]), k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r);
};
// Capsule with a different radius at each end
export const cone = (p, a, b, ra, rb) => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], x = p[0] - a[0], y = p[1] - a[1], z = p[2] - a[2];
  const t = clamp((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz));
  return Math.hypot(x - bx * t, y - by * t, z - bz * t) - lerp(ra, rb, t);
};
export const gradient = (f, p, e = 0.0015) => norm([
  f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]),
  f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]),
  f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e]),
]);
// Distance from c along d to the surface f = off
export function reach(f, c, d, off = 0, max = 0.4) {
  let a = 0, b = max;
  for (let i = 0; i < 13; i++) { const m = (a + b) / 2; if (f(add(c, d, m)) < off) a = m; else b = m; }
  return a;
}

export const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export class Sculpt {
  constructor() { this.v = []; this.i = []; this.coarse = 1; }
  get count() { return this.v.length / VERTEX; }
  finish() { return { data: new Float32Array(this.v), index: new Uint32Array(this.i) }; }

  vert(p, n, uv, col, mat, w) {
    let s = 0;
    for (let k = 1; k < w.length; k += 2) s += w[k];
    const b = [0, 0, 0, 0], bw = [0, 0, 0, 0];
    for (let k = 0; k < w.length && k < 8; k += 2) { b[k >> 1] = w[k]; bw[k >> 1] = w[k + 1] / s; }
    this.v.push(...p, ...n, ...uv, ...col, mat, ...b, ...bw);
    return this.count - 1;
  }

  // Turns triangles added since `from` so that they face the way their normals do
  orient(from) {
    const { v, i } = this, at = (k, o) => [v[k * VERTEX + o], v[k * VERTEX + o + 1], v[k * VERTEX + o + 2]];
    for (let t = from; t < i.length; t += 3) {
      const [a, b, c] = [i[t], i[t + 1], i[t + 2]], p = at(a, 0), n = add(add(at(a, 3), at(b, 3)), at(c, 3));
      if (dot(cross(sub(at(b, 0), p), sub(at(c, 0), p)), n) < 0) { i[t + 1] = c; i[t + 2] = b; }
    }
  }

  // Naive surface nets over a box
  solid(f, lo, hi, cell, { color, mat = MAT.SKIN, w, normal }) {
    cell *= this.coarse;
    const start = this.i.length;
    const N = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / cell) + 1), [nx, ny, nz] = N;
    const at = (x, y, z) => x + nx * (y + ny * z), val = new Float32Array(nx * ny * nz);
    const pos = (x, y, z) => [lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell];
    for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) val[at(x, y, z)] = f(pos(x, y, z));
    const id = new Int32Array(nx * ny * nz).fill(-1);
    for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
      let n = 0, sx = 0, sy = 0, sz = 0;
      const c = k => val[at(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))];
      for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
        if (a & bit) continue;
        const b = a | bit, va = c(a), vb = c(b);
        if (va < 0 === vb < 0) continue;
        const t = va / (va - vb);
        sx += (a & 1) + (bit === 1 ? t : 0); sy += (a >> 1 & 1) + (bit === 2 ? t : 0); sz += (a >> 2) + (bit === 4 ? t : 0); n++;
      }
      if (!n) continue;
      let p = pos(x + sx / n, y + sy / n, z + sz / n);
      const g = gradient(f, p);
      p = add(p, g, -f(p)); // settle on the true surface
      id[at(x, y, z)] = this.vert(p, normal ? normal(p, g) : g, [0, 0], typeof color === 'function' ? color(p, g) : color, mat, w(p));
    }
    const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; this.i.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); };
    for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
      const v = val[at(x, y, z)] < 0;
      if (v !== val[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], !v);
      if (v !== val[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], !v);
      if (v !== val[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], !v);
    }
    this.orient(start);
  }

  // A surface given as a function of (u, v). Colours can change crisply where `vs` or `us` repeats a value.
  // `thick` turns it into closed cloth with a lining; `ref` is a point the front faces away from.
  sheet({ nu = 24, nv = 10, us, vs, f, closed = false, color, mat = MAT.CLOTH, w, thick = 0, lining, ref, round = 0 }) {
    us ||= Array.from({ length: nu + 1 }, (_, i) => i / nu);
    vs ||= Array.from({ length: nv + 1 }, (_, i) => i / nv);
    // Colour edges are pairs of nearly equal values; both take the same place, so no sliver is drawn between them
    const snap = a => a.map((v, i) => (i && v - a[i - 1] < 0.0012 ? a[i - 1] : v)), su = snap(us), sv = snap(vs);
    const U = us.length, V = vs.length, P = sv.map(v => su.map(u => f(u, v)));
    const near = (row, i, d) => { // next distinct point along u
      const n = U - (closed ? 1 : 0);
      for (let k = i + d; ; k += d) {
        if (closed) k = (k + n) % n; else if (k < 0 || k >= U) return row[i];
        if (len(sub(row[k], row[i])) > 1e-6 || k === i) return row[k];
      }
    };
    const nearV = (i, j, d) => { for (let k = j + d; k >= 0 && k < V; k += d) if (len(sub(P[k][i], P[j][i])) > 1e-6) return P[k][i]; return P[j][i]; };
    const N = P.map((row, j) => row.map((p, i) => {
      const k = closed && i === U - 1 ? 0 : i;
      return norm(cross(sub(near(row, k, 1), near(row, k, -1)), sub(nearV(i, j, 1), nearV(i, j, -1))));
    }));
    let facing = 0;
    P.forEach((row, j) => {
      const c = ref || scale(row.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / U);
      row.forEach((p, i) => { facing += Math.sign(dot(N[j][i], sub(p, c))); });
    });
    const flip = facing < 0;
    if (flip) for (const row of N) for (const n of row) { n[0] *= -1; n[1] *= -1; n[2] *= -1; }
    const col = typeof color === 'function' ? color : () => color;
    const layer = (depth, sign, paint) => P.map((row, j) => row.map((p, i) => {
      const n = N[j][i];
      const shade = round && ref ? norm(add(scale(n, 1 - round), norm(sub(p, ref)), round)) : n;
      return this.vert(add(p, n, -depth), scale(shade, sign), [us[i], vs[j]], paint(us[i], vs[j]), mat, w(p, us[i], vs[j]));
    }));
    const stitch = (a, b, c, d, f2) => this.i.push(...(f2 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
    const front = layer(0, 1, col);
    for (let j = 0; j < V - 1; j++) for (let i = 0; i < U - 1; i++) stitch(front[j][i], front[j][i + 1], front[j + 1][i + 1], front[j + 1][i], flip);
    if (!thick) return;
    const back = layer(thick, -1, lining ? () => lining : col);
    for (let j = 0; j < V - 1; j++) for (let i = 0; i < U - 1; i++) stitch(back[j][i], back[j][i + 1], back[j + 1][i + 1], back[j + 1][i], !flip);
    for (let i = 0; i < U - 1; i++) {
      stitch(front[0][i], back[0][i], back[0][i + 1], front[0][i + 1], flip);
      stitch(front[V - 1][i], front[V - 1][i + 1], back[V - 1][i + 1], back[V - 1][i], flip);
    }
    if (!closed) for (let j = 0; j < V - 1; j++) {
      stitch(front[j][0], front[j + 1][0], back[j + 1][0], back[j][0], flip);
      stitch(front[j][U - 1], back[j][U - 1], back[j + 1][U - 1], front[j + 1][U - 1], flip);
    }
  }

  // Cloth wrapped around a limb: from a to b, `off` metres above the surface f
  wrap(f, a, b, { off = 0.005, from = 0, to = 1, max = 0.3, front = [0, 0, 1], nu = 28, ...rest }) {
    const axis = norm(sub(b, a)), z = norm(sub(front, scale(axis, dot(front, axis)))), x = cross(z, axis), L = len(sub(b, a));
    const val = (o, u, v) => (typeof o === 'function' ? o(u, v) : o);
    this.sheet({
      nu, closed: true, ...rest,
      f: (u, v) => {
        const t = u * Math.PI * 2, c = add(a, axis, L * lerp(val(from, u, v), val(to, u, v), v)), d = add(scale(z, Math.cos(t)), x, Math.sin(t));
        return add(c, d, reach(f, c, d, 0, max) + val(off, u, v));
      },
    });
  }

  // A pointed lock of hair along a smooth path
  lock(path, { width, thick = 0.4, root, tip, w, away, n = 14, mat = MAT.HAIR, blunt = 0.55, sharp = 2.4 }) {
    const P = k => path[clamp(k, 0, path.length - 1)];
    const at = t => {
      const x = t * (path.length - 1), i = Math.min(path.length - 2, Math.floor(x)), q = x - i, [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * q + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * q * q + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * q ** 3));
    };
    const ring = 8, rows = [];
    for (let j = 0; j <= n; j++) {
      const t = j / n, p = at(t), T = norm(sub(at(Math.min(1, t + 0.02)), at(Math.max(0, t - 0.02))));
      const o = sub(p, away(p)), O = norm(sub(o, scale(T, dot(o, T)))), S = cross(T, O);
      const r = width * Math.min(1, blunt + t * 2) * Math.max(0.004, 1 - t ** sharp);
      for (let i = 0; i <= ring; i++) {
        const a = i / ring * Math.PI * 2, x = Math.cos(a), y = Math.sin(a), h = Math.sign(y) * Math.abs(y) ** 1.4 * thick;
        const n2 = norm(add(add(scale(S, x * thick), O, y), O, 0.35));
        rows.push(this.vert(add(add(p, S, x * r), O, h * r), n2, [i / ring, t], root.map((c, k) => lerp(c, tip[k], t * t * 0.9 + 0.1 * t)), mat, w(p, t)));
      }
    }
    const R = ring + 1, start = this.i.length;
    for (let j = 0; j < n; j++) for (let i = 0; i < ring; i++) {
      const a = rows[j * R + i], b = rows[j * R + i + 1], c = rows[(j + 1) * R + i + 1], d = rows[(j + 1) * R + i];
      this.i.push(a, c, b, a, d, c);
    }
    this.orient(start);
  }
}
