import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST, IDS } from '../js/cast.js';
import { VERTEX } from '../js/sculpt.js';
import { Actor } from '../js/actor.js';
import { ACTS, BURSTS, MOVES, SKILLS } from '../js/moves.js';
import { buildWeapon, placeWeapon } from '../js/weapons.js';
import { Beast, JOINTS, buildCreature } from '../js/creatures.js';
import { KINDS } from '../js/combat.js';

function sound({ data, index }, bones, name) {
  const n = data.length / VERTEX; let low = 99, high = -99;
  assert.ok(n > 300 && n < 160000, `${name}: ${n} vertices`); assert.ok(index.every(i => i < n));
  for (let i = 0; i < n; i++) {
    const v = data.subarray(i * VERTEX, (i + 1) * VERTEX);
    if (!v.every(Number.isFinite) || Math.abs(v[16] + v[17] + v[18] + v[19] - 1) > 1e-3 || Math.max(v[12], v[13], v[14], v[15]) >= bones) assert.fail(`${name}: vertex ${i} is broken`);
    low = Math.min(low, v[1]); high = Math.max(high, v[1]);
  }
  return [low, high];
}

for (const id of IDS) test(`${CAST[id].name}'s mesh is sound and every way of moving gives a finite pose`, () => {
  const who = CAST[id], mesh = who.build(), { chains, count } = who.rig, [low, high] = sound(mesh, count, id);
  assert.ok(count <= 64, `${count} bones`); assert.ok(low > -0.03 && high > 1.65 && high < 1.85, `${low} to ${high}`);
  const a = new Actor(chains, count), go = s => { a.update(1 / 60, { x: 0, y: 0, z: 0, yaw: 0.4, mode: 'ground', speed: 0, vy: 0, climbing: [1, 0], slope: 0.2, ground: () => 0, ...s }); for (const armed of [true, false]) placeWeapon(a, who, armed, 1, 0.5); assert.ok(a.palette.every(Number.isFinite) && a.weapon.every(Number.isFinite), JSON.stringify(s)); };
  for (const mode of ['ground', 'air', 'glide', 'climb', 'swim']) for (const speed of [0, 1.7, 4.9, 7.6]) for (let k = 0; k < 12; k++) go({ x: k * 0.05, yaw: k * 0.05, mode, speed, vy: 1 - k * 0.2 });
  for (const name in ACTS) for (let t = 0; t <= 1; t += 0.05) go({ act: { name, t } });
});

test('every attack has a pose, and weapons and enemies are sound', () => {
  for (const k of Object.values(MOVES)) for (const m of [...k.combo, ...(k.heavy ? [k.heavy] : [])]) assert.ok(ACTS[m.act], m.act);
  for (const m of [...Object.values(SKILLS), ...Object.values(BURSTS)]) assert.ok(ACTS[m.act], m.act);
  for (const w of ['Sword', 'Spear', 'Book', 'Bow', 'Arrow', 'Rock']) sound(buildWeapon(w), 2, w);
  for (const kind in KINDS) {
    const [low] = sound(buildCreature(kind), JOINTS[kind], kind); assert.ok(low > -0.1, `${kind} at ${low}`);
    const b = new Beast(kind);
    for (const state of ['idle', 'chase', 'wind', 'strike', 'rest', 'stagger', 'dead']) for (const name of ['swipe', 'pounce', 'cleave', 'bash', 'spit', 'slam', 'sweep', 'throw']) { b.update(1 / 60, { kind, state, move: { name }, x: 1, y: 2, z: 3, yaw: 1, stride: 1, hurt: 0.1, shield: 3, seen: true }); assert.ok(b.palette.every(Number.isFinite)); }
  }
});
