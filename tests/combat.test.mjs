import test from 'node:test';
import assert from 'node:assert/strict';
import { START, World } from '../js/world.js';
import { Player } from '../js/player.js';
import { CAMPS, Combat, KINDS } from '../js/combat.js';
import { CAST, IDS } from '../js/cast.js';

const world = new World(), DT = 1 / 60;
// A fight on the meadow with one enemy `gap` metres in front of the player
function arena(kind, gap = 1.6, who = 'liora', party = [who, ...IDS.filter(i => i !== who)].slice(0, 4)) {
  const c = new Combat(world, 5), p = new Player({ x: START.x, z: START.z, yaw: Math.PI }); p.y = world.height(p.x, p.z);
  c.restart({ party, active: who });
  const e = c.enemies.find(q => q.kind === kind);
  c.enemies = [e]; Object.assign(e, { x: p.x, z: p.z - gap, yaw: 0, seen: true, state: 'chase', wait: 99, camp: { x: p.x, z: p.z, i: 0, level: 1, kinds: [kind], wait: 0 } }); e.y = world.height(e.x, e.z) + (KINDS[kind].fly || 0);
  return { c, p, e };
}
function run({ c, p }, seconds, each = () => {}) {
  const log = [];
  for (let t = 0; t < seconds; t += DT) {
    each(t); const i = { x: 0, z: 0 }, k = c.control(DT, p, i, [Math.sin(p.yaw), 0, Math.cos(p.yaw)]);
    p.step(DT, { ...i, ...(k.lock ? { x: 0, z: 0 } : {}) }, world); c.update(DT, p); log.push(...c.events.splice(0));
  }
  return log;
}
const tap = a => { a.c.press(); a.c.release(); };

test('camps stand on dry, walkable ground', () => {
  const c = new Combat(world);
  assert.equal(c.enemies.length, CAMPS.reduce((n, k) => n + k[3].length, 0));
  for (const e of c.enemies) { assert.ok(world.height(e.x, e.z) > 1, `${e.id} at ${world.height(e.x, e.z)}`); assert.ok(Math.hypot(...world.slope(e.x, e.z)) < 1, `${e.id} on a slope`); }
  for (const id of IDS) if (CAST[id].meet) assert.ok(world.height(CAST[id].meet.x, CAST[id].meet.z) > 1, id);
});

for (const id of IDS) test(`${id} can defeat a bramblekin with plain attacks`, () => {
  const a = arena('bramble', ['Book', 'Bow'].includes(CAST[id].weapon) ? 6 : 1.6, id), log = run(a, 14, t => { if (Math.round(t * 60) % 22 === 0) tap(a); });
  assert.equal(a.e.state, 'dead'); assert.ok(log.some(e => e.type === 'die')); assert.ok(a.c.xp > 0);
});

for (const id of IDS) test(`${id}'s skill and burst hurt the enemy and go on cooldown`, () => {
  const a = arena('cairn', 2.4, id); a.c.me.energy = 99;
  assert.ok(a.c.skill(a.p)); let hp = a.e.hp; run(a, 2); assert.ok(a.e.hp < hp, 'skill'); assert.ok(a.c.me.skill > 0 && !a.c.skill(a.p));
  hp = a.e.hp; assert.ok(a.c.burst(a.p)); run(a, 3); assert.ok(a.e.hp < hp, 'burst'); assert.ok(a.c.me.energy < 30);
});

test('two elements react', () => {
  const { c, e } = arena('guard', 2); e.shield = 0; e.mend = 99;
  const hit = el => { c.events.length = 0; c.strike(e, { mult: 0.1, el, by: 'liora' }); return c.events.find(v => v.type === 'hit').name; };
  assert.equal(hit('Tide'), null); assert.equal(hit('Ember'), 'Scald'); assert.equal(hit('Bloom'), null); assert.equal(hit('Ember'), 'Wildfire');
  assert.equal(hit('Tide'), null); assert.equal(hit('Bloom'), 'Overgrowth'); assert.equal(hit('Tide'), null); assert.equal(hit('Gale'), 'Scatter');
});

test('Frost and Storm react with everything', () => {
  const fresh = () => { const a = arena('guard', 2); a.e.shield = 0; a.e.mend = 99; a.hit = (el, o) => { a.c.events.length = 0; a.c.strike(a.e, { mult: 0.1, el, by: 'liora', ...o }); return a.c.events.find(v => v.type === 'hit').name; }; return a; };
  for (const [x, y, name] of [['Tide', 'Frost', 'Freeze'], ['Frost', 'Ember', 'Melt'], ['Frost', 'Storm', 'Rimecrack'], ['Ember', 'Storm', 'Thunderburst'], ['Tide', 'Storm', 'Livewire'], ['Bloom', 'Storm', 'Stormbloom'], ['Bloom', 'Frost', 'Winterthorn']]) for (const [p, q] of [[x, y], [y, x]]) { const a = fresh(); assert.equal(a.hit(p), null); assert.equal(a.hit(q), name); }
  const a = fresh(); a.hit('Tide'); a.hit('Frost'); a.e.wait = 0; assert.ok(a.e.frozen > 2); run(a, 1.5); assert.equal(a.e.state, 'stagger'); assert.equal(a.hit('Physical', { heavy: true }), 'Shatter'); assert.ok(a.e.frozen <= 0);
  const b = fresh(); b.hit('Tide'); b.hit('Storm'); const hp = b.e.hp; run(b, 3); assert.ok(b.e.hp < hp);
});

