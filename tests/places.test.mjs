import test from 'node:test';
import assert from 'node:assert/strict';
import { START, World } from '../js/world.js';
import { Player } from '../js/player.js';
import { CAMPS } from '../js/combat.js';
import { CAST, IDS } from '../js/cast.js';
import { FOLK } from '../js/folk.js';
import { GEARS, HENS, HERBS, HOUSES, LAMPS, LETTERS, SEALS, STONES, TOWN, TOWN_LAMPS, WISPS } from '../js/places.js';

const world = new World(), DT = 1 / 60;
// Dry, not steep, and nobody has to stand inside something to reach it
const reachable = (name, x, z, reach = 2) => {
  assert.ok(world.height(x, z) > 0.3, `${name} is under water at ${x}, ${z}`);
  const free = Array.from({ length: 24 }, (_, k) => { const a = k / 24 * 6.283, p = { x: x + Math.sin(a) * reach * 0.8, z: z + Math.cos(a) * reach * 0.8 }; p.y = world.height(p.x, p.z); return Math.hypot(...world.slope(p.x, p.z)) < 0.95 && !world.near(p.x, p.z).some(s => s.top > p.y + 0.45 && world.over(s, p.x, p.z, 0.28)); }).filter(Boolean).length;
  assert.ok(free >= 8, `${name} at ${x}, ${z}: only ${free} of 24 places around it are free`);
};
const clear = (name, x, z, r) => { const p = { x, z, y: world.height(x, z) }; world.push(p, r); assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-6, `${name} stands inside something at ${x}, ${z}`); };

test('chests, plants, lamps, stones and lost things can be reached', () => {
  for (const c of world.chests) { reachable(`chest ${c.id}`, c.x, c.z); clear(`chest ${c.id}`, c.x, c.z, 0.45); if (c.camp != null) assert.ok(Math.hypot(CAMPS[c.camp][0] - c.x, CAMPS[c.camp][1] - c.z) < 9, `chest ${c.id} is far from its camp`); }
  for (const [n, list] of Object.entries({ LAMPS, STONES, SEALS, HENS, TOWN_LAMPS })) for (const o of list) reachable(`${n} ${o.id}`, o.x, o.z);
  for (const [n, list] of Object.entries({ GEARS, HENS })) for (const o of list) { reachable(`${n} ${o.id}`, o.x, o.z); clear(`${n} ${o.id}`, o.x, o.z, 0.3); }
  for (const w of WISPS) for (const [x, z] of w.way) assert.ok(world.height(x, z) > 0.8, `wisp ${w.id} at ${x}, ${z}`);
  for (const kind in HERBS) assert.equal(world.herbs.filter(h => h.kind === kind).length, HERBS[kind], kind);
});

test('letters can be reached on foot or on wings', () => {
  for (const l of LETTERS) {
    const y = world.height(l.x, l.z) + l.up; if (l.up < 2) { reachable(`letter ${l.id}`, l.x, l.z); continue; }
    const p = new Player({ x: l.x + 1, z: l.z }); p.y = world.height(l.x, l.z) + 2; p.mode = 'glide'; let best = 99;
    for (let k = 0; k < 60 * 20 && best > 1.4; k++) { const dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz) || 1; p.step(DT, { x: dx / d * Math.min(1, d), z: dz / d * Math.min(1, d) }, world); best = Math.min(best, Math.hypot(dx, dz, y - p.y - 0.9)); }
    assert.ok(best < 1.5, `letter ${l.id}: ${best}`);
  }
});

test('the people stand and walk on free ground', () => {
  for (const [id, f] of Object.entries(FOLK).filter(([, f]) => f.land !== 'main')) {
    clear(id, f.x, f.z, 0.3); reachable(id, f.x, f.z);
    const way = f.walk ? [...f.walk, f.walk[0]] : [];
    for (let i = 1; i < way.length; i++) for (let t = 0; t <= 1; t += 0.02) clear(`${id} on the way`, way[i - 1][0] + (way[i][0] - way[i - 1][0]) * t, way[i - 1][1] + (way[i][1] - way[i - 1][1]) * t, 0.28);
  }
  for (const id of IDS) if (CAST[id].meet) clear(id, CAST[id].meet.x, CAST[id].meet.z, 0.3);
});

test('one can walk from the lighthouse to the square, and on to the ruins', () => {
  const p = new Player(START); p.y = world.height(p.x, p.z);
  for (const [x, z] of [[-12, 93.4], [-27, 90.5], [-32.5, 86], [-45, 88], [-55, 86], [-61.5, 70], [-66, 50]]) {
    for (let t = 0; t < 30 && Math.hypot(x - p.x, z - p.z) > 1; t += DT) p.step(DT, { x: x - p.x, z: z - p.z }, world);
    assert.ok(Math.hypot(x - p.x, z - p.z) <= 1.05, `stuck at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} on the way to ${x}, ${z}`);
  }
});

test('houses keep people out, and roofs carry whoever lands on them', () => {
  for (const h of HOUSES) {
    for (const [dx, dz] of [[0, 9], [9, 0], [0, -9], [-9, 0]]) {
      const p = new Player({ x: h.x + dx, z: h.z + dz }); p.y = world.height(p.x, p.z); world.push(p, 0.3);
      for (let t = 0; t < 4; t += DT) p.step(DT, { x: h.x - p.x, z: h.z - p.z }, world);
      const [a, b] = world.local({ ...h }, p.x, p.z); assert.ok(Math.abs(a) > h.hx || Math.abs(b) > h.hz, `inside the ${h.kind}`);
    }
    const p = new Player({ x: h.x, z: h.z }); p.mode = 'air'; p.y = world.height(h.x, h.z) + h.h + h.rise + 3;
    for (let t = 0; t < 2; t += DT) p.step(DT, { x: 0, z: 0 }, world);
    assert.equal(p.mode, 'ground'); assert.ok(p.y > world.height(h.x, h.z) + h.h + h.rise - 0.2, `${h.kind}: ${p.y}`);
  }
  assert.ok(CAMPS.every(c => Math.hypot(c[0] - TOWN.x, c[1] - TOWN.z) > TOWN.r + 24));
});
