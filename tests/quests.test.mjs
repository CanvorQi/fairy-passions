import test from 'node:test';
import assert from 'node:assert/strict';
import { FIRST, Journey, QUESTS } from '../js/quests.js';
import { DROPS, GRADES, ITEMS, RECIPES, WARES } from '../js/items.js';
import { KINDS } from '../js/combat.js';
import { FOLK } from '../js/folk.js';
import { CAST } from '../js/cast.js';
import { CHESTS, REGROW, SEALS, TOWN } from '../js/places.js';

const world = () => { const f = { lights: 0, friends: 0, done: false }; return { f, j: new Journey({}, () => f) }; };
// Does whatever the current step asks for
function play(j, f, id) {
  const s = j.step(id), q = j.quests[id].step;
  if (s.goto) j.arrive(s.goto[0], s.goto[1], Infinity, s.land || 'isle'); if (s.read != null) j.find('tablets', s.read);
  if (s.kill) for (let k = 0; k < 40 && j.step(id) === s; k++) j.slain(s.kill[0], () => 0.5);
  if (s.lights) { f.lights = s.lights; j.check(); } if (s.friends) { f.friends = s.friends; j.check(); } if (s.shrine) { f.done = true; j.check(); }
  if (s.have) for (const [k, n] of Object.entries(s.have)) j.add(k, n);
  if (s.cook) { for (const [k, n] of Object.entries(RECIPES[s.cook[0]])) if (j.count(k) < n) j.add(k, n); assert.ok(j.cook(s.cook[0])); }
  for (const k of ['seals', 'lamps', 'hens', 'letters', 'stones', 'gears', 'braziers', 'spires', 'shards', 'tablets', 'words']) if (s[k]) for (let i = 0; i < s[k]; i++) j.find(k, i);
  if (s.talk) { const b = j.business(s.talk); assert.equal(b?.kind, 'step', `${id}, step ${q}: ${s.talk} has nothing to say`); assert.ok(j.heard(b.id)); }
  assert.ok(j.isDone(id) || j.quests[id].step > q, `${id} is stuck at step ${q}`);
}
const finish = (j, f, id) => { for (let k = 0; k < 12 && !j.isDone(id); k++) play(j, f, id); assert.ok(j.isDone(id), id); };

test('texts, items, people and enemies named in quests exist', () => {
  for (const [id, q] of Object.entries(QUESTS)) {
    for (const s of q.steps) { assert.ok(s.text, id); if (s.talk) assert.ok(FOLK[s.talk] || CAST[s.talk]?.meet.quest === id, `${id}: ${s.talk}`); if (s.kill) assert.ok(KINDS[s.kill[0]]); for (const k of Object.keys({ ...s.have, ...s.give })) assert.ok(ITEMS[k], k); }
    for (const k of Object.keys(q.reward.items || {})) assert.ok(ITEMS[k], k);
    if (q.giver) assert.ok(['board', 'coastboard'].includes(q.giver) || FOLK[q.giver] || (CAST[q.giver]?.meet.quest === id && q.reward.join === q.giver), q.giver); if (q.after) assert.ok(QUESTS[q.after]); if (q.needs) assert.ok(QUESTS[q.needs]);
  }
  for (const [id, r] of Object.entries(RECIPES)) for (const k of [id, ...Object.keys(r)]) assert.ok(ITEMS[k], k);
  for (const w of WARES) assert.ok(ITEMS[w.id] && w.price > (w.recipe ? 0 : ITEMS[w.id].price), `${w.id} could be sold back at a profit`);
  for (const g of GRADES) for (const k of Object.keys(g)) assert.ok(k === 'coins' || ITEMS[k], k);
  for (const k in KINDS) assert.ok(ITEMS[DROPS[k][1]]);
});

test('the main story can be played from beginning to end', () => {
  const { j, f } = world(); let id = FIRST; const seen = [];
  while (id) { seen.push(id); assert.equal(j.tracked, id); finish(j, f, id); id = Object.keys(QUESTS).find(n => QUESTS[n].after === id); }
  assert.deepEqual(seen, Object.keys(QUESTS).filter(k => QUESTS[k].main));
  assert.equal(j.count('gear'), 0); assert.ok(j.coins > 1000);
});

