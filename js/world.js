// Aurel Isle: terrain, places and everything standing on it. No drawing here, so it can be tested in Node.
import { clamp, lerp, rng, smooth } from './math.js';
import { BENCHES, BOARD, CHESTS, CLUTTER, FENCES, FORGE, FOUNTAIN, HERBS, HOUSES, LAMPS, LANES, MILL, POT, SEALS, STONES, TOWN, TOWN_LAMPS, at as inTown } from './places.js';
import { JETTY } from './coast.js';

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
export function pathDistance(x, z, paths = PATHS) {
  let d = 1e9;
  for (const p of paths) for (let i = 1; i < p.length; i++) d = Math.min(d, segment(x, z, p[i - 1], p[i]));
  return d;
}

// Flat-topped rock with cliffs all around, except for a walkable slope on one side
export function mesa(x, z, cx, cz, r, h, cliff, rampAngle, rampWidth, rampLength) {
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
  flat(-76, 34, 17, 7.2); flat(TOWN.x, TOWN.z, TOWN.r + 1, 7); flat(MILL.x, MILL.z, 6, 7); flat(START.x, START.z, 7, 6.4);
  return h;
}

const UPDRAFTS = [[24, 2, 4, 30], [80, -30, 4.5, 50], [-46, -18, 4, 36], [-96, 48, 4, 26]].map(([x, z, r, top]) => ({ x, z, r, top }));
export const WAYSTONES = [
  { id: 'meadow', name: 'Lighthouse Meadow', x: -4, z: 90 },
  { id: 'town', name: TOWN.name, x: inTown(5.5, -4.2)[0], z: inTown(5.5, -4.2)[1] },
  { id: 'ruins', name: 'Vesper Ruins', x: -66, z: 40 },
  { id: 'shrine', name: 'Windrest Heights', x: 2, z: -50 },
];
const REGIONS = [
  { name: TOWN.name, x: TOWN.x, z: TOWN.z, r: 27 },
  { name: 'Vesper Ruins', x: -76, z: 34, r: 30 }, { name: 'Mirror Lake', x: 60, z: 34, r: 34 }, { name: 'The Lone Needle', x: 92, z: -46, r: 24 },
  { name: 'Windrest Heights', x: -20, z: -54, r: 48 }, { name: 'Lighthouse Meadow', x: 4, z: 92, r: 38 },
];
const AREAS = [['Vesper Ruins', -84, 58], [TOWN.name, TOWN.x, TOWN.z + 33], ['Mirror Lake', 60, 36], ['The Lone Needle', 100, -66], ['Windrest Heights', -30, -92], ['Lighthouse Meadow', 6, 112]]; // names on the map
const built = (x, z, d = 0) => Math.hypot(x - TOWN.x, z - TOWN.z) < TOWN.r + 2 + d || Math.hypot(x - MILL.x, z - MILL.z) < 7 + d || pathDistance(x, z, LANES) < 2.4 + d; // where nothing grows wild

export class World {
  // ready: { h, ground } worked out before, in a worker
  constructor(ready = {}) {
    this.setting();
    const h = this.h = ready.h || new Float32Array(N * N);
    if (!ready.h) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = this.shape(i - HALF, j - HALF);
    this.solids = []; this.cells = new Map();
    this.place();
    this.lights = this.findLights();
    if (ready.ground) this.ground = ready.ground; else this.paint();
  }

  // What differs from land to land; the mainland has its own (mainland.js)
  shape(x, z) { return shape(x, z); }
  setting() { Object.assign(this, { id: 'isle', name: 'Aurel Isle', shoreName: 'Amber Shore', start: START, updrafts: UPDRAFTS, regions: REGIONS, areas: AREAS, square: [TOWN.x, TOWN.z], white: 0 }); }
  climate() { return { snow: 0, storm: 0 }; }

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

