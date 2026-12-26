import test from 'node:test';
import assert from 'node:assert/strict';
import { Mainland, START } from '../js/mainland.js';
import { BEHIND, BRAZIERS, COAST_CAMPS, COAST_HERBS, COAST_HOUSES, COAST_LAMPS, COAST_PATHS, COURT, DOOR, EYE, GATE, HARBOUR, JETTY, SHARDS, SPIRES, TABLETS } from '../js/coast.js';
import { Player } from '../js/player.js';
import { Combat, KINDS } from '../js/combat.js';
import { FOLK } from '../js/folk.js';
import { Journey, QUESTS } from '../js/quests.js';
import { Things } from '../js/things.js';
import { coastMesh } from '../js/coasttown.js';

const world = new Mainland(), DT = 1 / 60;
const reachable = (name, x, z, reach = 2) => {
  assert.ok(world.floor(x, z, 99) > 0.3, `${name} is under water at ${x}, ${z}`);
  const free = Array.from({ length: 24 }, (_, k) => { const a = k / 24 * 6.283, p = { x: x + Math.sin(a) * reach * 0.8, z: z + Math.cos(a) * reach * 0.8 }; p.y = world.height(p.x, p.z); return Math.hypot(...world.slope(p.x, p.z)) < 0.95 && !world.near(p.x, p.z).some(s => s.top > p.y + 0.45 && world.over(s, p.x, p.z, 0.28)); }).filter(Boolean).length;
  assert.ok(free >= 8, `${name} at ${x}, ${z}: only ${free} of 24 places around it are free`);
};
const clear = (name, x, z, r, y = world.height(x, z)) => { const p = { x, z, y }; world.push(p, r); assert.ok(Math.hypot(p.x - x, p.z - z) < 1e-6, `${name} stands inside something at ${x}, ${z}`); };
const walk = (p, way, near = 1) => { for (const [x, z] of way) { for (let t = 0; t < 45 && Math.hypot(x - p.x, z - p.z) > near; t += DT) p.step(DT, { x: x - p.x, z: z - p.z }, world); assert.ok(Math.hypot(x - p.x, z - p.z) <= near + 0.05, `stuck at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} (${p.mode}) on the way to ${x}, ${z}`); } };
const at = (x, z) => { const p = new Player({ x, z }); p.y = world.floor(x, z, 99); return p; };
const known = quests => { const j = new Journey({ quests }, () => ({ lights: 12, friends: 3, done: true })); const c = new Combat(world); c.gate = k => j.dares(k); c.muster(); const t = new Things(world, c); t.restart(j); return { j, c, t }; };
const before = Object.fromEntries(['breath', 'mill', 'voices', 'lights'].map(k => [k, { step: 0, done: true }]));

test('what one looks for on the mainland can be reached', () => {
  const pier = c => Math.abs(c.x - JETTY.main.x) < 2 && c.z > JETTY.main.z0;
  for (const c of world.chests) { if (!pier(c)) reachable(`chest ${c.id}`, c.x, c.z); clear(`chest ${c.id}`, c.x, c.z, 0.45, c.y); if (c.camp != null) assert.ok(Math.hypot(COAST_CAMPS[c.camp][0] - c.x, COAST_CAMPS[c.camp][1] - c.z) < 9, `chest ${c.id}`); }
  for (const [n, list] of Object.entries({ BRAZIERS, SPIRES, SHARDS, TABLETS, COAST_LAMPS })) for (const o of list) reachable(`${n} ${o.id}`, o.x, o.z);
  for (const w of world.waystones) { reachable(w.name, w.x, w.z, 2.4); clear(`beside ${w.name}`, w.x + 1.9, w.z + 1.4, 0.3); }
  for (const kind in COAST_HERBS) assert.equal(world.herbs.filter(h => h.kind === kind).length, COAST_HERBS[kind], kind);
  assert.equal(new Set(world.herbs.map(h => h.id)).size, world.herbs.length);
});

test('the paths lead from the ferry to the Court, the Gate and the Eye', () => {
  for (const way of [[0, 1], [0, 2], [0, 1, 3]]) {
    const p = at(START.x, START.z), points = way.length === 3 ? [...COAST_PATHS[0], ...COAST_PATHS[1].slice(1, 4), ...COAST_PATHS[3].slice(1)] : way.flatMap(i => COAST_PATHS[i]);
    walk(p, points.filter(([x, z]) => Math.hypot(x - HARBOUR.x, z - HARBOUR.z) > 2).flatMap(q => (q[0] === 8 && q[1] === 131 ? [[4.5, 118], [4.5, 104]] : [q])), 1.6);
  }
  walk(at(104, -44), [[GATE.x, GATE.z], [GATE.x + 8, GATE.z + 6]], 1.6); walk(at(12, -100), [[EYE.x, EYE.z], [DOOR.x, DOOR.z + 2]], 1.6); walk(at(-78, -52), [[COURT.x, COURT.z]], 1.6);
  const p = at(GATE.x, GATE.z); walk(p, [[BEHIND.x, BEHIND.z]], 3.8);
});

