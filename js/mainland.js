// The coast of Caldmere across the strait: autumn woods in the south, winter in the west, thunder in the east.
import { clamp, lerp, rng, smooth } from './math.js';
import { HALF, N, World, fbm, mesa, noise, pathDistance } from './world.js';
import { BRAZIERS, CAPSTAN, COAST_BENCHES, COAST_BOARD, COAST_CAMPS, COAST_CHESTS, COAST_CLUTTER, COAST_HERBS, COAST_HOUSES, COAST_LAMPS, COAST_PATHS, COAST_POT, COAST_WAYSTONES, COURT, COURT_TOWERS, COURT_WALLS, DOOR, EYE, GATE, GATE_POSTS, HARBOUR, JETTY, MERE, MONOLITHS, SPIRES, TABLETS } from './coast.js';

const near = (x, z, o) => Math.hypot(x - o.x, z - o.z);
export const START = { x: 8, z: 129, yaw: Math.PI };
export const snowAt = (x, z) => Math.max(smooth(18, -22, z * 0.8 + x * 0.55 + (fbm(x * 0.03 + 7, z * 0.03, 3) - 0.5) * 46), 1 - smooth(27, 36, near(x, z, MERE)));
export const stormAt = (x, z) => 1 - smooth(42, 84, near(x, z, GATE));

function shape(x, z) {
  const far = Math.hypot(x, z), edge = far + (fbm(x * 0.018 + 31, z * 0.018 + 12, 3) - 0.5) * 56, land = 1 - smooth(126, 168, edge);
  let h = lerp(-11, 3.4 + fbm(x * 0.016 + 90, z * 0.016) * 9, land) + (fbm(x * 0.09, z * 0.09, 2) - 0.5) * land;
  h += mesa(x, z, COURT.x, COURT.z, 36, 15, 6, 0.24, 0.34, 46) * land;
  h += mesa(x, z, GATE.x, GATE.z, 28, 13, 5, -1.02, 0.36, 40);
  h += mesa(x, z, 56, 34, 7, 24, 4, 0, 0, 0); h += mesa(x, z, -120, 34, 9, 10, 4, 1.6, 0.5, 22) * land; h += mesa(x, z, 40, -48, 15, 9, 5, 2.6, 0.5, 30);
  // The wall of the north, with the bowl of the Still Eye in front of it
  h += smooth(116, 146, far) * smooth(10, -70, z) * (1 - smooth(156, 174, far)) * (24 + 22 * fbm(x * 0.04, z * 0.04 + 50, 3));
  const d = near(x, z, EYE), way = Math.abs(Math.atan2(x - EYE.x, z - EYE.z));
  h += 17 * smooth(20, 27, d) * (1 - smooth(32, 46, d)) * smooth(0.24, 0.55, way);
  const pool = Math.hypot(x + 96, (z - 78) * 1.2) + (fbm(x * 0.06, z * 0.06 + 20, 2) - 0.5) * 8; h = lerp(-2.4, h, smooth(8, 18, pool)); // a warm pool in the west
  const flat = (o, r, y, k = 1.7) => { h = lerp(y, h, smooth(r, r * k, near(x, z, o))); };
  flat(HARBOUR, 24, 5, 1.5); flat({ x: 8, z: 126 }, 5, 3); flat(MERE, MERE.r + 1, MERE.y); flat(COURT, 21, COURT.y, 1.35); flat(GATE, 22.5, GATE.y, 1.2); flat(EYE, EYE.r, EYE.y, 1.3);
  return h;
}