test('everyone who joined is kept, four travel', () => {
  const c = new Combat(world); for (const id of IDS) c.join(id); assert.equal(c.roster.length, IDS.length); assert.deepEqual(c.party.map(m => m.id), IDS.slice(0, 4));
  assert.ok(c.setParty(['odile', 'brisa'])); assert.equal(c.me.id, 'odile'); c.member('odile').hp = 0; assert.equal(c.setParty(['odile']), false); c.member('maren').hp = 10;
  const d = new Combat(world); d.restart(JSON.parse(JSON.stringify(c.saved()))); assert.deepEqual(d.party.map(m => m.id), ['odile', 'brisa']); assert.equal(d.roster.length, IDS.length); assert.ok(d.member('maren').hp < 20); assert.equal(d.me.id, 'brisa');
  d.restart({ level: 3, party: ['liora', 'maren'], active: 'maren' }); assert.deepEqual(d.roster.map(m => m.id), ['liora', 'maren']); // saves from before version 0.4
  for (const bad of [{ party: [] }, { roster: ['nobody'], party: ['nobody'] }, { roster: ['maren'], party: ['liora'] }]) { d.restart(bad); assert.ok(d.me.hp > 0); }
});

test('the shield of Kettle Drum takes the blow', () => { const a = arena('bramble', 9, 'brisa'); a.c.skill(a.p); run(a, 1.2); assert.ok(a.c.ward.hp > 200); a.c.safe = 0; a.c.hurt(a.p, 50, a.e); assert.equal(a.c.me.hp, a.c.me.max); });

test("a guard's shield stops blows from the front until it breaks", () => {
  const { c, e } = arena('guard', 2), hp = e.hp, front = [e.x, e.z + 2], back = [e.x, e.z - 2];
  c.strike(e, { mult: 1, from: front }); assert.equal(e.hp, hp);
  c.strike(e, { mult: 1, from: back }); assert.ok(e.hp < hp);
  c.strike(e, { mult: 1, from: front, heavy: true }); c.strike(e, { mult: 1, from: front, heavy: true }); assert.equal(e.state, 'stagger');
});

test('enemies hurt, a well-timed dodge does not', () => {
  const a = arena('bramble', 1.6); a.e.wait = 0; const log = run(a, 4);
  assert.ok(log.some(e => e.type === 'hurt')); assert.ok(a.c.me.hp < a.c.me.max);
  const b = arena('bramble', 1.6); b.p.dash = 0.2; assert.equal(b.c.hurt(b.p, 500, b.e), false); assert.equal(b.c.me.hp, b.c.me.max); assert.ok(b.c.slow > 0);
});

test('when one falls the next steps in, and the last one ends the fight', () => {
  const { c, p, e } = arena('bramble');
  for (let k = 0; k < 4; k++) { c.safe = 0; assert.ok(c.hurt(p, 1e6, e)); }
  assert.deepEqual(c.events.filter(v => v.type === 'fall').length, 4); assert.ok(c.events.some(v => v.type === 'wiped'));
  c.heal(); assert.ok(c.party.every(m => m.hp === m.max));
});

test('Tidesong heals', () => { const a = arena('bramble', 9, 'maren'); a.c.me.hp = 100; a.c.skill(a.p); run(a, 5); assert.ok(a.c.me.hp > 250); });

test('a charged arrow carries Bloom', () => {
  const a = arena('cairn', 9, 'fenna'); a.c.press(); run(a, 1.5); a.c.release(); const log = run(a, 1);
  assert.ok(log.some(e => e.type === 'hit' && e.el === 'Bloom'));
});

test('experience raises the level and survives saving', () => {
  const { c, e } = arena('cairn'); c.xp = 100; c.kill(e); assert.ok(c.level > 1);
  const d = new Combat(world); d.restart(JSON.parse(JSON.stringify(c.saved()))); assert.equal(d.level, c.level); assert.equal(d.party.length, 4); assert.equal(d.me.max, c.me.max);
});

test('a long random fight stays sound', () => {
  let seed = 3; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (const [x, z] of CAMPS) {
    const c = new Combat(world, 9), p = new Player({ x: x + 6, z, yaw: 0 }); p.y = world.floor(p.x, p.z, 999); c.restart({ roster: IDS, party: [0, 1, 2, 3].map(k => IDS[(k + CAMPS.findIndex(q => q[0] === x && q[1] === z) * 3) % IDS.length]) }); let ang = 0;
    for (let k = 0; k < 60 * 25; k++) {
      if (r() < 0.03) ang = Math.atan2(x - p.x, z - p.z) + (r() - 0.5) * 2;
      if (r() < 0.08) c.press(); if (r() < 0.06) c.release(); if (r() < 0.01) c.skill(p); if (r() < 0.01) { c.me.energy = 99; c.burst(p); } if (r() < 0.01) c.swap(Math.floor(r() * 4), p); if (r() < 0.02) c.dodge(p, r() - 0.5, r() - 0.5);
      const i = { x: Math.sin(ang), z: Math.cos(ang) }, q = c.control(DT, p, i, [Math.sin(ang), 0, Math.cos(ang)]);
      p.step(DT, { ...(q.lock ? { x: 0, z: 0 } : i), jump: r() < 0.01, face: q.face }, world); c.update(DT, p);
      if (c.events.some(e => e.type === 'wiped')) c.heal(); c.events.length = 0;
      assert.ok([p.x, p.y, p.z].every(Number.isFinite));
      for (const e of c.enemies) assert.ok([e.x, e.y, e.z, e.hp, e.yaw].every(Number.isFinite), `${e.id} broke in ${e.state}`);
      for (const e of c.enemies) assert.ok(e.state === 'dead' || e.y > world.height(e.x, e.z) - 1.5, `${e.id} sank`);
    }
  }
});