test('camps stand on dry, walkable ground, and bosses have room', () => {
  const c = new Combat(world); assert.equal(c.enemies.length, COAST_CAMPS.reduce((n, k) => n + k[3].length, 0));
  for (const e of c.enemies) { assert.ok(world.height(e.x, e.z) > 1, `${e.kind} at ${e.x}, ${e.z}`); assert.ok(Math.hypot(...world.slope(e.x, e.z)) < 1, `${e.kind} on a slope at ${e.x}, ${e.z}`); }
  for (const b of c.camps.filter(k => k.boss)) for (let a = 0; a < 6.28; a += 0.3) assert.ok(Math.abs(world.height(b.x + Math.sin(a) * 9, b.z + Math.cos(a) * 9) - world.height(b.x, b.z)) < 1.5, `${b.kinds} on uneven ground`);
});

test('the people of the mainland stand on free ground and can be spoken to', () => {
  const { t } = known({ ...before, crossing: { step: 2, done: false } }), ids = t.people.map(o => o.id);
  for (const id of ['ferry', 'maud', 'odo', 'ines', 'sela', 'lucan', 'petra']) assert.ok(ids.includes(id), id); assert.ok(!ids.includes('hesper') && !ids.includes('quill'));
  for (const o of t.people) { clear(o.id, o.x, o.z, 0.3, o.y); const near = Array.from({ length: 16 }, (_, k) => at(o.x + Math.sin(k * 0.4) * 1.3, o.z + Math.cos(k * 0.4) * 1.3)).filter(p => Math.abs(p.y - o.y) < 1).some(p => t.within(p)?.ref === o); assert.ok(near, `${o.id} cannot be spoken to`); }
});

test('people go where the story sends them', () => {
  const done = { ...before, crossing: { done: true, step: 0 } };
  assert.ok(known({ ...done, court: { step: 0 } }).t.people.some(o => o.id === 'quill'));
  const { t } = known({ ...done, court: { done: true, step: 0 }, gate: { done: true, step: 0 }, name: { step: 4 } }), f = t.people.find(o => o.id === 'ferry'); assert.ok(Math.hypot(f.x - EYE.x, f.z - EYE.z) < 9); clear('ferry at the Eye', f.x, f.z, 0.3);
});

test('every step of the mainland story leads somewhere, and every part of it can be used', () => {
  const quests = { ...before };
  for (const id of ['crossing', 'court', 'gate', 'name', 'glass', 'dumplings', 'tablets', 'jam', 'bounty4', 'bounty5', 'bounty6']) {
    for (let step = 0; step < QUESTS[id].steps.length; step++) { const { t } = known({ ...quests, [id]: { step, done: false } }), g = t.goal(id, at(8, 100)); assert.ok(g && [g.x, g.y, g.z, g.high].every(Number.isFinite), `${id}, step ${step}`); }
    quests[id] = { step: 0, done: true };
  }
  const use = (id, step, kind, list) => { for (const o of list) { const { t } = known({ ...before, crossing: { done: true }, court: { done: id !== 'court' }, gate: { done: id === 'name' }, [id]: { step } }); assert.ok(Array.from({ length: 24 }, (_, k) => at(o.x + Math.sin(k * 0.262) * 1.5, o.z + Math.cos(k * 0.262) * 1.5)).some(p => t.within(p)?.kind === kind), `${kind} ${o.id}`); } };
  use('court', 0, 'brazier', BRAZIERS); use('gate', 1, 'spire', SPIRES); use('glass', 0, 'shard', SHARDS); use('glass', 0, 'tablet', TABLETS); use('name', 3, 'door', [{ ...DOOR, z: DOOR.z + 2 }]);
});

test('bosses wait for their chapter, fall, and return a day later', () => {
  const { j, c } = known({ ...before, crossing: { done: true }, court: { step: 0 } }); assert.ok(!c.enemies.some(e => KINDS[e.kind].boss));
  j.quests.court.step = 1; const p = at(-30, 24); for (let k = 0; k < 90; k++) c.update(DT, p);
  assert.ok(c.enemies.some(e => e.kind === 'hart')); assert.ok(c.events.some(e => e.type === 'rise'));
  j.slain('hart'); assert.equal(j.step('court').talk, 'lucan'); const camp = c.camps.find(k => k.kinds[0] === 'hart'); assert.ok(!j.dares(camp)); j.clock += 30; assert.ok(!j.dares(camp), 'it must not stand in the way of its own chapter'); j.quests.court.done = true; assert.ok(j.dares(camp)); j.slain('hart'); assert.ok(!j.dares(camp)); j.clock += 30; assert.ok(j.dares(camp)); assert.ok(!j.dares(c.camps.find(k => k.kinds[0] === 'hush')));
});

test('the meshes of the mainland are finite, and a ready-made map gives the same world', () => {
  const m = coastMesh(world); assert.ok(m.length % 12 === 0 && m.every(Number.isFinite));
  const again = new Mainland({ h: world.h, ground: world.ground }); assert.deepEqual(again.herbs, world.herbs); assert.equal(again.trees.length, world.trees.length); assert.ok(COAST_HOUSES.length > 5 && FOLK.maud.land === 'main');
});