export class Mainland extends World {
  shape(x, z) { return shape(x, z); }
  setting() {
    Object.assign(this, {
      id: 'main', name: 'Caldmere', shoreName: 'Caldmere', start: START, camps: COAST_CAMPS, square: [HARBOUR.x, HARBOUR.z], white: 1,
      updrafts: [[48, 44, 4, 38], [-12, -2, 4, 30], [102, -20, 4, 34], [-46, -44, 4, 40]].map(([x, z, r, top]) => ({ x, z, r, top })),
      regions: [{ name: HARBOUR.name, x: HARBOUR.x, z: HARBOUR.z, r: 27 }, { name: 'The Glass Mere', x: MERE.x, z: MERE.z, r: 33 }, { name: 'The White Court', x: COURT.x, z: COURT.z, r: 34 }, { name: 'The Storm Gate', x: GATE.x, z: GATE.z, r: 32 }, { name: 'The Still Eye', x: EYE.x, z: EYE.z, r: 28 }, { name: 'The Old Anvil', x: 56, z: 34, r: 17 }, { name: 'The Warm Pool', x: -96, z: 78, r: 20 }, { name: 'The Rowan March', x: 0, z: 58, r: 40 }],
      areas: [['Saltmere', 8, 82], ['The Glass Mere', -58, 24], ['The White Court', -78, -92], ['The Storm Gate', 112, -74], ['The Still Eye', 12, -146], ['The Old Anvil', 66, 50], ['The Rowan March', -10, 70]],
      tints: { oak: [[0.86, 0.4, 0.15], [0.96, 0.7, 0.24]], pine: [[0.2, 0.4, 0.36], [0.28, 0.48, 0.4]], frost: [[0.72, 0.83, 0.9], [0.92, 0.97, 1.0]], blossom: [[0.8, 0.2, 0.16], [0.92, 0.34, 0.18]] },
      seals: [], shrine: null,
    });
  }
  climate(x, z) { return { snow: snowAt(x, z), storm: stormAt(x, z) }; }
  findLights() { return []; }

  place() {
    const R = rng(20261227), trees = this.trees = [], rocks = this.rocks = [], flowers = this.flowers = []; this.blocks = [];
    const steep = (x, z) => Math.hypot(...this.slope(x, z, 1.2)), sites = [[HARBOUR, 27], [MERE, 25], [COURT, 22], [GATE, 19], [EYE, 21], [{ x: 8, z: 134 }, 9]], built = (x, z, d = 0) => sites.some(([o, r]) => near(x, z, o) < r + d);
    const clear = (x, z, d) => pathDistance(x, z, COAST_PATHS) > d && !built(x, z, 1) && [...COAST_WAYSTONES, ...BRAZIERS, ...SPIRES, ...TABLETS].every(w => near(x, z, w) > 4.5) && COAST_CAMPS.every(c => Math.hypot(x - c[0], z - c[1]) > 5) && COAST_CHESTS.every(c => near(x, z, c) > 3);
    const tree = (x, z, kind, scale) => { const y = this.height(x, z); trees.push({ x, y: y - 0.15, z, scale, turn: R() * 6.28, kind, tint: R() }); this.addSolid({ x, z, r: (kind === 'pine' || kind === 'frost' ? 0.28 : 0.36) * scale, base: y - 2, top: y + 5 * scale }); };
    for (let k = 0; k < 7000 && trees.length < 340; k++) {
      const x = (R() - 0.5) * 330, z = (R() - 0.5) * 330, y = this.height(x, z), wood = fbm(x * 0.022 + 12, z * 0.022 + 77, 3), s = snowAt(x, z), t = stormAt(x, z);
      if (y < 2.6 || y > 34 || steep(x, z) > 0.55 || !clear(x, z, 4.2) || R() > smooth(0.42, 0.6, wood) + 0.05 || R() < t * 0.8) continue;
      if (trees.some(o => near(x, z, o) < 4.4)) continue;
      tree(x, z, s > 0.6 ? 'frost' : s > 0.25 || t > 0.3 ? 'pine' : R() < 0.16 ? 'blossom' : 'oak', 0.85 + R() * 0.6);
    }
    for (let k = 0; k < 2600 && rocks.length < 210; k++) {
      const x = (R() - 0.5) * 340, z = (R() - 0.5) * 340, y = this.height(x, z), big = R() < 0.25;
      if (y < -1.5 || !clear(x, z, 3) || steep(x, z) > 1 || R() > (y < 1.6 || steep(x, z) > 0.4 || stormAt(x, z) > 0.5 ? 0.7 : 0.18)) continue;
      const s = big ? 1 + R() * 1.7 : 0.25 + R() * 0.5;
      rocks.push({ x, y: y - s * 0.25, z, scale: s, turn: R() * 6.28, tint: R(), kind: Math.floor(R() * 3) });
      if (big) this.addSolid({ x, z, r: s * 0.86, base: y - 3, top: y + s * 0.5 });
    }
    for (let k = 0; k < 7000 && flowers.length < 900; k++) {
      const x = (R() - 0.5) * 300, z = (R() - 0.5) * 300, y = this.height(x, z);
      if (y < 2.4 || fbm(x * 0.05 + 9, z * 0.05 + 70, 2) < 0.5 || snowAt(x, z) > 0.2 || stormAt(x, z) > 0.4 || !clear(x, z, 1.6) || steep(x, z) > 0.6) continue;
      flowers.push({ x, y, z, scale: 0.75 + R() * 0.6, turn: R() * 6.28, kind: Math.floor(noise(x * 0.04, z * 0.04) * 3.99) });
    }
    this.waystones = COAST_WAYSTONES.map(w => { const y = this.height(w.x, w.z); this.addSolid({ x: w.x, z: w.z, r: 0.75, base: y - 1, top: y + 2.4 }); return { ...w, y }; });
    this.settle(); this.herbs = this.sow();
  }

