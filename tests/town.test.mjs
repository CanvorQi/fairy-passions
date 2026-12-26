import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { Combat } from '../js/combat.js';
import { Journey } from '../js/quests.js';
import { Things } from '../js/things.js';
import { FOLK } from '../js/folk.js';
import { PEOPLE as TOWN } from '../js/people.js';
import { COASTPEOPLE } from '../js/coastpeople.js';
import { pieces, townMesh } from '../js/town.js';

const PEOPLE = { ...TOWN, ...COASTPEOPLE }, world = new World(), combat = new Combat(world), fresh = () => { const j = new Journey({}, () => ({ lights: 0, friends: 0, done: false })), t = new Things(world, combat); t.restart(j); return { j, t }; };
const player = (x, z) => ({ x, z, y: world.floor(x, z, world.height(x, z) + 1), yaw: 0, speed: 0, mode: 'ground', vx: 0, vz: 0 });

test('everyone in town has a sound model', () => {
  for (const id in PEOPLE) { const m = PEOPLE[id].build(); const flat = Object.values(m).filter(v => ArrayBuffer.isView(v)); assert.ok(flat.length, id); for (const v of flat) assert.ok(v.length && v.every(Number.isFinite), id); }
});

test('meshes of the town are finite', () => {
  assert.ok(townMesh(world).every(Number.isFinite));
  for (const [k, v] of Object.entries(pieces())) assert.ok(v.length && v.length % 12 === 0 && v.every(Number.isFinite), k);
});

test('people can be spoken to for minutes on end, wherever they walk', () => {
  const { t } = fresh(), far = player(0, 0);
  for (let i = 0; i < 60 * 120; i++) t.update(1 / 60, far);
  for (const o of t.people) { assert.ok(!world.inside(o.x, o.y + 0.9, o.z, 0.1), `${o.id} is inside something`); const p = player(o.x + 0.9, o.z); p.y = o.y; assert.equal(t.within(p)?.kind, 'folk', o.id); }
});

test('Hesper has the first word, and the way leads to her', () => {
  const { j, t } = fresh();
  j.arrive(-36, 90); const h = FOLK.hesper, g = t.goal('breath', player(0, 60), [], []);
  assert.ok(Math.hypot(g.x - h.x, g.z - h.z) < 3); assert.ok(t.mark('hesper')?.main);
});

test('a chest opens only when its camp is beaten', () => {
  const { t } = fresh(), c = world.chests.find(o => o.camp != null), camp = combat.camps[c.camp];
  assert.ok(t.guarded(c)); camp.wait = 100; assert.ok(!t.guarded(c)); camp.wait = 0;
});

test('enemies leave people in town and at the ruins alone', () => {
  const q = FOLK.quill, c = new Combat(world); c.havens = [{ x: q.x, z: q.z, r: 9 }];
  const e = c.enemies[0]; Object.assign(e, { x: q.x + 4, z: q.z, y: world.height(q.x + 4, q.z) }); e.camp = { ...e.camp, x: e.x, z: e.z };
  c.think(e, 1 / 60, player(q.x, q.z), 4, 0); assert.equal(e.seen, false);
  c.havens = []; c.think(e, 1 / 60, player(q.x, q.z), 4, 0); assert.equal(e.seen, true);
});
