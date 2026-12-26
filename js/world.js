// Aurel Isle: terrain, places and everything standing on it. No drawing here, so it can be tested in Node.
import { clamp, lerp, rng, smooth } from './math.js';

export const SIZE = 384, HALF = SIZE / 2, N = SIZE + 1, EDGE = 176; // one height sample per metre
export const START = { x: 4, z: 98, yaw: Math.PI };

const hash = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b);
}
export const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, t = 0; for (let k = 0; k < o; k++) { s += noise(x, y) * a; t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= 0.5; } return s / t; };

export const PATHS = [
  [[4, 128], [4, 98], [10, 70], [2, 42], [14, 14], [40, -14], [36, -44], [14, -56]],
  [[2, 42], [-28, 40], [-58, 38], [-74, 34]],
  [[10, 70], [36, 72], [60, 76], [88, 60]],
  [[40, -14], [66, -20], [84, -22]],
];
const segment = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export function pathDistance(x, z) {
  let d = 1e9;
  for (const p of PATHS) for (let i = 1; i < p.length; i++) d = Math.min(d, segment(x, z, p[i - 1], p[i]));
  return d;
}

// Flat-topped rock with cliffs all around, except for a walkable slope on one side
function mesa(x, z, cx, cz, r, h, cliff, rampAngle, rampWidth, rampLength) {
  const dx = x - cx, dz = z - cz, a = Math.atan2(dx, dz), d = Math.hypot(dx, dz) + (fbm(x * 0.07 + 40, z * 0.07, 3) - 0.5) * r * 0.42;
  const off = Math.abs(Math.atan2(Math.sin(a - rampAngle), Math.cos(a - rampAngle)));
  const w = rampWidth ? lerp(rampLength, cliff, smooth(rampWidth, rampWidth + 0.35, off)) : cliff;
  return h * (1 - smooth(r, r + w, d));
}

function shape(x, z) {
  const edge = Math.hypot(x, z) + (fbm(x * 0.018 + 5, z * 0.018 + 3, 3) - 0.5) * 60;
  const land = 1 - smooth(118, 168, edge);
  let h = lerp(-11, 3.2 + fbm(x * 0.017, z * 0.017) * 7.5, land) + (fbm(x * 0.09, z * 0.09, 2) - 0.5) * 0.9 * land;
  h += mesa(x, z, -18, -52, 40, 15, 5, 1.35, 0.32, 48);
  h += mesa(x, z, -30, -66, 21, 14, 4.5, 0, 0, 0);
  h += mesa(x, z, 92, -46, 8, 38, 4.5, 0, 0, 0);
  h += mesa(x, z, -112, -20, 13, 17, 5, -1.2, 0.5, 34) * land;
  h += mesa(x, z, 58, 112, 10, 11, 4, 0.4, 0.4, 24) * land;
  const lake = Math.hypot(x - 60, (z - 34) * 1.15) + (fbm(x * 0.05, z * 0.05 + 20, 2) - 0.5) * 14;
  h = lerp(-4.2, h, smooth(15, 31, lake));
  const flat = (cx, cz, r, y) => { h = lerp(y, h, smooth(r, r * 1.9, Math.hypot(x - cx, z - cz))); };
  flat(-76, 34, 17, 7.2); flat(START.x, START.z, 7, 6.4);
  return h;
}

const UPDRAFTS = [[24, 2, 4, 30], [80, -30, 4.5, 50], [-46, -18, 4, 36], [-96, 48, 4, 26]].map(([x, z, r, top]) => ({ x, z, r, top }));
export const WAYSTONES = [
  { id: 'meadow', name: 'Lighthouse Meadow', x: -4, z: 90 },
  { id: 'ruins', name: 'Vesper Ruins', x: -66, z: 40 },
  { id: 'shrine', name: 'Windrest Heights', x: 2, z: -50 },
];
const REGIONS = [
  { name: 'Vesper Ruins', x: -76, z: 34, r: 30 }, { name: 'Mirror Lake', x: 60, z: 34, r: 34 }, { name: 'The Lone Needle', x: 92, z: -46, r: 24 },
  { name: 'Windrest Heights', x: -20, z: -54, r: 48 }, { name: 'Lighthouse Meadow', x: 4, z: 92, r: 38 },
];