test('every side quest is offered, can be finished, and is offered only once', () => {
  const { j, f } = world(); for (const id of Object.keys(QUESTS).filter(k => QUESTS[k].main)) finish(j, f, id);
  for (const id of Object.keys(QUESTS).filter(k => !QUESTS[k].main)) {
    const b = j.business(QUESTS[id].giver); assert.deepEqual([b.kind, b.id], ['offer', id]); j.begin(id); finish(j, f, id);
    assert.notEqual(j.business(QUESTS[id].giver)?.id, id);
  }
  assert.deepEqual(j.active(), []); assert.equal(j.count('letter') + j.count('stew') - 3, 0);
});

test('a journey that ended with version 0.4 goes on across the strait', () => {
  const quests = Object.fromEntries(['breath', 'mill', 'voices', 'lights'].map(k => [k, { step: 9, n: 0, done: true }])), j = new Journey({ quests, tracked: null }, () => ({ lights: 12, friends: 3, done: true }));
  assert.ok(j.isActive('crossing')); assert.equal(j.tracked, 'crossing'); assert.equal(j.business('ferry')?.id, 'crossing'); j.heard('crossing'); j.arrive(8, 104, 5, 'isle'); assert.equal(j.quests.crossing.step, 1); j.arrive(8, 104, 5, 'main'); assert.equal(j.quests.crossing.step, 2);
});

test('a journey survives saving, and nonsense in a save does no harm', () => {
  const { j, f } = world(); finish(j, f, 'breath'); j.begin('hens'); j.find('hens', 2); j.open(CHESTS[4]); j.picked.ore1 = 0; j.add('coins', 33);
  const back = new Journey(JSON.parse(JSON.stringify(j.saved())), () => f); assert.deepEqual(back.saved(), j.saved());
  for (const bad of [{ coins: 'x', bag: { skewer: -4, nothing: 9, ore: 'many' }, quests: { breath: { step: 99 }, ghost: { step: 1 } }, chests: [400, 'a', 2, 2], tracked: 'ghost', recipes: ['ghost'] }, { quests: {}, clock: NaN }]) {
    const k = new Journey(bad, () => f); assert.ok(k.active().length); assert.ok(k.step(k.tracked)); assert.equal(k.count('nothing'), 0); assert.ok(Number.isFinite(k.coins + k.clock));
  }
});

test('an old save in which everything is found already moves straight on', () => {
  const j = new Journey({}, () => ({ lights: 12, friends: 3, done: true }));
  for (const id of ['breath', 'mill', 'voices']) while (!j.isDone(id)) { const s = j.step(id); if (s.goto) j.arrive(TOWN.x, TOWN.z); else if (s.talk) j.heard(id); else if (s.kill) j.slain(s.kill[0]); else for (const k of ['seals', 'gears']) if (s[k]) for (let i = 0; i < s[k]; i++) j.find(k, i); }
  assert.ok(j.step('lights').kill); j.slain('cairn'); assert.equal(j.step('lights').talk, 'hesper');
});

test('chests open once, plants grow back, and nothing is bought without glims', () => {
  const { j } = world(), herb = { id: 'ore3', kind: 'ore' };
  assert.ok(j.open(CHESTS[0])); assert.equal(j.open(CHESTS[0]), null);
  assert.ok(j.pick(herb)); assert.ok(!j.pick(herb)); j.clock += REGROW + 0.1; assert.ok(j.pick(herb));
  j.coins = 0; assert.ok(!j.buy(WARES[0])); assert.equal(j.count('skewer'), j.count('skewer')); j.coins = 9999;
  const recipe = WARES.find(w => w.recipe); assert.ok(j.buy(recipe)); assert.ok(!j.buy(recipe)); assert.ok(j.recipes.includes(recipe.id));
  assert.ok(!j.forge(GRADES.length)); assert.ok(!j.sell('gear')); assert.equal(SEALS.length, 4);
});