  settle() {
    const y = (x, z) => this.height(x, z), box = (x, z, hx, hz, turn, tall, rise = 0) => { const b = y(x, z); this.addSolid({ x, z, hx, hz, turn, rise, r: Math.hypot(hx, hz), base: b - 1, top: b + tall }); }, post = (x, z, r, tall) => { const b = y(x, z); this.addSolid({ x, z, r, base: b - 1, top: b + tall }); };
    for (const h of COAST_HOUSES) box(h.x, h.z, h.hx, h.hz, h.turn, h.h, h.rise);
    for (const w of COURT_WALLS) box(w.x, w.z, w.hx, w.hz, 0, w.h, w.h > 5 ? Math.min(w.hx, w.hz) * 0.8 : 0); for (const t of COURT_TOWERS) post(t.x, t.z, t.r, t.h);
    for (const p of GATE_POSTS) post(p.x, p.z, p.r, p.h); for (const m of MONOLITHS) post(m.x, m.z, m.r, m.h); for (const s of [-1, 1]) post(DOOR.x + s * 2.1, DOOR.z, 0.8, 7);
    post(CAPSTAN.x, CAPSTAN.z, CAPSTAN.r, 0.5); post(CAPSTAN.x, CAPSTAN.z, 0.45, 1.3); post(COAST_POT.x, COAST_POT.z, 0.62, 0.9); box(COAST_BOARD.x, COAST_BOARD.z, 1.05, 0.16, COAST_BOARD.turn, 2.1);
    for (const b of COAST_BENCHES) box(b.x, b.z, 0.85, 0.24, b.turn, 0.48); for (const l of COAST_LAMPS) post(l.x, l.z, 0.16, 3);
    for (const b of BRAZIERS) post(b.x, b.z, 0.55, 1.5); for (const s of SPIRES) post(s.x, s.z, 0.6, 6); for (const t of TABLETS) post(t.x, t.z, 0.5, 1.7);
    for (const c of COAST_CLUTTER) if (c.kind === 'cart' || c.kind === 'planter') box(c.x, c.z, c.kind === 'cart' ? 1.1 : 0.75, c.kind === 'cart' ? 0.62 : 0.26, c.turn, c.kind === 'cart' ? 0.95 : 0.5); else post(c.x, c.z, c.kind === 'sacks' ? 0.5 : 0.42, c.kind === 'sacks' ? 0.6 : 0.85);
    this.pier(JETTY.main);
    this.chests = COAST_CHESTS.map(c => ({ ...c, y: this.floor(c.x, c.z, 99), turn: c.id * 1.7 }));
  }

