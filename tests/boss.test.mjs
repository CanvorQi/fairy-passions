import test from 'node:test';
import assert from 'node:assert/strict';
import { Mainland } from '../js/mainland.js';
import { Player } from '../js/player.js';
import { Combat, KINDS } from '../js/combat.js';

const world = new Mainland(), DT = 1 / 60;
const at = (x, z) => { const p = new Player({ x, z }); p.y = world.floor(x, z, 99); return p; };

// Someone who walks out of circles and dodges in time, with a party of level 12 to 14
for (const [kind, level] of [['hart', 12], ['warden', 13], ['hush', 14]]) test(`${kind} can be beaten, goes through its phases, and is not harmless`, () => {
  const c = new Combat(world, 9), camp = c.camps.find(k => k.kinds[0] === kind), p = at(camp.x, camp.z + 7); p.yaw = Math.PI;
  c.restart({ level, party: ['liora', 'seraphine', 'maren', 'fenna'], active: 'liora', grades: { liora: 4, seraphine: 4, maren: 4, fenna: 4 } }); const e = c.enemies.find(o => o.kind === kind), seen = {}; let t = 0, falls = 0;
  for (; t < 420 && e.state !== 'dead'; t += DT) {
    const foe = c.enemies.filter(o => o.state !== 'dead' && Math.hypot(o.x - e.x, o.z - e.z) < 25).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0], dx = foe.x - p.x, dz = foe.z - p.z, d = Math.hypot(dx, dz) || 1, zone = c.hazards.find(h => Math.hypot(h.x - p.x, h.z - p.z) < h.r + 0.6), k = Math.floor(t * 60);
    let m = d > 2 + KINDS[foe.kind].r ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }; if (zone) { const a = Math.atan2(p.x - zone.x, p.z - zone.z); m = { x: Math.sin(a), z: Math.cos(a) }; }
    if (!zone && d < 3.4 + KINDS[foe.kind].r) { p.yaw = Math.atan2(dx, dz); if (k % 9 === 0) { c.press(); c.release(); } } if (k % 40 === 0) c.skill(p); if (k % 50 === 0) c.burst(p); if (k % 300 === 0) c.swap((c.active + 1) % 4, p);
    if (foe.state === 'wind' && foe.t > foe.move.wind - 0.12 && k % 3 === 0 && d < 7) c.dodge(p, -dz / d, dx / d);
    const s = c.control(DT, p, m, [Math.sin(p.yaw), 0, Math.cos(p.yaw)]); p.step(DT, { ...m, ...(s.lock ? { x: 0, z: 0 } : {}), face: s.face }, world); c.update(DT, p);
    for (const o of c.events.splice(0)) { seen[o.type] = (seen[o.type] || 0) + 1; if (o.type === 'wiped') { falls++; c.heal(); } }
  }
  assert.equal(e.state, 'dead', `${kind} still has ${Math.round(e.hp)} of ${e.max} after ${Math.round(t)} s`);
  assert.equal(seen.phase, 2); assert.ok(seen.hurt > 0 && seen.erupt > 3); assert.ok(t > 25, `only ${t} s`); assert.ok([p.x, p.y, p.z].every(Number.isFinite));
});
