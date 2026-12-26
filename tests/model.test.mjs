import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST, IDS } from '../js/cast.js';
import { ACTS, BURSTS, MOVES, SKILLS } from '../js/moves.js';
import { buildWeapon } from '../js/weapons.js';
import { Beast, JOINTS, buildCreature } from '../js/creatures.js';
import { KINDS } from '../js/combat.js';
import { sound } from './models.mjs';

test('every attack has a pose, and weapons and enemies are sound', () => {
  for (const k of Object.values(MOVES)) for (const m of [...k.combo, ...(k.heavy ? [k.heavy] : [])]) assert.ok(ACTS[m.act], m.act);
  for (const m of [...Object.values(SKILLS), ...Object.values(BURSTS)]) assert.ok(ACTS[m.act], m.act);
  for (const w of [...IDS.map(id => CAST[id].model || CAST[id].weapon), 'Arrow', 'Rock']) sound(buildWeapon(w), 2, w);
  for (const kind in KINDS) {
    const [low] = sound(buildCreature(kind), JOINTS[kind], kind); assert.ok(low > (KINDS[kind].fly || kind === 'hush' ? -0.4 : -0.1), `${kind} at ${low}`);
    const b = new Beast(kind);
    for (const state of ['idle', 'chase', 'wind', 'strike', 'rest', 'stagger', 'dead']) for (const name of ['swipe', 'pounce', 'cleave', 'bash', 'spit', 'slam', 'sweep', 'throw', 'snap', 'lunge', 'dive', 'spark', 'toll', 'hem', 'gore', 'stomp', 'charge', 'hammer', 'call', 'claw', 'chant', 'glide']) { b.update(1 / 60, { kind, state, move: { name }, x: 1, y: 2, z: 3, yaw: 1, stride: 1, hurt: 0.1, shield: 3, seen: true }); assert.ok(b.palette.every(Number.isFinite)); }
  }
});
