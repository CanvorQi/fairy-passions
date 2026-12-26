// Meshes for the mainland: Saltmere, the White Court, the Storm Gate and the ring around the Still Eye.
import { lerp } from './math.js';
import { Shape } from './scenery.js';
import { Site, furnish, house, pier } from './town.js';
import { BRAZIERS, CAPSTAN, COAST_BENCHES, COAST_BOARD, COAST_CLUTTER, COAST_HOUSES, COAST_LAMPS, COAST_POT, COURT, COURT_TOWERS, COURT_WALLS, DOOR, EYE, GATE_POSTS, GATE_TURN, JETTY, MONOLITHS, SPIRES, TABLETS } from './coast.js';

const { sin, cos, PI } = Math;
const MARBLE = [0.84, 0.86, 0.9], CUT = [0.7, 0.74, 0.82], BLUE = [0.27, 0.36, 0.58], SILVER = [0.72, 0.78, 0.86], DARK = [0.2, 0.2, 0.26], BASALT = [0.34, 0.34, 0.4], BRONZE = [0.5, 0.42, 0.28], COPPER = [0.78, 0.46, 0.3], TIMBER = [0.4, 0.28, 0.2], ICE = [0.55, 0.85, 1], VIOLET = [0.62, 0.42, 1], IRON = [0.24, 0.25, 0.28], ROPE = [0.75, 0.68, 0.52];