  // Things are round, or boxes with a gabled roof: hx, hz half sizes, turn, rise of the ridge along x
  over(s, x, z, pad = 0) {
    if (!s.hx) return Math.hypot(x - s.x, z - s.z) < s.r + pad;
    const [a, b] = this.local(s, x, z); return Math.abs(a) < s.hx + pad && Math.abs(b) < s.hz + pad;
  }
  local(s, x, z) { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.turn), n = Math.sin(s.turn); return [dx * c - dz * n, dx * n + dz * c]; }
  crest(s, x, z) { return s.rise ? s.top + s.rise * clamp(1 - Math.abs(this.local(s, x, z)[1]) / s.hz) : s.top; }
  // Highest thing to stand on at or below y
  floor(x, z, y) {
    let g = this.height(x, z);
    for (const s of this.near(x, z)) if (s.top <= y + 0.45 && s.top + (s.rise || 0) > g && this.over(s, x, z)) { const t = this.crest(s, x, z); if (t <= y + 0.45 && t > g) g = t; }
    return g;
  }
  // Pushes a standing body of radius r out of solid things
  push(p, r, tall = 1.6) {
    for (const s of this.near(p.x, p.z)) {
      if (s.top + (s.rise || 0) <= p.y + 0.45 || s.base >= p.y + tall) continue;
      if (s.hx) {
        const [a, b] = this.local(s, p.x, p.z), ex = s.hx + r - Math.abs(a), ez = s.hz + r - Math.abs(b);
        if (ex <= 0 || ez <= 0 || this.crest(s, p.x, p.z) <= p.y + 0.45) continue;
        const u = ex < ez ? Math.sign(a) * (s.hx + r) || s.hx + r : a, v = ex < ez ? b : Math.sign(b) * (s.hz + r) || s.hz + r, c = Math.cos(s.turn), n = Math.sin(s.turn);
        p.x = s.x + u * c + v * n; p.z = s.z - u * n + v * c; continue;
      }
      const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), m = s.r + r;
      if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = s.x + (k ? dx * k : m); p.z = s.z + dz * k; }
    }
  }
  inside(x, y, z, pad) { return this.near(x, z).some(s => y < s.top + (s.rise || 0) + pad && y > s.base && this.over(s, x, z, pad) && y < this.crest(s, x, z) + pad); }
  draft(x, y, z) { return this.updrafts.find(u => Math.hypot(x - u.x, z - u.z) < u.r && y < this.height(u.x, u.z) + u.top); }
  region(x, z) { return this.regions.find(r => Math.hypot(x - r.x, z - r.z) < r.r)?.name || (this.height(x, z) < 1.2 ? this.shoreName : this.name); }

  place() {
    const R = rng(20261226), trees = this.trees = [], rocks = this.rocks = [], flowers = this.flowers = [], blocks = this.blocks = [];
    const steep = (x, z) => Math.hypot(...this.slope(x, z, 1.2));
    const clear = (x, z, d) => pathDistance(x, z) > d && Math.hypot(x - START.x, z - START.z) > 9 && Math.hypot(x + 76, z - 34) > 20 && Math.hypot(x + 30, z + 66) > 11 && WAYSTONES.every(w => Math.hypot(x - w.x, z - w.z) > 6);
    const tree = (x, z, kind, scale) => {
      const y = this.height(x, z), t = { x, y: y - 0.15, z, scale, turn: R() * 6.28, kind, tint: R() };
      if (built(x, z, 1.5)) return;
      trees.push(t);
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
      const o = { x, y: y - s * 0.25, z, scale: s, turn: R() * 6.28, tint: R(), kind: Math.floor(R() * 3) };
      if (built(x, z, s)) continue;
      rocks.push(o);
      if (big) this.addSolid({ x, z, r: s * 0.86, base: y - 3, top: y + s * 0.5 });
    }
    for (let k = 0; k < 9000 && flowers.length < 1500; k++) {
      const x = (R() - 0.5) * 300, z = (R() - 0.5) * 300, y = this.height(x, z), f = fbm(x * 0.05 + 9, z * 0.05 + 70, 2);
      if (y < 2.4 || f < 0.55 || pathDistance(x, z) < 1.6 || steep(x, z) > 0.6 || built(x, z, -1.4)) continue;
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
    this.settle(); this.herbs = this.sow();
  }

  // Weathervale and the things people left around the island
  settle() {
    const y = (x, z) => this.height(x, z), box = (x, z, hx, hz, turn, tall, rise = 0) => { const b = y(x, z); this.addSolid({ x, z, hx, hz, turn, rise, r: Math.hypot(hx, hz), base: b - 1, top: b + tall }); return b; }, post = (x, z, r, tall) => { const b = y(x, z); this.addSolid({ x, z, r, base: b - 1, top: b + tall }); return b; };
    for (const h of HOUSES) box(h.x, h.z, h.hx, h.hz, h.turn, h.h, h.rise);
    post(MILL.x, MILL.z, MILL.r, MILL.h + 2.6); post(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r, 0.62); post(FOUNTAIN.x, FOUNTAIN.z, 0.4, 2.2); post(POT.x, POT.z, 0.62, 0.9); post(FORGE.x, FORGE.z, 0.7, 1);
    box(BOARD.x, BOARD.z, 1.05, 0.16, BOARD.turn, 2.1); for (const b of BENCHES) box(b.x, b.z, 0.85, 0.24, b.turn, 0.48);
    for (const l of [...TOWN_LAMPS, ...LAMPS]) post(l.x, l.z, 0.16, 3);
    for (const c of CLUTTER) if (c.kind === 'cart' || c.kind === 'planter') box(c.x, c.z, c.kind === 'cart' ? 1.1 : 0.75, c.kind === 'cart' ? 0.62 : 0.26, c.turn, c.kind === 'cart' ? 0.95 : 0.5); else post(c.x, c.z, c.kind === 'sacks' ? 0.5 : 0.42, c.kind === 'sacks' ? 0.6 : 0.85);
    for (const f of FENCES) for (let i = 1; i < f.length; i++) { const [a, b] = [f[i - 1], f[i]]; box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, 0.08, Math.atan2(a[1] - b[1], b[0] - a[0]), 1); }
    for (const s of SEALS) post(s.x, s.z, 0.5, 1.7); for (const s of STONES) post(s.x, s.z, 0.5, 1.7);
    this.pier(JETTY.isle);
    this.chests = CHESTS.map(c => ({ ...c, y: y(c.x, c.z), turn: c.id * 1.7 }));
    this.seals = SEALS.map(s => ({ ...s, y: y(s.x, s.z), r: 0.5, tall: 1.9 }));
  }
  // A landing stage and the boat beside it
  pier({ x, z0, z1, side }) {
    this.addSolid({ x, z: (z0 + z1) / 2, hx: 1.25, hz: (z1 - z0) / 2, turn: 0, rise: 0, r: Math.hypot(1.25, (z1 - z0) / 2), base: -12, top: 0.95 });
    this.addSolid({ x: x + side * 2.7, z: z1 - 4, hx: 1, hz: 2.9, turn: 0, rise: 0, r: 3.1, base: -2, top: 0.62 });
  }
  // Plants and ore worth picking: each kind where it would grow
  sow() {
    const R = rng(4711), out = [], fits = {
      sunroot: () => { const t = this.trees[Math.floor(R() * this.trees.length)], a = R() * 6.28, d = 0.9 + R() * 0.8; return t.kind !== 'pine' && [t.x + Math.sin(a) * d, t.z + Math.cos(a) * d]; },
      lakemint: () => { const wild = R() < 0.35, a = R() * 6.28, d = 12 + R() * 26, x = wild ? (R() - 0.5) * 300 : 60 + Math.sin(a) * d, z = wild ? (R() - 0.5) * 300 : 34 + Math.cos(a) * d, y = this.height(x, z); return y > 0.3 && y < 3.4 && [x, z]; },
      amberberry: () => { const x = (R() - 0.5) * 260, z = (R() - 0.5) * 260, y = this.height(x, z); return y > 3 && y < 11 && [x, z]; },
      windbell: () => { const x = (R() - 0.5) * 260, z = (R() - 0.5) * 260; return this.height(x, z) > 14 && [x, z]; },
      ore: () => { const x = (R() - 0.5) * 290, z = (R() - 0.5) * 290, s = Math.hypot(...this.slope(x, z, 2.5)); return this.height(x, z) > 1.5 && s > 0.45 && s < 1.6 && [x, z]; },
    };
    for (const kind in HERBS) for (let k = 0, n = 0; k < 9000 && n < HERBS[kind]; k++) {
      const p = fits[kind](); if (!p) continue;
      const [x, z] = p, y = this.height(x, z);
      if (Math.hypot(...this.slope(x, z, 0.6)) > 0.8 || built(x, z) || pathDistance(x, z) < 2 || out.some(o => Math.hypot(o.x - x, o.z - z) < 5) || this.near(x, z).some(s => this.over(s, x, z, 0.35))) continue;
      out.push({ id: `${kind}${n++}`, kind, x, y, z, turn: R() * 6.28, scale: 0.9 + R() * 0.3 });
    }
    return out;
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
      const sand = 1 - smooth(1.5, 2.5, y + (m - 0.5)), track = 1 - smooth(1.0, 2.3, Math.min(pathDistance(x, z), pathDistance(x, z, LANES)) + (m - 0.5) * 1.2), paved = 1 - smooth(11.2, 12.4, Math.hypot(x - TOWN.x, z - TOWN.z) + m * 1.6), stone = Math.max(1 - smooth(12, 14, Math.hypot(x + 76, z - 34) + m * 3), paved);
      col = mixc(col, [0.74, 0.66, 0.53], track * 0.85); col = mixc(col, [0.87, 0.8, 0.63], sand); col = mixc(col, [0.68, 0.68, 0.62], stone * 0.75);
      if (y < 0) col = mixc(col, [0.42, 0.62, 0.56], smooth(0, -4, y));
      put((j * N + i) * 4, col, (1 - sand) * (1 - track) * (1 - Math.max(stone * 0.93, paved)) * lerp(1, 0.55, 1 - smooth(20, 27, Math.hypot(x - TOWN.x, z - TOWN.z))) * (1 - smooth(0.62, 0.95, s)) * lerp(0.55, 1, smooth(0.3, 0.55, n)));
    }
  }
}
