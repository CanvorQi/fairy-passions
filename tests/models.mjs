// Shared by the model tests. The cast is split over several files, because node runs those at the same time
import test from 'node:test';
import assert from 'node:assert/strict';
import { CAST, IDS } from '../js/cast.js';
import { VERTEX } from '../js/sculpt.js';
import { Actor } from '../js/actor.js';
import { ACTS } from '../js/moves.js';
import { placeWeapon } from '../js/weapons.js';

export function sound({ data, index }, bones, name) {
  const n = data.length / VERTEX; let low = 99, high = -99;
  assert.ok(n > 300 && n < 160000, `${name}: ${n} vertices`); assert.ok(index.every(i => i < n));
  for (let i = 0; i < n; i++) {
    const o = i * VERTEX, y = data[o + 1]; let sum = 0; for (let k = 0; k < VERTEX; k++) sum += data[o + k];
    if (!Number.isFinite(sum) || Math.abs(data[o + 16] + data[o + 17] + data[o + 18] + data[o + 19] - 1) > 1e-3 || Math.max(data[o + 12], data[o + 13], data[o + 14], data[o + 15]) >= bones) assert.fail(`${name}: vertex ${i} is broken`);
    low = Math.min(low, y); high = Math.max(high, y);
  }
  return [low, high];
}

export function figures(part, parts) {
  for (const id of IDS.filter((_, i) => i % parts === part)) test(`${CAST[id].name}'s mesh is sound and every way of moving gives a finite pose`, () => {
    const who = CAST[id], mesh = who.build(), { chains, count } = who.rig, [low, high] = sound(mesh, count, id);
    assert.ok(count <= 64, `${count} bones`); assert.ok(low > -0.03 && high > 1.65 && high < (id === 'odile' ? 1.98 : 1.85), `${low} to ${high}`);
    const a = new Actor(chains, count), go = s => { a.update(1 / 60, { x: 0, y: 0, z: 0, yaw: 0.4, mode: 'ground', speed: 0, vy: 0, climbing: [1, 0], slope: 0.2, ground: () => 0, ...s }); for (const armed of [true, false]) placeWeapon(a, who, armed, 1, 0.5); assert.ok(a.palette.every(Number.isFinite) && a.weapon.every(Number.isFinite), JSON.stringify(s)); };
    for (const mode of ['ground', 'air', 'glide', 'climb', 'swim']) for (const speed of [0, 1.7, 4.9, 7.6]) for (let k = 0; k < 12; k++) go({ x: k * 0.05, yaw: k * 0.05, mode, speed, vy: 1 - k * 0.2 });
    for (const name in ACTS) for (let t = 0; t <= 1; t += 0.05) go({ act: { name, t } });
  });
}