// A pointed window with a frame, on the front (or any turned side) of a wall
function lancet(q, x, y, z, w, h, turn = 0) {
  const f = new Site(q.s, ...q.p(x, y, z), q.turn + turn), P = [[-w, -h], [w, -h], [w, h * 0.45], [w * 0.6, h * 0.8], [0, h], [-w * 0.6, h * 0.8], [-w, h * 0.45]];
  for (let k = 1; k < 6; k++) f.tri([...P[0], 0.04], [...P[k], 0.04], [...P[k + 1], 0.04], [0.75, 0.85, 1], 4);
  P.forEach((a, k) => { const b = P[(k + 1) % 7]; f.beam([a[0], a[1], 0.06], [b[0], b[1], 0.06], 0.07, MARBLE, 0); }); f.beam([0, -h, 0.06], [0, h, 0.06], 0.03, CUT, 0);
}
function tower(s, t, y, k) {
  const q = new Site(s, t.x, y, t.z, 0.2 * k, k + 40), { r, h } = t, big = r > 2, cone = r * (big ? 3 : 2.4);
  q.tube([[0, -2, 0, r * 1.12], [0, 0.5, 0, r * 1.1], [0, 0.62, 0, r], [0, h - 0.9, 0, r * 0.95], [0, h - 0.2, 0, r * 1.16], [0, h, 0, r * 1.18]], 16, MARBLE, { kind: 0 });
  for (const v of [0.4, 0.72]) if (big) q.tube([[0, h * v, 0, r * 1.02], [0, h * v + 0.18, 0, r * 1.02]], 16, CUT, { kind: 0, cap: false });
  for (let j = 0; j < 8; j++) { const a = j / 8, b = (j + 1.08) / 8, R = v => r * 1.3 * (1 - Math.min(1, v)) ** 0.88 + 0.03; q.tube([[0, h + a * cone + 0.05, 0, R(a)], [0, h + Math.min(1, b) * cone, 0, R(b)]], 14, BLUE.map(v => v * (0.86 + (j % 2) * 0.16)), { flat: true, cap: j === 7 }); }
  q.tube([[0, h + cone - 0.2, 0, 0.05], [0, h + cone + 1.1, 0, 0.02]], 6, SILVER); q.tube([[0, h + cone + 0.35, 0, 0.02], [0, h + cone + 0.5, 0, 0.13], [0, h + cone + 0.65, 0, 0.02]], 8, SILVER);
  if (r > 1.5) for (let j = 0; j < (big ? 3 : 1); j++) for (const a of [0.4, 1.97, 3.54, 5.1]) lancet(q, sin(a) * r * 0.97, 2.6 + j * h * 0.3, cos(a) * r * 0.97, 0.28, 0.75, a);
}
function court(s, Y) {
  for (const [i, w] of COURT_WALLS.entries()) {
    const y = Y(COURT.x, COURT.z), q = new Site(s, w.x, y, w.z, 0, i + 60), { hx, hz, h } = w, hall = h > 5;
    q.box(0, h / 2 - 0.5, 0, hx, h / 2 + 0.5, hz, MARBLE, 0, 0); q.box(0, 0.25, 0, hx + 0.16, 0.45, hz + 0.16, CUT, 0, 0); q.box(0, h - 0.14, 0, hx + 0.14, 0.16, hz + 0.14, CUT, 0, 0);
    if (!hall) { const long = hx > hz, n = Math.round(Math.max(hx, hz) / 0.8); for (let k = 0; k < n; k++) { const v = ((k + 0.5) / n * 2 - 1) * Math.max(hx, hz); q.box(long ? v : 0, h + 0.3, long ? 0 : v, long ? 0.42 : hx, 0.4, long ? hz : 0.42, MARBLE, 0, 0); } for (const v of [-0.6, 0, 0.6]) q.box(long ? v * hx : 0, h * 0.45, long ? 0 : v * hz, long ? 0.3 : hx + 0.14, h * 0.45, long ? hz + 0.14 : 0.3, CUT, 0, 0); continue; }
    const main = i === 0, along = hx > hz, r = new Site(s, w.x, y, w.z, along ? 0 : PI / 2, i + 70), a = along ? hx : hz, b = along ? hz : hx, rise = b * 0.8; // the ridge follows the longer side
    r.roof(a, b, h, rise, BLUE, { over: 0.5, end: 0.45 }); for (const e of [1, -1]) r.tri([e * a, h, -b * e], [e * a, h + rise, 0], [e * a, h, b * e], MARBLE, 0);
    for (let k = 0; k < (main ? 7 : 4); k++) for (const f of [1, -1]) { const x = lerp(-a + 1.3, a - 1.3, k / (main ? 6 : 3)); if (main && f > 0 && k === 3) continue; lancet(r, x, h * 0.36, f * b, 0.5, 1.2, f > 0 ? 0 : PI); if (main) lancet(r, x, h * 0.74, f * b, 0.42, 0.9, f > 0 ? 0 : PI); }
    for (let k = 0; k <= (main ? 7 : 4); k++) for (const f of [1, -1]) { const x = lerp(-a + 0.4, a - 0.4, k / (main ? 7 : 4)); r.box(x, h * 0.42, f * (b + 0.16), 0.2, h * 0.42, 0.2, CUT, 0, 0); r.tube([[x, h * 0.84, f * (b + 0.16), 0.24], [x, h * 0.84 + 0.7, f * (b + 0.16), 0.01]], 4, CUT, { kind: 0, flat: true }); }
    if (!main) continue;
    // Portal with steps and a round window above it
    for (const [k, d] of [[0, 1.9], [1, 1.45], [2, 1.0]]) r.box(0, 0.1 + k * 0.17, b + d * 0.6, 2.2 - k * 0.25, 0.1, d * 0.6, CUT, 0, 0);
    r.box(0, 2.1, b + 0.12, 1.25, 1.7, 0.12, [0.32, 0.4, 0.56]); r.tri([-1.25, 3.8, b + 0.24], [1.25, 3.8, b + 0.24], [0, 5.1, b + 0.24], [0.32, 0.4, 0.56]); r.box(0, 2.3, b + 0.26, 0.03, 1.9, 0.03, SILVER);
    for (const e of [-1, 1]) { r.tube([[e * 1.6, 0.3, b + 0.5, 0.24], [e * 1.6, 3.7, b + 0.5, 0.2], [e * 1.6, 3.9, b + 0.5, 0.32]], 10, MARBLE, { kind: 0 }); r.beam([e * 1.7, 3.9, b + 0.5], [0, 5.7, b + 0.5], 0.16, MARBLE, 0); r.box(e * 0.35, 2.1, b + 0.28, 0.05, 0.3, 0.03, SILVER); }
    for (let k = 0; k < 20; k++) { const u = k / 20 * 2 * PI, v = (k + 1) / 20 * 2 * PI, c = [0, h * 0.8, b + 0.08], P = (t, R, z = 0) => [c[0] + sin(t) * R, c[1] + cos(t) * R, c[2] + z]; r.tri(P(0, 0), P(v, 1.25), P(u, 1.25), [0.7, 0.86, 1], 4); r.beam(P(u, 1.3, 0.05), P(v, 1.3, 0.05), 0.1, MARBLE, 0); if (k % 4 === 0) r.beam(P(0, 0, 0.04), P(u, 1.25, 0.04), 0.04, MARBLE, 0); }
  }
  COURT_TOWERS.forEach((t, k) => tower(s, t, Y(COURT.x, COURT.z), k));
  // Banners between the gate towers and frozen fir trees in tubs
  const q = new Site(s, COURT.x, Y(COURT.x, COURT.z), COURT.z, 0, 8); q.box(0, 4.7, 14, 4.2, 0.45, 0.6, MARBLE, 0, 0); q.box(0, 5.2, 14, 4.3, 0.12, 0.7, CUT, 0, 0);
  for (const e of [-1, 1]) { for (const f of [1, -1]) q.quad(...[[e * 7.4 - 0.55, 1.4, 14.78], [e * 7.4 + 0.55, 1.4, 14.78], [e * 7.4 + 0.55, 3.7, 14.78], [e * 7.4 - 0.55, 3.7, 14.78]][f > 0 ? 'slice' : 'reverse'](), BLUE); q.tri([e * 7.4 - 0.55, 1.4, 14.78], [e * 7.4, 0.9, 14.78], [e * 7.4 + 0.55, 1.4, 14.78], BLUE); for (let k = 0; k < 6; k++) { const a = k * PI / 3; q.beam([e * 7.4, 2.6, 14.8], [e * 7.4 + sin(a) * 0.36, 2.6 + cos(a) * 0.36, 14.8], 0.03, SILVER); } }
  for (const [x, z] of [[-3.8, -5.6], [3.8, -5.6], [-8.4, 10.5], [8.4, 10.5]]) { q.tube([[x, 0, z, 0.42], [x, 0.6, z, 0.52]], 8, CUT, { kind: 0, flat: true }); for (let k = 0; k < 4; k++) q.tube([[x, 0.7 + k * 0.5, z, 0.62 - k * 0.13], [x, 1.45 + k * 0.5, z, 0.05]], 9, k % 2 ? [0.62, 0.76, 0.84] : [0.8, 0.9, 0.96], { flat: true }); }
}
function gate(s, Y) {
  const [A, D] = GATE_POSTS, y = Y((A.x + D.x) / 2, (A.z + D.z) / 2), q = new Site(s, (A.x + D.x) / 2, y, (A.z + D.z) / 2, GATE_TURN, 91);
  for (const e of [-1, 1]) {
    const x = e * 5.4; q.tube([[x, -2, 0, 2.5], [x, 1.1, 0, 2.45], [x, 1.3, 0, 2.05], [x, 10.6, 0, 1.75], [x, 11.6, 0, 2.2], [x, 12.4, 0, 2.2]], 8, BASALT, { kind: 0, flat: true });
    for (let k = 0; k < 5; k++) q.tube([[x, 2.6 + k * 1.75, 0, 2.05 - k * 0.055], [x, 2.85 + k * 1.75, 0, 2.03 - k * 0.055]], 8, COPPER, { flat: true, cap: false }); q.tube([[x, 12.4, 0, 1.5], [x, 13.6, 0, 1.1], [x, 13.7, 0, 0.3], [x, 17.5, 0, 0.05]], 8, COPPER, { flat: true });
    for (let k = 0; k < 4; k++) q.box(x, 3.6 + k * 1.75, 2.0 - k * 0.05, 0.16, 0.42, 0.05, VIOLET, 0, 2);
    // Leaves of bronze, pushed open from the inside
    const d = new Site(s, ...q.p(e * 3.5, 0, 0.6), GATE_TURN + (e > 0 ? -1.0 : 0.62 + PI * 0)), w = 1.65, m = -e; d.box(m * w, 4.9, 0, w, 4.8, 0.16, BRONZE);
    for (const yy of [0.5, 2.6, 4.9, 7.2, 9.3]) d.box(m * w, yy, 0, w + 0.04, 0.16, 0.24, COPPER); for (const xx of [0.1, 1.9]) d.box(m * w * xx, 4.9, 0, 0.12, 4.8, 0.22, COPPER); for (let k = 0; k < 8; k++) for (const xx of [0.45, 1.5]) d.tube([[m * w * xx, 1.2 + k * 1.1, 0.16, 0.12], [m * w * xx, 1.35 + k * 1.1, 0.24, 0.02]], 6, COPPER);
  }
  q.box(0, 11.4, 0, 7.4, 0.95, 1.5, BASALT, 0, 0); q.box(0, 12.5, 0, 7.8, 0.22, 1.75, COPPER); q.tube([[0, 12.7, 0, 0.9], [0, 14.2, 0, 1.3], [0, 15.6, 0, 0.1]], 6, BASALT, { kind: 0, flat: true });
  for (let k = 0; k < 16; k++) { const a = k / 16 * 2 * PI, b = (k + 1) / 16 * 2 * PI; q.beam([sin(a) * 0.72, 11.4 + cos(a) * 0.72, 1.56], [sin(b) * 0.72, 11.4 + cos(b) * 0.72, 1.56], 0.09, COPPER); } q.box(0, 11.4, 1.54, 0.34, 0.34, 0.05, VIOLET, PI / 4, 2);
  // Broken paving slabs around the arena
  for (let k = 0; k < 26; k++) { const a = k / 26 * 2 * PI, r = 14.2 + (k * 5 % 3) * 0.5, x = 112 + sin(a) * r, z = -50 + cos(a) * r; new Site(s, x, Y(x, z), z, a, k).box(0, 0.04, 0, 0.8, 0.09, 0.45, BASALT.map(v => v * (0.9 + (k * 7 % 5) * 0.07)), 0, 0); }
}
function eye(s, Y) {
  MONOLITHS.forEach((m, k) => { const q = new Site(s, m.x, Y(m.x, m.z), m.z, m.a, k + 20), t = 0.35 * (k % 3 - 1); q.tube([[0, -1, 0, m.r * 1.1], [0, 0.6, 0, m.r], [t * 0.5, m.h * 0.6, -0.15, m.r * 0.86], [t, m.h, -0.35, m.r * 0.55]], 5, BASALT, { kind: 0, flat: true }); for (let j = 0; j < 3; j++) q.box(t * 0.3 * j, 1.5 + j * 0.8, -m.r * 0.92 + j * -0.03, 0.09, 0.22, 0.05, ICE, 0, 2); });
  const q = new Site(s, DOOR.x, Y(DOOR.x, DOOR.z), DOOR.z, 0, 7); // the door in the north: a frame around nothing
  for (const [d, h] of [[2.6, 0.18], [2.1, 0.36], [1.6, 0.54]]) q.box(0, h - 0.2, 0.2, d + 1, 0.2, d * 0.8, BASALT, 0, 0);
  for (const e of [-1, 1]) { q.tube([[e * 2.1, 0, 0, 0.8], [e * 2.05, 6.2, 0, 0.6], [e * 1.7, 7.4, 0, 0.5]], 6, BASALT, { kind: 0, flat: true }); for (let k = 0; k < 6; k++) q.box(e * 1.42, 1.3 + k * 0.85, 0.42, 0.035, 0.2, 0.05, ICE, 0, 2); }
  q.box(0, 7.5, 0, 2.5, 0.55, 0.75, BASALT, 0, 0); q.tube([[0, 8, 0, 1.0], [0, 9.6, 0, 0.05]], 5, BASALT, { kind: 0, flat: true });
  for (const f of [1, -1]) q.quad(...[[-1.5, 0.3, 0], [1.5, 0.3, 0], [1.5, 7, 0], [-1.5, 7, 0]][f > 0 ? 'slice' : 'reverse'](), [0.02, 0.05, 0.09], 2);
}