export class World {
  constructor() {
    const h = this.h = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = shape(i - HALF, j - HALF);
    this.updrafts = UPDRAFTS; this.solids = []; this.cells = new Map();
    this.place();
    this.lights = this.findLights();
    this.paint();
  }

  // Same triangles as the drawn mesh
  height(x, z) {
    const u = clamp(x + HALF, 0, SIZE - 0.001), v = clamp(z + HALF, 0, SIZE - 0.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * N + i, { h } = this;
    const p = h[o], q = h[o + 1], r = h[o + N], s = h[o + N + 1];
    return a + b < 1 ? p + (q - p) * a + (r - p) * b : s + (r - s) * (1 - a) + (q - s) * (1 - b);
  }
  slope(x, z, e = 0.8) { return [(this.height(x + e, z) - this.height(x - e, z)) / (2 * e), (this.height(x, z + e) - this.height(x, z - e)) / (2 * e)]; }

  addSolid(s) {
    this.solids.push(s);
    for (let i = Math.floor((s.x - s.r - 1) / 8); i <= Math.floor((s.x + s.r + 1) / 8); i++) for (let j = Math.floor((s.z - s.r - 1) / 8); j <= Math.floor((s.z + s.r + 1) / 8); j++) {
      const k = i + ',' + j;
      if (!this.cells.has(k)) this.cells.set(k, []);
      this.cells.get(k).push(s);
    }
  }
  near(x, z) { return this.cells.get(Math.floor(x / 8) + ',' + Math.floor(z / 8)) || []; }

  // Highest thing to stand on at or below y
  floor(x, z, y) {
    let g = this.height(x, z);
    for (const s of this.near(x, z)) if (s.top <= y + 0.45 && s.top > g && Math.hypot(x - s.x, z - s.z) < s.r) g = s.top;
    return g;
  }
  // Pushes a standing body of radius r out of solid things
  push(p, r, tall = 1.6) {
    for (const s of this.near(p.x, p.z)) {
      if (s.top <= p.y + 0.45 || s.base >= p.y + tall) continue;
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r;
      if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = s.x + (k ? dx * k : m); p.z = s.z + dz * k; }
    }
  }
  inside(x, y, z, pad) { return this.near(x, z).some(s => y < s.top + pad && y > s.base && Math.hypot(x - s.x, z - s.z) < s.r + pad); }
  draft(x, y, z) { return this.updrafts.find(u => Math.hypot(x - u.x, z - u.z) < u.r && y < this.height(u.x, u.z) + u.top); }
  region(x, z) { return REGIONS.find(r => Math.hypot(x - r.x, z - r.z) < r.r)?.name || (this.height(x, z) < 1.2 ? 'Amber Shore' : 'Aurel Isle'); }

