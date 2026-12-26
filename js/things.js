// What moves and waits around the island besides enemies: townspeople, hens and wisps, and what F does where.
// No drawing here, so it can be tested in Node.
import { clamp, ease, wrapAngle } from './math.js';
import { CAST } from './cast.js';
import { FOLK } from './folk.js';
import { ITEMS, RECIPES } from './items.js';
import { QUESTS } from './quests.js';
import { BENCHES, BOARD, COOP, GEARS, HENS, LAMPS, LETTERS, POT, STONES, WISPS } from './places.js';
import { BRAZIERS, COAST_BENCHES, COAST_BOARD, COAST_POT, DOOR, JETTY, SHARDS, SPIRES, TABLETS } from './coast.js';

const LANDS = {
  isle: { letters: LETTERS, gears: GEARS, hens: HENS, wisps: WISPS, lamps: LAMPS, stones: STONES, benches: BENCHES, pot: POT, board: BOARD, braziers: [], spires: [], shards: [], tablets: [] },
  main: { letters: [], gears: [], hens: [], wisps: [], lamps: [], stones: [], benches: COAST_BENCHES, pot: COAST_POT, board: COAST_BOARD, braziers: BRAZIERS, spires: SPIRES, shards: SHARDS, tablets: TABLETS },
};
const ONLY = { isle: ['seals', 'hens', 'lamps', 'gears', 'letters', 'stones', 'lights', 'shrine', 'friends'], main: ['braziers', 'spires', 'shards', 'tablets', 'read', 'words'] };