  sow() {
    const R = rng(815), out = [], any = r => [(R() - 0.5) * r, (R() - 0.5) * r], fits = {
      frostcap: () => { const p = any(290), y = this.height(...p); return snowAt(...p) > 0.6 && y > 3 && y < 30 && p; },
      amberberry: () => { const p = any(260), y = this.height(...p); return snowAt(...p) < 0.2 && stormAt(...p) < 0.4 && y > 3 && y < 14 && p; },
      windbell: () => { const p = any(280), y = this.height(...p); return y > 12 && y < 34 && p; },
      ore: () => { const p = any(290), s = Math.hypot(...this.slope(...p, 2.5)), y = this.height(...p); return y > 1.5 && y < 32 && s > 0.4 && s < 1.6 && p; },
    };
    for (const kind in COAST_HERBS) for (let k = 0, n = 0; k < 12000 && n < COAST_HERBS[kind]; k++) {
      const p = fits[kind](); if (!p) continue;
      const [x, z] = p, y = this.height(x, z);
      if (Math.hypot(...this.slope(x, z, 0.6)) > 0.8 || pathDistance(x, z, COAST_PATHS) < 2 || near(x, z, HARBOUR) < 27 || near(x, z, COURT) < 21 || near(x, z, EYE) < 22 || out.some(o => near(x, z, o) < 5) || this.near(x, z).some(s => this.over(s, x, z, 0.35))) continue;
      out.push({ id: `m-${kind}${n++}`, kind, x, y, z, turn: R() * 6.28, scale: 0.9 + R() * 0.3 });
    }
    return out;
  }

  paint() {
    const c = this.ground = new Uint8Array(N * N * 4), mixc = (a, b, t) => a.map((v, k) => lerp(v, b[k], t));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i - HALF, z = j - HALF, o = j * N + i, y = this.h[o], s = Math.hypot(...this.slope(x, z, 1)), n = fbm(x * 0.03 + 11, z * 0.03 + 4, 3), m = noise(x * 0.21, z * 0.21), snow = snowAt(x, z), storm = stormAt(x, z), path = pathDistance(x, z, COAST_PATHS), ice = 1 - smooth(MERE.r - 1.5, MERE.r + 1, near(x, z, MERE) + (m - 0.5) * 3);
      let col = mixc([0.58, 0.5, 0.26], [0.78, 0.62, 0.32], smooth(0.36, 0.66, n)); // autumn grass
      col = mixc(col, [0.62, 0.34, 0.2], smooth(0.5, 0.72, fbm(x * 0.022 + 12, z * 0.022 + 77, 3)) * 0.6);
      col = mixc(col, mixc([0.3, 0.4, 0.36], [0.4, 0.46, 0.42], n), storm); col = mixc(col, col.map(v => v * 0.86), m);
      const sand = 1 - smooth(1.5, 2.5, y + (m - 0.5)), track = 1 - smooth(1.0, 2.3, path + (m - 0.5) * 1.2), paved = 1 - smooth(11.2, 12.4, near(x, z, HARBOUR) + m * 1.6), court = 1 - smooth(18, 21, near(x, z, COURT) + m * 2), slab = Math.max(1 - smooth(13, 15, near(x, z, GATE) + m * 3), (1 - smooth(14, 17, near(x, z, EYE) + m * 3)));
      col = mixc(col, [0.62, 0.53, 0.42], track * 0.85);
      col = mixc(col, mixc([0.77, 0.82, 0.9], [0.68, 0.77, 0.89], n), snow * (1 - track * 0.35)); col = mixc(col, mixc([0.45, 0.67, 0.8], [0.62, 0.8, 0.89], smooth(0.45, 0.6, noise(x * 0.16 + 3, z * 0.4))), ice);
      col = mixc(col, [0.78, 0.74, 0.62], sand); col = mixc(col, [0.68, 0.68, 0.62], paved * 0.75); col = mixc(col, [0.76, 0.8, 0.87], court * 0.7); col = mixc(col, [0.42, 0.43, 0.5], slab * 0.8);
      if (y < 0) col = mixc(col, [0.36, 0.52, 0.54], smooth(0, -4, y));
      for (let k = 0; k < 3; k++) c[o * 4 + k] = clamp(col[k]) * 255;
      c[o * 4 + 3] = clamp((1 - sand) * (1 - track) * (1 - paved) * (1 - court) * (1 - slab) * (1 - smooth(0.15, 0.6, snow)) * (1 - ice) * (1 - smooth(0.62, 0.95, s)) * lerp(0.55, 1, smooth(0.3, 0.55, n))) * 255;
    }
  }
}