export function coastMesh(world) {
  const s = new Shape(), Y = (x, z) => world.height(x, z);
  for (const h of COAST_HOUSES) house(s, h, Y(h.x, h.z));
  furnish(s, Y, { board: COAST_BOARD, benches: COAST_BENCHES, pot: COAST_POT, lamps: COAST_LAMPS, clutter: COAST_CLUTTER, stones: TABLETS }); pier(s, JETTY.main);
  { // The mast of a ship that came home without its crew
    const q = new Site(s, CAPSTAN.x, Y(CAPSTAN.x, CAPSTAN.z), CAPSTAN.z, 0.3, 3), r = CAPSTAN.r;
    q.tube([[0, -0.3, 0, r + 0.1], [0, 0.4, 0, r], [0, 0.5, 0, r - 0.1]], 10, [0.7, 0.68, 0.64], { kind: 0, flat: true }); q.tube([[0, 0.4, 0, 0.42], [0, 0.6, 0, 0.36], [0, 11, 0, 0.17]], 12, TIMBER);
    for (const y of [1, 1.12, 1.24, 6.2]) q.tube([[0, y, 0, 0.41 - y * 0.018], [0, y + 0.1, 0, 0.41 - y * 0.018]], 12, ROPE, { cap: false });
    q.tube([[0, 8.0, 0, 0.55], [0, 8.1, 0, 0.75], [0, 8.75, 0, 0.8]], 12, TIMBER.map(v => v * 1.3), { flat: true, cap: false }); q.beam([-3.2, 6.4, 0.2], [3.2, 6.4, 0.2], 0.09, TIMBER);
    for (let k = 0; k < 9; k++) { const x = -2.9 + k * 0.72; q.tube([[x, 6.16, 0.2, 0.17], [x + 0.36, 6.05, 0.2, 0.15]], 6, [0.9, 0.85, 0.72]); } q.beam([0, 6.4, 0], [2.4, 0.5, 2.6], 0.02, ROPE); q.beam([0, 6.4, 0], [-2.4, 0.5, -2.6], 0.02, ROPE);
    for (const f of [1, -1]) { const F = (u, v) => [0.1 + u * 1.7, 10.7 - v * 0.7 + 0.1 * sin(u * 5), 0.15 * sin(u * 6)]; for (let k = 0; k < 6; k++) { const a = [F(k / 6, 0), F((k + 1) / 6, 0), F((k + 1) / 6, 1 - k / 9), F(k / 6, 1 - Math.max(0, k - 1) / 9)]; q.quad(...(f > 0 ? a.reverse() : a), k % 2 ? [0.9, 0.86, 0.76] : [0.5, 0.3, 0.4]); } }
  }
  for (const [x, z] of [[-1.5, 127.5], [18, 126]]) { // nets drying on racks
    const q = new Site(s, x, Y(x, z), z, x > 5 ? -0.5 : 0.4, 9); for (const e of [-1.6, 1.6]) q.box(e, 0.95, 0, 0.06, 1.1, 0.06, TIMBER); q.beam([-1.8, 1.95, 0], [1.8, 1.95, 0], 0.05, TIMBER);
    for (let k = 0; k <= 12; k++) { const u = -1.5 + k * 0.25; q.beam([u, 1.95, 0], [u * 0.94, 0.55 + 0.3 * (k % 3) * 0.3, 0.25], 0.012, ROPE); } for (let k = 1; k < 6; k++) q.beam([-1.5, 1.95 - k * 0.24, k * 0.04], [1.5, 1.95 - k * 0.24, k * 0.04], 0.012, ROPE); for (let k = 0; k < 5; k++) q.tube([[-1.2 + k * 0.6, 0.62, 0.26, 0.02], [-1.2 + k * 0.6, 0.7, 0.26, 0.08], [-1.2 + k * 0.6, 0.78, 0.26, 0.02]], 7, [0.76, 0.4, 0.26]);
  }
  court(s, Y); gate(s, Y); eye(s, Y);
  for (const b of BRAZIERS) { const q = new Site(s, b.x, Y(b.x, b.z), b.z, b.id, 5); q.tube([[0, -0.4, 0, 0.7], [0, 0.35, 0, 0.55], [0, 0.45, 0, 0.3], [0, 0.95, 0, 0.26], [0, 1.05, 0, 0.5]], 8, CUT, { kind: 0, flat: true }); q.tube([[0, 1.0, 0, 0.42], [0, 1.2, 0, 0.62], [0, 1.45, 0, 0.72], [0, 1.4, 0, 0.6], [0, 1.25, 0, 0.5]], 12, IRON); for (let k = 0; k < 7; k++) q.beam([sin(k * 2.4) * 0.45, 1.3, cos(k * 2.4) * 0.45], [-sin(k * 2.4) * 0.2, 1.55, -cos(k * 2.4) * 0.2], 0.06, DARK); }
  for (const b of SPIRES) { const q = new Site(s, b.x, Y(b.x, b.z), b.z, b.id * 2, 5); q.tube([[0, -0.4, 0, 0.8], [0, 0.4, 0, 0.7], [0, 0.55, 0, 0.45]], 6, BASALT, { kind: 0, flat: true }); q.tube([[0, 0.5, 0, 0.2], [0, 5.6, 0, 0.1], [0, 6.8, 0, 0.02]], 8, COPPER); for (let k = 0; k < 6; k++) q.tube([[0, 2.2 + k * 0.42, 0, 0.36 - k * 0.03], [0, 2.32 + k * 0.42, 0, 0.36 - k * 0.03]], 12, k % 2 ? BRONZE : COPPER); q.beam([-0.55, 1.25, 0], [0.55, 1.25, 0], 0.06, IRON); for (const e of [-1, 1]) q.tube([[e * 0.55, 1.15, 0, 0.09], [e * 0.55, 1.35, 0, 0.09]], 8, TIMBER); }
  return s.v;
}