const RUN = 2.6; // hens take anything faster than this for a fox
const VERBS = { sunroot: 'Pick', lakemint: 'Pick', amberberry: 'Pick', windbell: 'Pick', frostcap: 'Pick', ore: 'Mine' };
const away = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Things {
  constructor(world, combat) { this.combat = combat; this.enter(world); this.pressed = null; }
  enter(world) {
    const L = this.land = LANDS[world.id], ground = list => list.map(o => ({ ...o, y: world.height(o.x, o.z) })); this.world = world; this.people = [];
    this.letters = L.letters.map(l => ({ ...l, y: world.height(l.x, l.z) + l.up }));
    for (const k of ['gears', 'braziers', 'spires', 'shards', 'tablets', 'stones', 'lamps']) this[k] = ground(L[k]);
    if (this.journey) this.restart(this.journey); else this.gather();
  }
  // Where someone is at this point of the story: { land, x, z, yaw }
  spot(id) { const f = FOLK[id], q = s => this.journey?.quests[s.quest]; return (f.spots || []).filter(s => (s.always ? s.land === this.world.id : q(s) && (s.from == null || (!q(s).done && q(s).step >= s.from && q(s).step <= s.to)))).at(-1) || { land: f.land || 'isle', x: f.x, z: f.z, yaw: f.yaw }; }
  // Everyone who is in this land right now
  gather() {
    const w = this.world, now = Object.keys(FOLK).map(id => ({ id, ...this.spot(id) })).filter(s => s.land === w.id);
    this.people = now.map(({ id, x, z, yaw }) => { const old = this.people.find(o => o.id === id && o.from === x + z); return old || { id, f: FOLK[id], from: x + z, x, z, y: w.floor(x, z, 999), yaw, home: yaw, speed: 0, leg: 0, wait: 2 }; });
  }
  restart(journey) {
    this.journey = journey; this.gather();
    this.hens = this.land.hens.map(h => ({ ...h, y: 0, yaw: h.id, speed: 0, t: h.id, home: journey.hens.includes(h.id) || !journey.isActive('hens') ? COOP : h }));
    for (const h of this.hens) if (h.home === COOP) this.pen(h);
    this.wisps = this.land.wisps.map(w => { const done = journey.wisps.includes(w.id), [x, z] = w.way.at(done ? -1 : 0); return { ...w, done, i: 0, x, z, y: this.world.height(x, z) + 1.3 }; });
  }
  pen(h) { Object.assign(h, { home: COOP, x: COOP.x + Math.sin(h.id * 1.26) * 1.9, z: COOP.z + Math.cos(h.id * 1.26) * 1.9, fright: 0 }); }
  loose() { for (const h of this.hens) if (!this.journey.hens.includes(h.id)) Object.assign(h, { x: HENS[h.id].x, z: HENS[h.id].z, home: HENS[h.id] }); }

  // ---------- Every frame ----------

  update(dt, p, talking = null) {
    const w = this.world, ev = [];
    for (const o of this.people) {
      const d = away(o, p), way = o.f.walk, near = d < 5;
      if (d > 90) continue;
      let speed = 0, face = near && (d < 3 || o.id === talking) ? Math.atan2(p.x - o.x, p.z - o.z) : way ? o.yaw : o.home;
      if (way && o.id !== talking && d > 1.9) {
        const [gx, gz] = way[o.leg], r = Math.hypot(gx - o.x, gz - o.z);
        if (o.wait > 0) o.wait -= dt; else if (r < 0.15) { o.leg = (o.leg + 1) % way.length; o.wait = 2 + (o.leg * 7 + o.id.length) % 5; } else { face = Math.atan2(gx - o.x, gz - o.z); speed = o.f.pace || 1.15; }
      }
      const off = wrapAngle(face - o.yaw); o.yaw = wrapAngle(o.yaw + off * ease(speed ? 7 : 4, dt)); if (Math.abs(off) > 1) speed *= 0.2;
      o.speed += (speed - o.speed) * ease(8, dt);
      if (speed) { const [gx, gz] = way[o.leg], r = Math.hypot(gx - o.x, gz - o.z) || 1, k = Math.min(r, speed * dt) / r; o.x += (gx - o.x) * k; o.z += (gz - o.z) * k; }
      o.y = w.floor(o.x, o.z, o.y + 0.5);
      if (d < 0.6 && d > 1e-3) { p.x += (p.x - o.x) / d * (0.6 - d); p.z += (p.z - o.z) / d * (0.6 - d); }
    }
    for (const h of this.hens) {
      const d = away(h, p); if (d > 70) continue;
      const penned = h.home === COOP; h.t += dt; let speed = 0;
      if (!penned && d < 5.5 && p.speed > RUN) { if (h.fright === undefined || h.fright <= 0) ev.push({ type: 'cluck', x: h.x, z: h.z }); h.fright = 1.1; }
      h.fright = Math.max(0, (h.fright || 0) - dt);
      if (h.fright > 0) { const a = Math.atan2(h.x - p.x, h.z - p.z) + Math.sin(h.t * 5) * 0.6, far = away(h, h.home); h.yaw = wrapAngle(h.yaw + wrapAngle((far > 9 ? Math.atan2(h.home.x - h.x, h.home.z - h.z) : a) - h.yaw) * ease(12, dt)); speed = 4.4; }
      else if (Math.sin(h.t * 0.9 + h.id * 2) > 0.35) { if (away(h, h.home) > (penned ? 2.4 : 2)) h.yaw = wrapAngle(h.yaw + wrapAngle(Math.atan2(h.home.x - h.x, h.home.z - h.z) - h.yaw) * ease(3, dt)); else h.yaw = wrapAngle(h.yaw + Math.sin(h.t * 0.7 + h.id) * dt * 1.5); speed = 0.45; }
      h.speed = speed; h.x += Math.sin(h.yaw) * speed * dt; h.z += Math.cos(h.yaw) * speed * dt; w.push(h, 0.2, 0.5); h.y = w.height(h.x, h.z);
    }
    for (const s of this.wisps) {
      if (s.done) continue;
      const [gx, gz] = s.way[s.i], r = Math.hypot(gx - s.x, gz - s.z);
      if (r > 0.2) { const k = Math.min(1, 6.5 * dt / r); s.x += (gx - s.x) * k; s.z += (gz - s.z) * k; }
      else if (s.i === s.way.length - 1) { s.done = true; this.journey.find('wisps', s.id); ev.push({ type: 'home', x: s.x, y: s.y, z: s.z }); }
      else if (away(s, p) < 4.5) { s.i++; ev.push({ type: 'lead', x: s.x, y: s.y, z: s.z, i: s.i }); }
      s.y += (Math.max(0, w.height(s.x, s.z)) + 1.3 - s.y) * ease(5, dt);
    }
    return ev;
  }

  // ---------- Within reach ----------

  guarded(c) { return c.camp != null && this.combat.camps[c.camp].wait <= 0; }
  visible(c) { return c.wisp == null || this.journey.wisps.includes(c.wisp); }
  // The nearest thing F would act on: { kind, ref, text }
  within(p) {
    const j = this.journey, L = this.land, list = [], put = (o, reach, kind, text, ref = o, y = o.y ?? this.world.height(o.x, o.z)) => { const d = away(o, p); if (d < reach && Math.abs(p.y - y) < 2.4) { const turn = d < 0.5 ? 0 : Math.abs(wrapAngle(Math.atan2(o.x - p.x, o.z - p.z) - p.yaw)); list.push({ kind, ref, text, score: d + clamp(turn - 0.6, 0, 3) * 0.5 }); } };
    for (const o of this.people) put(o, 2.6, 'folk', `Talk to ${o.f.name}`);
    for (const c of this.world.chests) if (!j.chests.includes(c.id) && this.visible(c)) put(c, 2, 'chest', this.guarded(c) ? 'Locked while its guards are near' : c.tier > 1 ? 'Open the rich chest' : 'Open the chest');
    for (const h of this.world.herbs) if (Math.abs(h.x - p.x) < 2 && j.grown(h)) put(h, 1.7, 'herb', `${VERBS[h.kind]} ${ITEMS[h.kind].name}`);
    if (j.step('lamps')?.lamps) for (const l of this.lamps) if (!j.lamps.includes(l.id)) put(l, 1.9, 'lamp', 'Light the lamp');
    if (j.step('hens')?.hens) for (const h of this.hens) if (!j.hens.includes(h.id)) put(h, 1.5, 'hen', 'Pick up the hen');
    if (j.step('mill')?.gears) for (const g of this.gears) if (!j.gears.includes(g.id)) put(g, 1.9, 'gear', 'Take the brass gear');
    if (j.step('letters')?.letters) for (const l of this.letters) if (!j.letters.includes(l.id) && l.up < 2) put(l, 1.8, 'letter', 'Pick up the letter');
    if (j.step('court')?.braziers) for (const b of this.braziers) if (!j.braziers.includes(b.id)) put(b, 2.1, 'brazier', 'Light the beacon');
    if (j.step('gate')?.spires) for (const s of this.spires) if (!j.spires.includes(s.id)) put(s, 2.2, 'spire', 'Turn the lightning rod away');
    if (j.step('glass')?.shards) for (const s of this.shards) if (!j.shards.includes(s.id)) put(s, 1.9, 'shard', 'Pick up the storm glass');
    if (j.step('name')?.words && this.world.id === 'main') put({ x: DOOR.x, z: DOOR.z + 1 }, 4, 'door', 'Speak at the door');
    for (const s of this.stones) put(s, 2, 'stone', 'Read the inscription'); for (const s of this.tablets) put(s, 2, 'tablet', 'Read the inscription');
    for (const b of L.benches) put(b, 1.5, 'bench', 'Sit down for a while');
    put(L.pot, 2, 'pot', 'Cook'); put(L.board, 2.2, 'board', 'Read the notices');
    return list.sort((a, b) => a.score - b.score)[0] || null;
  }
  // Letters in the air are caught by flying through them
  caught(p) { const j = this.journey; return j.step('letters')?.letters ? this.letters.find(l => !j.letters.includes(l.id) && l.up >= 2 && Math.hypot(l.x - p.x, l.y - p.y - 0.9, l.z - p.z) < 1.6) : null; }

  // ---------- Where a quest leads ----------

  // The nearest place that helps with the current step, or null
  goal(id, p, friends = [], lights = []) {
    const j = this.journey, s = j.step(id), w = this.world; if (!s) return null;
    const best = list => { const o = list.reduce((a, b) => (!a || away(b, p) < away(a, p) ? b : a), null); return o && { x: o.x, z: o.z, y: o.y ?? w.height(o.x, o.z), high: o.high ?? 1.4 }; }, left = (list, kind) => best(list.filter(o => !j[kind].includes(o.id)));
    const ferry = () => { const f = this.people.find(o => o.id === 'ferry') || { x: JETTY[w.id].x, z: JETTY[w.id].z0 }; return best([{ ...f, high: 2 }]); }; // the way to the other shore
    if (s.talk) return !j.has(s.give || {}) ? this.wanted(s.give, p, best) || ferry() : best([...this.people, ...friends].filter(o => o.id === s.talk).map(o => ({ ...o, high: 2 * (o.f?.height || 1) }))) || ferry();
    const only = Object.keys(ONLY).find(k => ONLY[k].some(n => s[n] != null)); if ((s.land && s.land !== w.id) || (only && only !== w.id) || (s.goto && (s.land || 'isle') !== w.id)) return ferry();
    if (s.goto) return best([{ x: s.goto[0], z: s.goto[1], y: Math.max(0, w.height(s.goto[0], s.goto[1])), high: 3 }]);
    if (s.kill) return best(this.combat.camps.filter(c => (c.wait <= 0 || c.boss) && c.kinds.includes(s.kill[0]))) || (this.combat.camps.some(c => c.kinds.includes(s.kill[0])) ? null : ferry());
    if (s.friends) return best(friends.filter(f => f.element !== 'Frost' && f.element !== 'Storm' && !this.combat.roster.some(m => CAST[m.id].element === f.element)));
    if (s.lights) return best(lights.map(l => ({ ...l, high: 0.6 })));
    if (s.shrine) return best([{ ...w.shrine, high: 0.8 }]);
    if (s.cook) return best([this.land.pot]);
    if (s.have) return this.wanted(s.have, p, best) || ferry();
    if (s.words) return best([{ x: DOOR.x, z: DOOR.z, high: 4 }]); if (s.read != null) return best(this.tablets.filter(t => t.id === s.read).map(o => ({ ...o, high: 2 })));
    for (const [k, high] of [['braziers', 2], ['spires', 4], ['shards', 0.8], ['tablets', 2]]) if (s[k]) return left(this[k].map(o => ({ ...o, high })), k);
    if (s.seals) return left(w.seals.map(o => ({ ...o, high: 2 })), 'seals'); if (s.hens) return left(this.hens.map(h => ({ ...h, high: 0.8 })), 'hens');
    if (s.lamps) return left(this.lamps.map(o => ({ ...o, high: 3.4 })), 'lamps'); if (s.gears) return left(this.gears, 'gears'); if (s.letters) return left(this.letters.map(l => ({ ...l, high: 0.5 })), 'letters');
    return s.stones ? left(this.stones.map(o => ({ ...o, high: 2 })), 'stones') : null;
  }
  wanted(need, p, best) { // where the missing things grow or who drops them
    const j = this.journey, k = Object.keys(need).find(i => j.count(i) < need[i]);
    if (RECIPES[k]) return best([this.land.pot]); if (k === 'cinder') return best(this.combat.camps.filter(c => c.wait <= 0 && c.kinds.includes('moth')));
    return best(this.world.herbs.filter(h => h.kind === k && j.grown(h)));
  }
  // '!' or '?' over someone's head
  mark(id) { const b = this.journey.business(id); return b ? { sign: b.kind === 'offer' ? '!' : '?', main: !!QUESTS[b.id].main } : null; }
}