  place() {
    const R = rng(20261226), trees = this.trees = [], rocks = this.rocks = [], flowers = this.flowers = [], blocks = this.blocks = [];
    const steep = (x, z) => Math.hypot(...this.slope(x, z, 1.2));
    const clear = (x, z, d) => pathDistance(x, z) > d && Math.hypot(x - START.x, z - START.z) > 9 && Math.hypot(x + 76, z - 34) > 20 && Math.hypot(x + 30, z + 66) > 11 && WAYSTONES.every(w => Math.hypot(x - w.x, z - w.z) > 6);
    const tree = (x, z, kind, scale) => {
      const y = this.height(x, z);
      trees.push({ x, y: y - 0.15, z, scale, turn: R() * 6.28, kind, tint: R() });
      this.addSolid({ x, z, r: (kind === 'pine' ? 0.28 : 0.36) * scale, base: y - 2, top: y + 5 * scale });
    };
    for (let k = 0; k < 5200 && trees.length < 300; k++) {
      const x = (R() - 0.5) * 320, z = (R() - 0.5) * 320, y = this.height(x, z), wood = fbm(x * 0.022 + 60, z * 0.022 + 8, 3);
      if (y < 2.6 || steep(x, z) > 0.55 || !clear(x, z, 4.5) || R() > smooth(0.46, 0.64, wood) + 0.035) continue;
      if (trees.some(t => Math.hypot(t.x - x, t.z - z) < 4.6)) continue;
      tree(x, z, y > 15 || (wood > 0.6 && R() < 0.4) ? 'pine' : 'oak', 0.8 + R() * 0.55);
    }
    for (const [x, z, s] of [[-92, 26, 1.25], [-88, 48, 1.1], [-66, 18, 1.15], [-8, 80, 1.2], [18, -62, 1.2], [84, 66, 1.15], [-41, -59, 1.3]]) tree(x, z, 'blossom', s);
    for (let k = 0; k < 2200 && rocks.length < 190; k++) {
      const x = (R() - 0.5) * 340, z = (R() - 0.5) * 340, y = this.height(x, z), big = R() < 0.22;
      if (y < -1.5 || !clear(x, z, 3) || steep(x, z) > 1 || R() > (y < 1.6 || steep(x, z) > 0.4 ? 0.7 : 0.16)) continue;
      const s = big ? 1 + R() * 1.5 : 0.25 + R() * 0.5;
      rocks.push({ x, y: y - s * 0.25, z, scale: s, turn: R() * 6.28, tint: R(), kind: Math.floor(R() * 3) });
      if (big) this.addSolid({ x, z, r: s * 0.86, base: y - 3, top: y + s * 0.5 });
    }
    for (let k = 0; k < 9000 && flowers.length < 1500; k++) {
      const x = (R() - 0.5) * 300, z = (R() - 0.5) * 300, y = this.height(x, z), f = fbm(x * 0.05 + 9, z * 0.05 + 70, 2);
      if (y < 2.4 || f < 0.55 || pathDistance(x, z) < 1.6 || steep(x, z) > 0.6) continue;
      flowers.push({ x, y, z, scale: 0.75 + R() * 0.6, turn: R() * 6.28, kind: Math.floor(noise(x * 0.04, z * 0.04) * 3.99) });
    }

    // Vesper Ruins: a broken ring of columns around a dais, an arch, fallen drums
    const [cx, cz] = [-76, 34], y0 = this.height(cx, cz);
    const drum = (x, z, r, h, base = this.height(x, z)) => { blocks.push({ type: 'drum', x, y: base, z, r, h }); this.addSolid({ x, z, r, base, top: base + h }); };
    drum(cx, cz, 5.4, 0.35, y0); drum(cx, cz, 4.2, 0.7, y0); drum(cx, cz, 1, 1.6, y0);
    for (let k = 0; k < 10; k++) {
      const a = k / 10 * Math.PI * 2 + 0.2, x = cx + Math.sin(a) * 11.5, z = cz + Math.cos(a) * 11.5, h = [5.4, 5.4, 2.1, 5.4, 1.1, 3.6, 5.4, 5.4, 1.6, 4.4][k], y = this.height(x, z);
      drum(x, z, 0.85, 0.4, y); blocks.push({ type: 'column', x, y: y + 0.4, z, r: 0.55, h, broken: h < 5 }); this.addSolid({ x, z, r: 0.55, base: y, top: y + 0.4 + h });
      if (h === 5.4) blocks.push({ type: 'cap', x, y: y + 5.8, z, turn: a });
    }
    blocks.push({ type: 'beam', from: [6, 7].map(k => k / 10 * Math.PI * 2 + 0.2), cx, cz, y: y0 + 6.2, r: 11.5 }, { type: 'beam', from: [0, 1].map(k => k / 10 * Math.PI * 2 + 0.2), cx, cz, y: y0 + 6.2, r: 11.5 });
    for (const [dx, dz, t] of [[-4, 15, 0.4], [7, 13, 1.9], [15, -6, 2.6]]) { const x = cx + dx, z = cz + dz, y = this.height(x, z); blocks.push({ type: 'fallen', x, y, z, turn: t, r: 0.55, h: 2.6 }); for (const o of [-0.8, 0, 0.8]) this.addSolid({ x: x + Math.sin(t) * o, z: z + Math.cos(t) * o, r: 0.6, base: y - 1, top: y + 1 }); }
    // Wind shrine on the highest terrace
    const [sx, sz] = [-30, -66], sy = this.height(sx, sz);
    drum(sx, sz, 4.6, 0.4, sy); drum(sx, sz, 3.2, 0.8, sy); drum(sx, sz, 0.7, 2.2, sy);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, x = sx + Math.sin(a) * 6.2, z = sz + Math.cos(a) * 6.2, y = this.height(x, z); blocks.push({ type: 'column', x, y, z, r: 0.42, h: 3.4 }, { type: 'cap', x, y: y + 3.4, z, turn: a, small: true }); this.addSolid({ x, z, r: 0.42, base: y - 1, top: y + 3.8 }); }
    this.shrine = { x: sx, y: sy + 3.6, z: sz };
    this.waystones = WAYSTONES.map(w => { const y = this.height(w.x, w.z); this.addSolid({ x: w.x, z: w.z, r: 0.75, base: y - 1, top: y + 2.4 }); return { ...w, y }; });
  }

  // Twelve lost lights: [x, z, metres above the ground]
  findLights() {
    return [[6, 74, 1.1], [-22, 96, 1.1], [58, 112, 1.2], [24, 2, 17], [60, 34, 5.2], [-76, 34, 3.1], [-96, 48, 14], [-112, -20, 1.2], [-4, -30, 1.2], [-30, -66, 5], [92, -46, 1.3], [120, 14, 1.2]]
      .map(([x, z, up], id) => ({ id, x, z, y: Math.max(0, this.height(x, z)) + up }));
  }

  // Ground colour (rgb) and grass density (a), one texel per metre
  paint() {
    const c = this.ground = new Uint8Array(N * N * 4), put = (o, rgb, a) => { for (let k = 0; k < 3; k++) c[o + k] = clamp(rgb[k]) * 255; c[o + 3] = clamp(a) * 255; };
    const mixc = (a, b, t) => a.map((v, k) => lerp(v, b[k], t));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i - HALF, z = j - HALF, y = this.h[j * N + i], s = Math.hypot(...this.slope(x, z, 1)), n = fbm(x * 0.03 + 11, z * 0.03 + 4, 3), m = noise(x * 0.21, z * 0.21);
      let col = mixc([0.4, 0.58, 0.31], [0.62, 0.71, 0.39], smooth(0.36, 0.66, n));
      col = mixc(col, [0.31, 0.53, 0.4], smooth(0.5, 0.75, fbm(x * 0.022 + 60, z * 0.022 + 8, 3)) * 0.8);
      col = mixc(col, col.map(v => v * 0.88), m);
      const sand = 1 - smooth(1.5, 2.5, y + (m - 0.5)), track = 1 - smooth(1.0, 2.3, pathDistance(x, z) + (m - 0.5) * 1.2), stone = 1 - smooth(12, 14, Math.hypot(x + 76, z - 34) + m * 3);
      col = mixc(col, [0.74, 0.66, 0.53], track * 0.85); col = mixc(col, [0.87, 0.8, 0.63], sand); col = mixc(col, [0.68, 0.68, 0.62], stone * 0.75);
      if (y < 0) col = mixc(col, [0.42, 0.62, 0.56], smooth(0, -4, y));
      put((j * N + i) * 4, col, (1 - sand) * (1 - track) * (1 - stone * 0.93) * (1 - smooth(0.62, 0.95, s)) * lerp(0.55, 1, smooth(0.3, 0.55, n)));
    }
  }
}
