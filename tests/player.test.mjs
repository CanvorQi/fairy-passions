import test from 'node:test';
import assert from 'node:assert/strict';
import { START, World } from '../js/world.js';
import { Player } from '../js/player.js';

const world = new World();
const at = (x, z, yaw = 0) => { const p = new Player({ x, z, yaw }); p.y = world.height(x, z); return p; };
const go = (p, seconds, input, stop = () => false) => { for (let t = 0; t < seconds && !stop(p); t += 1 / 60) p.step(1 / 60, { x: 0, z: 0, ...(typeof input === 'function' ? input(t, p) : input) }, world); return p; };

test('the island has dry, level ground at the start and sea around it', () => {
  assert.ok(world.height(START.x, START.z) > 3);
  assert.ok(Math.hypot(...world.slope(START.x, START.z)) < 0.3);
  for (let a = 0; a < 6.28; a += 0.3) assert.ok(world.height(Math.sin(a) * 178, Math.cos(a) * 178) < -1, `sea at ${a}`);
});

test('running covers ground and sprinting drains stamina', () => {
  const a = go(at(4, 98), 2, { z: -1 }), b = go(at(4, 98), 2, { z: -1, sprint: true });
  assert.equal(a.mode, 'ground');
  assert.ok(98 - a.z > 7 && b.z < a.z - 2);
  assert.ok(b.stamina < 80 && a.stamina === 100);
});

test('a jump leaves the ground and lands again', () => {
  const p = at(4, 98); let top = 0;
  go(p, 2, t => ({ jump: t === 0 }), q => { top = Math.max(top, q.y - world.height(q.x, q.z)); return false; });
  assert.ok(top > 1 && top < 1.6, `jump height ${top}`);
  assert.equal(p.mode, 'ground');
});

test('the needle can be climbed to the top', () => {
  const p = at(92, -28), foot = p.y; let climbed = false;
  go(p, 60, () => { p.stamina = 100; return { x: 92 - p.x, z: -46 - p.z }; }, q => { climbed ||= q.mode === 'climb'; return q.mode === 'ground' && q.y > foot + 30; });
  assert.ok(climbed, 'never grabbed the wall');
  assert.ok(p.y > foot + 30, `stuck at ${p.y - foot} m, ${p.mode}`);
});

test('the slope up to Windrest Heights can be walked', () => {
  const p = at(40, -14); const route = [[36, -44], [14, -56], [-6, -52]];
  go(p, 40, () => { const [x, z] = route[0]; if (Math.hypot(x - p.x, z - p.z) < 1.5 && route.length > 1) route.shift(); return { x: x - p.x, z: z - p.z }; }, q => { assert.notEqual(q.mode, 'climb'); return route.length === 1 && Math.hypot(q.x + 6, q.z + 52) < 2; });
  assert.ok(Math.hypot(p.x + 6, p.z + 52) < 2, `stopped at ${p.x}, ${p.z}`);
});

test('gliding falls slowly, and an updraft lifts', () => {
  const p = at(24, 2); p.y += 3; p.mode = 'glide';
  go(p, 1.5, {});
  assert.ok(p.vy > 3);
  const q = at(4, 98); q.y += 30; q.mode = 'glide';
  go(q, 3, { z: -1 });
  assert.equal(q.mode, 'glide'); assert.ok(q.vy > -2.5 && q.z < 85);
});

test('the lake is deep enough to swim, and one can walk out', () => {
  const p = go(at(60, 34), 1, {});
  assert.equal(p.mode, 'swim');
  go(p, 30, { x: 0, z: 1 }, q => q.mode === 'ground' && q.y > 0.5);
  assert.equal(p.mode, 'ground');
});

test('solid things cannot be walked through', () => {
  const s = world.solids.find(o => o.top - o.base > 5 && o.r < 0.6), p = at(s.x, s.z + 3);
  go(p, 1.5, { z: -1 });
  assert.ok(Math.hypot(p.x - s.x, p.z - s.z) >= s.r);
});

test('lights float above ground and waystones stand on dry land', () => {
  assert.equal(world.lights.length, 12);
  for (const l of world.lights) assert.ok(l.y > world.height(l.x, l.z) + 0.9 && l.y > 0);
  for (const w of world.waystones) assert.ok(w.y > 2);
});

test('nothing grows on the shrine or the ruins', () => {
  for (const o of [...world.trees, ...world.rocks]) for (const [x, z] of [[-30, -66], [-76, 34]]) assert.ok(Math.hypot(o.x - x, o.z - z) > 8, `${o.x}, ${o.z}`);
});

test('random play never leaves the player broken or underground', () => {
  let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let k = 0; k < 14; k++) {
    const p = at(START.x, START.z); let a = 0;
    go(p, 60, () => { if (r() < 0.02) a = r() * 6.28; return { x: Math.sin(a), z: Math.cos(a), jump: r() < 0.02, sprint: r() < 0.5, drop: r() < 0.002 }; }, q => {
      assert.ok([q.x, q.y, q.z, q.vx, q.vy, q.vz].every(Number.isFinite));
      assert.ok(q.y > world.height(q.x, q.z) - 1.1, `${q.mode} ${q.y - world.height(q.x, q.z)} below at ${q.x}, ${q.z}`);
      return false;
    });
  }
});

test('every light can be reached', () => {
  const w = new World(), DT = 1 / 60, gap = (p, l) => Math.hypot(l.x - p.x, l.y - p.y - 0.9, l.z - p.z);
  // Steers over the light; jumps whenever she stands, or folds her wings above it
  const go = (l, from, mode) => {
    const p = new Player(from); p.y = from.y ?? w.floor(p.x, p.z, 999); p.mode = mode; let best = 99;
    for (let k = 0; k < 60 * 40 && best > 1.3; k++) {
      const dx = l.x - p.x, dz = l.z - p.z, d = Math.hypot(dx, dz), s = d > 0.2 ? Math.min(1, d) / d : 0;
      p.step(DT, { x: dx * s, z: dz * s, jump: p.mode === 'ground' && k % 50 === 10, drop: p.mode === 'glide' && d < 1 && p.y > l.y && !w.draft(p.x, p.y, p.z) }, w); best = Math.min(best, gap(p, l));
    }
    return best;
  };
  for (const l of w.lights) {
    const tries = [0, 1, 2, 3].map(a => go(l, { x: l.x + Math.sin(a * 1.57) * 2, z: l.z + Math.cos(a * 1.57) * 2 }, 'ground'));
    for (const u of w.updrafts) tries.push(go(l, { x: u.x, z: u.z, y: w.height(u.x, u.z) + u.top - 2 }, 'glide'));
    assert.ok(Math.min(...tries) < 1.35, `light ${l.id}: ${Math.min(...tries).toFixed(2)} m away at best`);
  }
});
