// The rules of a fight: party, attacks, elements, enemies, projectiles and lasting effects.
// Nothing here draws or makes sound; `events` tells the rest of the game what happened.
import { clamp, ease, lerp, rng, wrapAngle } from './math.js';
import { CAST, IDS, PARTY } from './cast.js';
import { BURSTS, MOVES, SKILLS } from './moves.js';
import { GRADES, GRADE_GAIN } from './items.js';

export const KINDS = {
  bramble: { name: 'Bramblekin', hp: 420, attack: 46, defence: 20, speed: 3.6, r: 0.42, tall: 1.05, poise: 1, xp: 22, sight: 15, weak: 'Ember', aura: 'Bloom' },
  guard: { name: 'Hollow Guard', hp: 1250, attack: 82, defence: 60, speed: 2.1, r: 0.5, tall: 2.0, poise: 6, xp: 60, sight: 16, shield: 6 },
  moth: { name: 'Cindermoth', hp: 520, attack: 54, defence: 15, speed: 3.4, r: 0.5, tall: 0.9, poise: 2, xp: 34, sight: 20, fly: 2.0, weak: 'Tide', aura: 'Ember' },
  cairn: { name: 'Cairn', hp: 4200, attack: 130, defence: 90, speed: 1.7, r: 1.15, tall: 2.9, poise: 18, xp: 180, sight: 18, weak: 'Tide' },
  // The mainland. keep: the distance it likes, boss: a name of its own and a bar across the screen
  wolf: { name: 'Rimefang', hp: 560, attack: 62, defence: 25, speed: 5.2, r: 0.45, tall: 1.1, poise: 2, xp: 40, sight: 20, weak: 'Ember', aura: 'Frost' },
  kite: { name: 'Stormkite', hp: 640, attack: 66, defence: 20, speed: 4.4, r: 0.6, tall: 0.9, poise: 2, xp: 46, sight: 22, fly: 2.4, weak: 'Bloom', aura: 'Storm' },
  muffle: { name: 'Muffled One', hp: 900, attack: 70, defence: 40, speed: 1.9, r: 0.45, tall: 1.95, poise: 4, xp: 62, sight: 20, keep: 8.5 },
  hart: { name: 'The Hoarhart', title: 'It carries winter on its back', hp: 19000, attack: 120, defence: 80, speed: 3.4, r: 1.2, tall: 3.2, poise: 34, xp: 350, sight: 19, weak: 'Ember', aura: 'Frost', boss: true },
  warden: { name: 'The Unrelieved', title: 'Last guard of the Storm Gate', hp: 26000, attack: 140, defence: 110, speed: 2.5, r: 1.1, tall: 4.1, poise: 40, xp: 450, sight: 17, weak: 'Bloom', aura: 'Storm', shield: 24, boss: true },
  hush: { name: 'The Hush', title: 'It has her voice and her name', hp: 32000, attack: 145, defence: 90, speed: 3.0, r: 0.9, tall: 3.6, poise: 38, xp: 700, sight: 17, keep: 5, boss: true },
};
// wind: warning, hit: moment of impact after it, rest: pause afterwards. from/to: distance at which it is used
// dash: runs through whoever stands in the way, for `time` seconds. marks: circles that burst after `delay`. fan: that many shots at once.
// call: helpers, up to [kind, n]. phase: only once a boss has lost a third (1) or two thirds (2) of its health
const ATTACKS = {
  bramble: [{ name: 'swipe', wind: 0.55, hit: 0.1, rest: 0.9, from: 0, to: 1.7, reach: 1.9, arc: 1.9, power: 0.8, step: 3 }, { name: 'pounce', wind: 0.6, hit: 0.42, rest: 1.1, from: 2.6, to: 6, reach: 1.5, arc: 6.3, power: 1.1, leap: true }],
  guard: [{ name: 'cleave', wind: 0.85, hit: 0.14, rest: 1.3, from: 0, to: 2.7, reach: 3.1, arc: 2.3, power: 1.2, step: 5 }, { name: 'bash', wind: 0.55, hit: 0.12, rest: 1.0, from: 0, to: 2.0, reach: 2.2, arc: 1.4, power: 0.7, step: 8 }],
  moth: [{ name: 'spit', wind: 0.75, hit: 0.05, rest: 1.7, from: 0, to: 15, shot: 'bolt', power: 0.9 }],
  cairn: [{ name: 'slam', wind: 1.15, hit: 0.12, rest: 1.7, from: 0, to: 4.4, ring: 4.6, power: 1.3 }, { name: 'sweep', wind: 0.9, hit: 0.18, rest: 1.4, from: 0, to: 3.6, reach: 4, arc: 3, power: 1.0, step: 3 }, { name: 'throw', wind: 1.1, hit: 0.1, rest: 1.6, from: 7, to: 20, shot: 'rock', power: 1.0 }],
  wolf: [{ name: 'snap', wind: 0.45, hit: 0.1, rest: 0.8, from: 0, to: 1.6, reach: 1.7, arc: 1.7, power: 0.8, step: 4 }, { name: 'lunge', wind: 0.55, hit: 0.4, rest: 1.0, from: 2.4, to: 7, reach: 1.6, arc: 6.3, power: 1.1, leap: true }],
  kite: [{ name: 'dive', wind: 0.7, hit: 0.05, rest: 1.4, from: 2, to: 13, dash: 13, time: 0.75, power: 1.0, el: 'Storm' }, { name: 'spark', wind: 0.7, hit: 0.05, rest: 1.6, from: 3, to: 15, shot: 'bolt', fan: 1, power: 0.8, el: 'Storm' }],
  muffle: [{ name: 'toll', wind: 0.9, hit: 0.1, rest: 2.2, from: 3, to: 17, marks: 1, r: 2.4, delay: 1.0, power: 1.1, el: 'Physical' }, { name: 'hem', wind: 0.7, hit: 0.1, rest: 1.5, from: 0, to: 3, ring: 3.2, power: 0.8 }],
  hart: [{ name: 'gore', wind: 0.75, hit: 0.14, rest: 1.1, from: 0, to: 3.2, reach: 3.6, arc: 2.6, power: 1.0, step: 5 }, { name: 'stomp', wind: 1.0, hit: 0.14, rest: 1.4, from: 0, to: 5.5, ring: 6, power: 1.2 }, { name: 'charge', wind: 1.1, hit: 0.02, rest: 1.7, from: 5, to: 22, dash: 15, time: 1.15, power: 1.3, el: 'Frost' }, { name: 'stomp', wind: 0.9, hit: 0.14, rest: 1.5, from: 0, to: 20, marks: 5, spread: 5.5, r: 2.2, delay: 1.0, power: 0.9, el: 'Frost', phase: 1 }, { name: 'howl', wind: 1.0, hit: 0.1, rest: 1.2, from: 3, to: 20, call: ['wolf', 2], phase: 1 }],
  warden: [{ name: 'hammer', wind: 1.05, hit: 0.14, rest: 1.5, from: 0, to: 4.6, ring: 5, power: 1.3 }, { name: 'sweep', wind: 0.85, hit: 0.18, rest: 1.2, from: 0, to: 3.8, reach: 4.6, arc: 3.2, power: 1.0, step: 4 }, { name: 'charge', wind: 0.95, hit: 0.02, rest: 1.6, from: 5, to: 20, dash: 13, time: 0.95, power: 1.2, el: 'Storm' }, { name: 'call', wind: 1.1, hit: 0.1, rest: 1.4, from: 0, to: 22, marks: 4, spread: 4.5, r: 2.3, delay: 0.95, power: 1.0, el: 'Storm', phase: 1 }, { name: 'call', wind: 1.2, hit: 0.1, rest: 1.5, from: 0, to: 22, marks: 9, line: true, r: 1.9, delay: 0.8, power: 1.1, el: 'Storm', phase: 2 }],
  hush: [{ name: 'claw', wind: 0.65, hit: 0.14, rest: 0.9, from: 0, to: 3, reach: 3.6, arc: 2.6, power: 1.0, step: 6 }, { name: 'chant', wind: 0.9, hit: 0.05, rest: 1.3, from: 3, to: 22, shot: 'bolt', fan: 7, power: 0.8, el: 'Frost' }, { name: 'chant', wind: 0.9, hit: 0.1, rest: 1.3, from: 0, to: 22, marks: 4, spread: 5, r: 2.4, delay: 1.0, power: 1.0, el: 'Physical' }, { name: 'glide', wind: 0.7, hit: 0.02, rest: 1.1, from: 5, to: 20, dash: 16, time: 0.8, power: 1.1, el: 'Physical', phase: 1 }, { name: 'gather', wind: 1.1, hit: 0.1, rest: 1.2, from: 0, to: 22, call: ['muffle', 2], phase: 1 }, { name: 'silence', wind: 1.7, hit: 0.14, rest: 2.2, from: 0, to: 12, ring: 8.5, power: 1.5, phase: 2 }],
};
// [x, z, level, enemies]
export const CAMPS = [
  [8, 60, 1, ['bramble', 'bramble', 'bramble']], [40, 100, 2, ['bramble', 'bramble', 'moth']], [-52, 38, 2, ['guard', 'bramble', 'bramble']], [-86, 22, 3, ['guard', 'moth']], [88, 52, 3, ['moth', 'moth', 'bramble', 'bramble']],
  [42, -18, 3, ['guard', 'guard']], [-8, -34, 4, ['bramble', 'bramble', 'bramble', 'moth']], [76, -30, 4, ['guard', 'moth', 'moth']], [-110, -18, 5, ['cairn']], [2, -72, 5, ['cairn', 'bramble', 'bramble']],
];
export const MAX_LEVEL = 30;
const RESPAWN = 240, ANYWHERE = () => true;
export const needed = level => 60 + level * 45;
const near = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Combat {
  constructor(world, seed = 77) { this.world = world; this.rand = rng(seed); this.events = []; this.marks = []; this.havens = []; this.gate = ANYWHERE; this.restart(); }
  // Another land: its enemies, and nothing left over from the last one
  enter(world) { this.world = world; Object.assign(this, { shots: [], zones: [], hazards: [], act: null, step: 0, holding: false, aim: 0, danger: 0, target: null, plunging: false, marks: [] }); this.muster(); }
  muster() {
    this.enemies = []; this.camps = (this.world.camps || CAMPS).map(([x, z, level, kinds, when], i) => ({ i, x, z, level, kinds, when, wait: 0, boss: !!KINDS[kinds[0]].boss }));
    this.camps.forEach(c => { if (c.boss && !this.gate(c)) c.wait = 1; else this.populate(c); });
  }
  // The boss who is fighting, if any
  get boss() { return this.enemies.find(e => KINDS[e.kind].boss && e.seen && e.state !== 'dead') || null; }

  restart(save = {}) {
    Object.assign(this, { level: clamp(save.level || 1, 1, MAX_LEVEL), xp: Math.max(0, save.xp || 0), shots: [], zones: [], hazards: [], act: null, step: 0, buffer: 0, hold: 0, holding: false, aim: 0, sinceAct: 9, swapWait: 0, safe: 0, slow: 0, infused: 0, infusedBy: null, infusedEl: null, ward: null, dashAct: 0, danger: 0, armed: 0, target: null, plunging: false, grades: {}, boost: {} });
    for (const id of IDS) this.grades[id] = clamp(Math.floor(save.grades?.[id] || 0), 0, GRADES.length);
    const known = IDS.filter(i => (save.roster || save.party || ['liora']).includes(i)), ids = known.length ? known : ['liora'], with4 = [...new Set(save.party || ids)].filter(i => ids.includes(i)).slice(0, PARTY), active = with4.includes(save.active) ? save.active : with4[0] || ids[0];
    // Everyone who has joined, and the few who are along right now
    this.roster = ids.map(id => { const m = { id, max: this.maxHp(id), energy: 0, skill: 0, burst: 0 }; m.hp = clamp((save.health?.[id] ?? 1), 0, 1) * m.max; return m; });
    this.party = (with4.length ? with4 : [ids[0]]).map(id => this.member(id));
    this.active = this.party.findIndex(m => m.id === active);
    if (!this.me.hp) this.active = Math.max(0, this.party.findIndex(m => m.hp > 0));
    if (!this.me.hp) this.heal();
    this.muster();
  }
  saved() { return { level: this.level, xp: this.xp, roster: this.roster.map(m => m.id), party: this.party.map(m => m.id), active: this.me.id, health: Object.fromEntries(this.roster.map(m => [m.id, m.hp / m.max])), grades: { ...this.grades } }; }

  member(id) { return this.roster.find(m => m.id === id); }
  get me() { return this.party[this.active]; }
  get who() { return CAST[this.me.id]; }
  grow() { return 1 + (this.level - 1) * 0.09; }
  maxHp(id) { return Math.round(CAST[id].hp * this.grow()); }
  attackOf(id) { return CAST[id].attack * this.grow() * (1 + this.grades[id] * GRADE_GAIN) * (1 + (this.boost.attack?.by || 0)); }
  defenceOf(id) { return CAST[id].defence * this.grow() * (1 + (this.boost.defence?.by || 0)); }
  emit(type, o = {}) { this.events.push({ type, ...o }); }

  join(id) {
    if (this.member(id)) return;
    const max = this.maxHp(id), m = { id, max, hp: max, energy: 0, skill: 0, burst: 0 };
    this.roster.push(m); this.roster.sort((a, b) => IDS.indexOf(a.id) - IDS.indexOf(b.id)); if (this.party.length < PARTY) this.party.push(m);
  }
  // Who travels along, in this order. False if that is not possible
  setParty(ids) {
    const list = [...new Set(ids)].map(id => this.member(id)).filter(Boolean).slice(0, PARTY), on = this.me.id;
    if (!list.some(m => m.hp > 0) || this.act?.burst) return false;
    this.party = list; this.active = list.findIndex(m => m.id === on && m.hp > 0);
    if (this.active < 0) { this.active = list.findIndex(m => m.hp > 0); this.act = null; this.step = 0; this.aim = 0; this.holding = false; this.emit('swap', { id: this.me.id }); }
    return true;
  }
  heal(share = 1, who = this.roster) { for (const m of who) if (share === 1 || m.hp > 0) m.hp = Math.min(m.max, m.hp + m.max * share); }

  populate(c) { c.kinds.forEach((kind, k) => { const a = k / c.kinds.length * 6.283 + c.i, d = c.kinds.length > 1 ? 2.6 : 0; this.spawn(c, kind, k, c.x + Math.sin(a) * d, c.z + Math.cos(a) * d); }); }
  spawn(c, kind, k, x, z) {
      const K = KINDS[kind], hp = Math.round(K.hp * (1 + (c.level - 1) * 0.16));
      const e = { kind, camp: c, level: c.level, x, z, y: 0, vx: 0, vz: 0, vy: 0, yaw: this.rand() * 6.28, home: [x, z], hp, max: hp, state: 'idle', t: this.rand() * 3, seen: false, aura: null, root: 0, burn: 0, hurt: 0, flash: 0, poise: K.poise, shield: K.shield || 0, mend: 0, wait: 1 + this.rand(), stride: 0, id: `${c.i}.${k}` };
      this.world.push(e, K.r); e.y = this.world.floor(e.x, e.z, 999) + (K.fly || 0);
      this.enemies.push(e); return e;
  }

  // ---------- Damage ----------

  // o: { mult, el, blow, from: [x, z], by, heavy, skill, plain (no reactions) }
  strike(e, o) {
    if (e.state === 'dead') return 0;
    const K = KINDS[e.kind], from = o.from || [e.x, e.z];
    if (e.shield > 0 && !['strike', 'rest', 'stagger'].includes(e.state)) { // a raised shield covers the front
      const a = Math.abs(wrapAngle(Math.atan2(from[0] - e.x, from[1] - e.z) - e.yaw));
      if (a < 1.15 && !o.zone) {
        e.shield -= o.heavy || o.skill ? 3 : CAST[o.by || this.me.id].weapon === 'Greatsword' ? 2 : 1; e.mend = 8; this.wake(e);
        this.emit('block', { x: e.x + Math.sin(e.yaw) * 0.6, y: e.y + 1.2, z: e.z + Math.cos(e.yaw) * 0.6 });
        if (e.shield <= 0) { this.stagger(e, 3); this.emit('break', { x: e.x, y: e.y + 1.2, z: e.z }); }
        return 0;
      }
    }
    let amount = this.attackOf(o.by || this.me.id) * o.mult * (e.frail > 0 ? 1.3 : 1), name = null;
    const shatter = e.frozen > 0 && o.heavy;
    if (o.el && o.el !== 'Physical') { if (!o.plain) { const r = this.react(e, o); amount *= r.times; name = r.name; } if (K.weak === o.el) amount *= 1.4; if (K.aura === o.el) amount *= 0.6; }
    if (shatter) { e.frozen = 0; amount *= 1.5; name = 'Shatter'; }
    const crit = this.rand() < 0.12;
    amount = Math.round(amount * (crit ? 1.7 : 1) * (e.state === 'stagger' ? 1.25 : 1) * (0.94 + this.rand() * 0.12) * 100 / (100 + K.defence * (e.weak > 0 ? 0.5 : 1)));
    e.hp -= amount; e.hurt = K.boss ? 0.05 : 0.18; e.flash = 1; this.wake(e);
    const phase = K.boss ? (e.hp < e.max / 3 ? 2 : e.hp < e.max * 2 / 3 ? 1 : 0) : 0; if (phase > (e.phase || 0) && e.hp > 0) { e.phase = phase; this.emit('phase', { x: e.x, y: e.y + K.tall * 0.6, z: e.z, el: K.aura || 'Tide', r: 7 }); }
    const d = Math.hypot(e.x - from[0], e.z - from[1]) || 1, blow = (o.blow || 0) * (K.poise > 10 ? 0.12 : K.poise > 4 ? 0.5 : 1);
    e.vx += (e.x - from[0]) / d * blow; e.vz += (e.z - from[1]) / d * blow;
    e.poise -= o.heavy || o.skill ? 3 : 1;
    if (e.poise <= 0) this.stagger(e, K.boss ? 4.2 : K.poise > 10 ? 3.2 : K.poise > 4 ? 1.4 : 0.42);
    this.emit('hit', { x: e.x, y: e.y + K.tall * 0.62, z: e.z, amount, el: o.el || 'Physical', crit, name, heavy: o.heavy || o.skill });
    if (!o.zone) { this.charge(o.skill ? 3 : 2.2); for (const z of this.zones) if (z.kind === 'debt' && near(e, z) < z.r + K.r) z.count++; }
    if (e.hp <= 0) this.kill(e);
    return amount;
  }
  stagger(e, t) { if (e.frozen > t) { e.poise = KINDS[e.kind].poise; return; } e.state = 'stagger'; e.t = 0; e.hold = t; e.poise = KINDS[e.kind].poise; }
  wake(e) { for (const o of this.enemies) if (o.camp === e.camp) o.seen = true; }
  charge(n) { this.party.forEach((m, i) => { if (m.hp > 0) m.energy = Math.min(CAST[m.id].energy, m.energy + n * (i === this.active ? 1 : 0.55)); }); }
  kill(e) {
    const K = KINDS[e.kind]; e.state = 'dead'; e.t = 0; e.hp = 0;
    this.charge(9); this.emit('die', { x: e.x, y: e.y + K.tall / 2, z: e.z, kind: e.kind });
    this.gain(Math.round(K.xp * (1 + (e.level - 1) * 0.25)));
    if (K.boss) { this.hazards = []; for (const o of this.enemies) if (o.camp === e.camp && o !== e && o.state !== 'dead') { o.state = 'dead'; o.t = 0; o.hp = 0; } } // whoever it called goes with it
    if (this.enemies.every(o => o.camp !== e.camp || o.state === 'dead')) { e.camp.wait = RESPAWN; this.emit('clear', { x: e.camp.x, z: e.camp.z }); }
  }
  gain(xp) {
    this.xp += xp;
    while (this.level < MAX_LEVEL && this.xp >= needed(this.level)) {
      this.xp -= needed(this.level); this.level++;
      for (const m of this.roster) { const max = this.maxHp(m.id); if (m.hp > 0) m.hp = Math.min(max, m.hp + max - m.max + max * 0.25); m.max = max; }
      this.emit('level', { level: this.level });
    }
  }
  // Food: { heal, all, revive, boost, by, time }. False if it would change nothing
  eat(use, id) {
    const m = this.member(id);
    if (use.boost) { this.boost[use.boost] = { by: use.by, left: use.time }; return true; }
    if (use.revive) { if (!m || m.hp > 0) return false; m.hp = Math.round(m.max * use.revive); return true; }
    const who = (use.all ? this.party : [m]).filter(q => q && q.hp > 0 && q.hp < q.max); if (!who.length) return false;
    this.heal(use.heal, who); return true;
  }

  // An element on an enemy waits for a second one
  react(e, { el, by }) {
    const a = e.aura?.el || KINDS[e.kind].aura, pair = [a, el].sort().join('+'), none = { times: 1, name: null };
    if (!a || a === el) { if (el !== 'Gale') e.aura = { el, t: 7 }; return none; }
    if (el === 'Gale') { // carries what is already there to everyone near
      if ((e.scatter || 0) > 0) return none;
      e.scatter = 1.2;
      for (const o of this.enemies) if (o !== e && o.state !== 'dead' && near(o, e) < 5) { o.scatter = 1.2; this.strike(o, { mult: 0.7, el: a, by, from: [e.x, e.z], blow: 2, zone: true }); }
      this.emit('ring', { x: e.x, y: e.y + 0.6, z: e.z, r: 4, el: a });
      return { times: 1.3, name: 'Scatter' };
    }
    e.aura = null;
    if (pair === 'Ember+Tide') return { times: 1.8, name: 'Scald' };
    if (pair === 'Bloom+Ember') { e.burn = 4; e.burnBy = by; return { times: 1.25, name: 'Wildfire' }; }
    if (pair === 'Bloom+Tide') {
      this.zones.push({ kind: 'bud', x: e.x, y: e.y - (KINDS[e.kind].fly || 0), z: e.z, r: 3, t: 0, life: 0.8, tick: 0, every: 0.75, el: 'Bloom', by });
      return { times: 1.1, name: 'Overgrowth' };
    }
    if (pair === 'Frost+Tide') { // not again right away
      if (e.thaw > 0) return { times: 1.2, name: null };
      const t = KINDS[e.kind].poise > 10 ? 0.9 : 2.6; e.thaw = t + 3; e.frozen = 0; this.stagger(e, t); e.frozen = t;
      return { times: 1.1, name: 'Freeze' };
    }
    if (pair === 'Ember+Frost') { e.frozen = 0; return { times: 1.7, name: 'Melt' }; }
    if (pair === 'Frost+Storm') { e.weak = 8; return { times: 1.2, name: 'Rimecrack' }; }
    if (pair === 'Ember+Storm') {
      if (e.scatter > 0) return { times: 1.1, name: null };
      e.scatter = 1; this.emit('blast', { x: e.x, y: e.y, z: e.z, r: 3.2, el: 'Ember', small: true });
      for (const o of this.enemies) if (o !== e && o.state !== 'dead' && near(o, e) < 3.8) this.strike(o, { mult: 1, el: 'Ember', by, from: [e.x, e.z], blow: 7, plain: true, zone: true });
      return { times: 1.45, name: 'Thunderburst' };
    }
    if (pair === 'Storm+Tide') { e.wire = 4; e.wireBy = by; return { times: 1.15, name: 'Livewire' }; }
    if (pair === 'Bloom+Storm') { e.frail = 6; return { times: 1.1, name: 'Stormbloom' }; }
    if (pair === 'Bloom+Frost') { e.root = Math.max(e.root, 2.5); return { times: 1.15, name: 'Winterthorn' }; }
    return none;
  }

  // Everyone within reach of (x, z), in an arc around yaw
  area(x, z, reach, arc, yaw, o, y = null) {
    let n = 0;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      const K = KINDS[e.kind], d = Math.hypot(e.x - x, e.z - z), a = Math.abs(wrapAngle(Math.atan2(e.x - x, e.z - z) - yaw));
      if (d - K.r > reach || (d > K.r + 0.5 && a - Math.asin(Math.min(1, K.r / d)) > arc / 2) || (y != null && Math.abs(e.y + K.tall / 2 - y - 0.9) > 2.6)) continue;
      this.strike(e, { from: [x, z], ...o }); n++;
    }
    for (const m of this.marks) { const d = Math.hypot(m.x - x, m.z - z), a = Math.abs(wrapAngle(Math.atan2(m.x - x, m.z - z) - yaw)); if (d - m.r <= reach && (d < m.r + 0.8 || a < arc / 2 + 0.3)) this.emit('mark', { id: m.id, el: o.el || 'Physical' }); }
    return n;
  }
  nearest(p, max, yaw = null) {
    let best = null, score = max;
    for (const e of this.enemies) {
      if (e.state === 'dead') continue;
      const d = Math.hypot(e.x - p.x, e.z - p.z, (e.y - p.y) * 0.5), a = yaw == null ? 0 : Math.abs(wrapAngle(Math.atan2(e.x - p.x, e.z - p.z) - yaw)), s = d * (1 + a * 0.35);
      if (d < max && s < score) { score = s; best = e; }
    }
    return best;
  }

  hurt(p, amount, from, blow = 4) {
    if (this.safe > 0 || !this.me.hp) return false;
    if (p.dash > 0) { if (this.slow <= 0) { this.slow = 1.3; this.charge(6); this.emit('perfect', { x: p.x, y: p.y + 1, z: p.z }); } return false; }
    const m = this.me; amount = Math.round(amount * 100 / (100 + this.defenceOf(m.id)));
    if (this.ward) { const n = Math.min(amount, this.ward.hp); amount -= n; if ((this.ward.hp -= n) <= 0) this.ward = null; if (!amount) { this.safe = 0.45; this.emit('ward', { x: p.x, y: p.y + 1, z: p.z }); return true; } }
    m.hp = Math.max(0, m.hp - amount); this.safe = 0.45;
    if (p.mode === 'glide') { p.mode = 'air'; p.vy = 0; } else if (p.mode === 'climb') { p.mode = 'air'; p.slip = 0.7; p.vy = 0; }
    const d = Math.hypot(p.x - from.x, p.z - from.z) || 1; p.vx += (p.x - from.x) / d * blow; p.vz += (p.z - from.z) / d * blow;
    this.emit('hurt', { x: p.x, y: p.y + 1.3, z: p.z, amount });
    if (!this.act?.burst && (!this.act || amount > m.max * 0.12)) { this.act = { name: 'hurt', t: 0, dur: 0.36, open: 0.28, hits: [], kind: 'hurt' }; this.aim = 0; }
    if (!m.hp) {
      this.act = null; this.aim = 0; if (this.infusedBy === m.id) this.infused = 0; this.emit('fall', { id: m.id, x: p.x, y: p.y + 1, z: p.z });
      const next = this.party.findIndex(q => q.hp > 0);
      if (next < 0) this.emit('wiped'); else { this.active = next; this.swapWait = 1; this.safe = 1.2; this.emit('swap', { id: this.me.id }); }
    }
    return true;
  }

  // ---------- What the player does ----------

  swap(i, p) {
    const m = this.party[i];
    if (!m || i === this.active || this.swapWait > 0 || this.act?.burst || ['climb', 'glide', 'swim'].includes(p.mode)) return false;
    if (m.hp <= 0) { this.emit('refuse', { text: `${CAST[m.id].name} needs to rest at a waystone.` }); return false; }
    this.active = i; this.swapWait = 0.8; this.act = null; this.step = 0; this.aim = 0; this.holding = false; this.safe = Math.max(this.safe, 0.25); this.emit('swap', { id: m.id });
    return true;
  }
  press() { this.buffer = 0.32; this.holding = true; this.hold = 0; }
  release() { if (this.holding && this.who.weapon === 'Bow') { if (this.aim > 0) this.loose = true; else this.buffer = 0.32; } this.holding = false; }
  dodge(p, x, z) {
    if (p.mode !== 'ground' || p.dash > 0 || p.stamina < 12 || p.tired || this.act?.burst) return false;
    this.act = null; this.aim = 0; p.dodge(x, z); this.dashAct = 0.3; this.emit('dash', { x: p.x, y: p.y, z: p.z });
    return true;
  }

  begin(p, move, extra = {}) {
    this.act = { name: move.act, t: 0, dur: move.dur, open: move.open, hits: (move.hits || []).map(h => [...h]), shots: (move.shots || []).map(h => [...h]), move, ...extra };
    this.sinceAct = 0; this.armed = 6;
    const ranged = ['Bow', 'Book'].includes(this.who.weapon), t = this.target = this.nearest(p, ranged ? 20 : 6.5, p.yaw);
    this.act.face = t ? Math.atan2(t.x - p.x, t.z - p.z) : extra.face ?? p.yaw;
    if (move.push) { const gap = t ? near(t, p) - KINDS[t.kind].r - 1.1 : 9; const k = clamp(gap / 1.2, 0, 1); this.act.push = move.push * (t ? k : 0.8); }
  }

  skill(p) {
    const m = this.me, w = this.who;
    if (m.skill > 0 || this.act?.burst || p.mode !== 'ground') return false;
    this.begin(p, SKILLS[m.id], { kind: 'skill', id: m.id }); m.skill = w.skill.cooldown; this.aim = 0; this.emit('skill', { id: m.id });
    return true;
  }
  burst(p) {
    const m = this.me, w = this.who;
    if (m.burst > 0 || m.energy < w.energy || this.act?.burst || p.mode !== 'ground') return false;
    this.begin(p, BURSTS[m.id], { kind: 'burst', id: m.id, burst: true }); m.burst = w.burst.cooldown; m.energy = 0; this.safe = 2; this.aim = 0; this.emit('burst', { id: m.id });
    return true;
  }

  // Her weapon carries an element for a while
  infuse(el, time, gain) { Object.assign(this, { infused: time, infusedBy: this.me.id, infusedEl: el, infusedGain: gain }); }
  // Lightning: from one enemy to the next, each only once
  chain(from, first, n, o) {
    const hit = [];
    for (let e = first, at = from; e && n > 0; n--) {
      const to = [e.x, e.y + KINDS[e.kind].tall * 0.6, e.z], last = e; this.emit('bolt', { from: at, to, el: o.el }); hit.push(e); this.strike(e, { from: [at[0], at[2]], ...o });
      at = to; e = this.enemies.filter(q => q.state !== 'dead' && !hit.includes(q) && near(q, last) < 7).sort((a, b) => near(a, last) - near(b, last))[0];
    }
  }

  // Skills and bursts take effect
  unleash(p, act) {
    const at = d => ({ x: p.x + Math.sin(p.yaw) * d, z: p.z + Math.cos(p.yaw) * d }), t = this.target && this.target.state !== 'dead' && near(this.target, p) < 16 ? this.target : null, by = act.id;
    const zone = o => { o.y = this.world.floor(o.x, o.z, p.y + 3); this.zones.push({ t: 0, tick: 0, by, ...o }); };
    if (act.kind === 'skill') {
      if (by === 'liora') { for (const e of this.enemies) if (e.state !== 'dead' && near(e, p) < 6 && KINDS[e.kind].poise < 10) { const d = near(e, p) || 1, k = Math.max(0, d - 1.4) * 5; e.vx -= (e.x - p.x) / d * k; e.vz -= (e.z - p.z) / d * k; e.vy = 5.5; } this.area(p.x, p.z, 5, 6.3, 0, { mult: 2.2, el: 'Gale', skill: true, by }, p.y); this.emit('ring', { x: p.x, y: p.y + 0.4, z: p.z, r: 5, el: 'Gale' }); }
      if (by === 'seraphine') { const m = this.me; m.hp = Math.max(1, m.hp - m.max * 0.14); this.infuse('Ember', 8, 1.35); this.area(p.x, p.z, 3.4, 6.3, 0, { mult: 1.3, el: 'Ember', skill: true, by, blow: 4 }, p.y); this.emit('ring', { x: p.x, y: p.y + 0.3, z: p.z, r: 3.4, el: 'Ember' }); }
      if (by === 'maren') zone({ kind: 'pool', x: p.x, z: p.z, r: 4.6, life: 8, every: 1.3, el: 'Tide' });
      if (by === 'fenna') { const q = t || at(5); zone({ kind: 'snare', x: q.x, z: q.z, r: 4, life: 3.2, every: 0.8, el: 'Bloom' }); }
      if (by === 'yselle') { this.infuse('Frost', 6, 1.2); this.area(p.x, p.z, 4.5, 6.3, 0, { mult: 2.4, el: 'Frost', skill: true, by, blow: 4 }, p.y); this.emit('ring', { x: p.x, y: p.y + 0.3, z: p.z, r: 4.5, el: 'Frost' }); }
      if (by === 'raika') { zone({ kind: 'eye', x: p.x, z: p.z, r: 9, show: 1.1, life: 12, every: 1, mult: 0.75, el: 'Storm', follow: true }); this.area(p.x, p.z, 4, 6.3, 0, { mult: 1.4, el: 'Storm', skill: true, by, blow: 3 }, p.y); this.emit('ring', { x: p.x, y: p.y + 0.3, z: p.z, r: 4, el: 'Storm' }); }
      if (by === 'odile') { const hand = [p.x + Math.sin(p.yaw) * 0.5, p.y + 1.35, p.z + Math.cos(p.yaw) * 0.5], q = t || this.nearest(p, 14); if (q) this.chain(hand, q, 5, { mult: 2, el: 'Storm', skill: true, by, blow: 3 }); else { const a = at(6); this.emit('bolt', { from: hand, to: [a.x, this.world.floor(a.x, a.z, p.y + 3), a.z], el: 'Storm' }); this.area(a.x, a.z, 2, 6.3, 0, { mult: 2, el: 'Storm', skill: true, by }); } }
      if (by === 'brisa') { this.area(p.x, p.z, 4.2, 6.3, 0, { mult: 2.6, el: 'Ember', skill: true, heavy: true, by, blow: 7 }, p.y); this.emit('blast', { x: p.x, y: p.y, z: p.z, r: 4.2, el: 'Ember', small: true }); this.ward = { hp: Math.round(this.maxHp(by) * 0.24), left: 10 }; }
      if (by === 'nerys') for (let k = -2; k <= 2; k++) this.shoot(p, 0.72, { el: 'Tide', spread: k * 0.16, blow: 2 });
      if (by === 'isolde') { const q = at(1.2); this.emit('slash', { x: p.x, y: p.y + 1.1, z: p.z, yaw: p.yaw, el: 'Frost', move: { heavy: true, slash: [0.1, 1, 3.4] } }); this.area(q.x, q.z, 4.4, 3.4, p.yaw, { mult: 2.8, el: 'Frost', skill: true, heavy: true, by, blow: 6 }, p.y); for (const e of this.enemies) if (e.state !== 'dead' && near(e, q) < 4.4 + KINDS[e.kind].r) e.weak = 8; }
    } else {
      if (by === 'liora') zone({ kind: 'whirl', ...at(2), r: 4.2, life: 6, every: 0.5, el: 'Gale', vx: Math.sin(act.face) * 2, vz: Math.cos(act.face) * 2 });
      if (by === 'seraphine') { const q = at(1); this.area(q.x, q.z, 7, 6.3, 0, { mult: 5.4, el: 'Ember', skill: true, heavy: true, by, blow: 9 }); this.heal(0.18, [this.me]); this.emit('blast', { x: q.x, y: p.y, z: q.z, r: 7, el: 'Ember' }); }
      if (by === 'maren') { this.area(p.x, p.z, 8.5, 6.3, 0, { mult: 3.6, el: 'Tide', skill: true, by, blow: 8 }); this.heal(0.28, this.party); this.emit('blast', { x: p.x, y: p.y, z: p.z, r: 8.5, el: 'Tide' }); this.emit('heal', { amount: Math.round(this.me.max * 0.28), x: p.x, y: p.y + 1.6, z: p.z }); }
      if (by === 'fenna') { const q = t || at(6); zone({ kind: 'rain', x: q.x, z: q.z, r: 5, life: 6, every: 0.5, el: 'Bloom' }); }
      if (by === 'yselle') zone({ kind: 'blizzard', ...at(2), r: 4.4, life: 7, every: 0.5, mult: 0.85, el: 'Frost', vx: Math.sin(act.face) * 1.5, vz: Math.cos(act.face) * 1.5 });
      if (by === 'raika') { const q = at(2); this.emit('slash', { x: p.x, y: p.y + 1.1, z: p.z, yaw: p.yaw, el: 'Storm', move: { heavy: true, slash: [0.05, -1, 6] } }); this.area(q.x, q.z, 7, 6.3, 0, { mult: 5.8, el: 'Storm', skill: true, heavy: true, by, blow: 8 }); this.emit('blast', { x: q.x, y: p.y, z: q.z, r: 7, el: 'Storm' }); this.infuse('Storm', 7, 1.3); for (const m of this.party) if (m !== this.me && m.hp > 0) m.energy = Math.min(CAST[m.id].energy, m.energy + 18); }
      if (by === 'odile') { const q = t || at(4); zone({ kind: 'lantern', x: q.x, z: q.z, r: 7, life: 8, every: 0.8, mult: 0.8, el: 'Storm' }); }
      if (by === 'brisa') { this.area(p.x, p.z, 6, 6.3, 0, { mult: 3.6, el: 'Ember', skill: true, heavy: true, by, blow: 9 }); this.emit('blast', { x: p.x, y: p.y, z: p.z, r: 6, el: 'Ember' }); zone({ kind: 'fire', x: p.x, z: p.z, r: 3.4, life: 7, every: 0.6, mult: 0.7, el: 'Ember', follow: true }); }
      if (by === 'nerys') zone({ kind: 'moon', x: p.x, z: p.z, r: 13, show: 1.2, life: 10, every: 0.8, mult: 0.55, el: 'Tide', follow: true });
      if (by === 'isolde') { const q = t || at(3); this.area(q.x, q.z, 5.5, 6.3, 0, { mult: 1.4, el: 'Frost', skill: true, by, blow: 2 }); zone({ kind: 'debt', x: q.x, z: q.z, r: 5.5, life: 6, every: 9, mult: 3, el: 'Frost', count: 0 }); }
    }
  }

  shoot(p, mult, o = {}) {
    const book = this.who.weapon === 'Book', el = o.el || (book ? this.who.element : 'Physical'), from = { x: p.x + Math.sin(p.yaw) * 0.5, y: p.y + 1.32, z: p.z + Math.cos(p.yaw) * 0.5 }, t = this.target;
    let d = o.dir;
    if (!d && t && t.state !== 'dead') { const K = KINDS[t.kind]; d = [t.x - from.x, t.y + K.tall * 0.55 - from.y, t.z - from.z]; }
    d ||= [Math.sin(p.yaw), 0.02, Math.cos(p.yaw)];
    const l = Math.hypot(...d), v = o.speed || (book ? 17 : 34), a = o.spread || 0, c = Math.cos(a), s = Math.sin(a), u = [d[0] / l * c + d[2] / l * s, d[1] / l, d[2] / l * c - d[0] / l * s];
    this.shots.push({ kind: book ? 'orb' : 'arrow', ...from, vx: u[0] * v, vy: u[1] * v, vz: u[2] * v, g: book ? 0 : o.g ?? 3, mult, el, by: this.me.id, life: 1.6, r: book ? 0.5 : 0.35, blow: o.blow || 2, heavy: o.heavy, homing: o.dir ? null : t, turn: book ? 7 : 2.5 });
    this.emit('shot', { kind: book ? 'orb' : 'arrow', el, ...from });
  }

  // i: { x, z } wish to move, aim: direction of the camera. Returns how the player may move
  control(dt, p, i, aim) {
    const w = this.who, kit = MOVES[w.weapon], me = this.me;
    this.buffer -= dt; this.sinceAct += dt; this.swapWait -= dt; this.safe -= dt; this.slow -= dt; this.infused -= dt; this.dashAct -= dt; this.armed -= dt;
    for (const m of this.roster) { m.skill = Math.max(0, m.skill - dt); m.burst = Math.max(0, m.burst - dt); }
    if (this.holding) this.hold += dt;
    if (this.sinceAct > 0.7) this.step = 0;
    const on = p.mode === 'ground';

    if (p.mode === 'air' && this.buffer > 0 && !this.plunging && p.y - this.world.floor(p.x, p.z, p.y) > 1.6) { this.plunging = true; this.buffer = 0; this.top = p.y; p.vy = -4; this.armed = 6; }
    if (this.plunging) {
      if (p.mode === 'air') { p.vy = Math.min(p.vy, -20); p.vx *= 0.9; p.vz *= 0.9; return { act: { name: 'plunge', t: 0.5 }, lock: true }; }
      this.plunging = false;
      if (on) { const m = clamp(1 + (this.top - p.y) * 0.09, 1, 2.6), el = this.element(); this.area(p.x, p.z, 3.4, 6.3, 0, { mult: m, el, heavy: true, blow: 6 }); this.emit('blast', { x: p.x, y: p.y, z: p.z, r: 3.4, el, small: true }); }
    }
    if (!on) { if (this.act && !this.act.burst) this.act = null; this.aim = 0; if (p.mode !== 'air') this.buffer = 0; }

    // Bow: hold to aim, let go to loose
    if (w.weapon === 'Bow' && on && this.holding && this.hold > 0.24 && !this.act) { this.aim = Math.min(1, this.aim + dt / 0.95); this.buffer = 0; this.armed = 6; }
    if (this.aim > 0) {
      p.yaw = wrapAngle(p.yaw + wrapAngle(Math.atan2(aim[0], aim[2]) - p.yaw) * ease(18, dt));
      if (this.loose || !this.holding) {
        const full = this.aim >= 1; this.loose = false;
        this.shoot(p, full ? 2.7 : 0.8 + this.aim * 0.6, { dir: this.aimAt(p, aim), el: full ? w.element : 'Physical', speed: 48, g: 1.5, heavy: full, blow: full ? 6 : 2 });
        this.aim = 0; this.act = { name: 'shoot', t: 0.4, dur: 0.42, open: 0.3, hits: [], shots: [], move: {} };
      } else return { walk: true, face: true, act: { name: 'aim', t: this.aim, upper: true } };
    } else this.loose = false;

    const a = this.act;
    if (a) {
      a.t += dt; this.sinceAct = 0;
      if (a.face != null) p.yaw = wrapAngle(p.yaw + wrapAngle(a.face - p.yaw) * ease(20, dt));
      if (a.push && a.t > 0.05) { p.vx = Math.sin(a.face) * a.push; p.vz = Math.cos(a.face) * a.push; a.push = 0; }
      while (a.hits.length && a.t >= a.hits[0][0]) {
        const [, mult] = a.hits.shift(), m = a.move, el = this.element();
        this.emit(m.stab ? 'stab' : 'slash', { x: p.x, y: p.y + 1.12, z: p.z, yaw: a.face, move: m, el });
        const n = this.area(p.x, p.z, m.reach, m.arc, a.face, { mult: mult * (this.infused > 0 && me.id === this.infusedBy ? this.infusedGain : 1), el, blow: m.blow, heavy: m.heavy }, p.y);
        if (n) this.emit('connect', { heavy: m.heavy || !!m.slash?.[3] });
      }
      while (a.shots?.length && a.t >= a.shots[0][0]) { const [, mult] = a.shots.shift(); this.shoot(p, mult, { blow: a.move.blow, spread: a.move.shots.length > 1 ? (a.shots.length - 1) * 0.09 : 0 }); }
      if (a.move?.blast && !a.done && a.t >= a.move.blast[0]) { a.done = true; const [, mult, r] = a.move.blast, t = this.target, q = t && t.state !== 'dead' ? t : { x: p.x + Math.sin(p.yaw) * 4, z: p.z + Math.cos(p.yaw) * 4 }, y = this.world.floor(q.x, q.z, p.y + 3); this.area(q.x, q.z, r, 6.3, 0, { mult, el: w.element, heavy: true, blow: 6 }); this.emit('blast', { x: q.x, y, z: q.z, r, el: w.element, small: true }); }
      if (a.kind && a.move?.at && !a.done && a.t >= a.move.at) { a.done = true; this.unleash(p, a); }
      // Holding the button turns the first strike into a heavy one
      if (!a.kind && kit.heavy && this.holding && this.hold > 0.38 && !a.move.heavy && p.stamina > kit.heavy.cost && !p.tired) { this.hold = -9; p.spend(kit.heavy.cost); this.begin(p, kit.heavy); this.step = 0; }
      else if (a.t >= a.open && this.buffer > 0 && on) { this.act = null; }
      else if (a.t >= a.dur || (a.t >= a.open && Math.hypot(i.x, i.z) > 0.3)) { this.act = null; }
    }
    if (!this.act && on && this.buffer > 0 && p.dash <= 0) { if (w.weapon !== 'Bow' || !this.holding) { this.buffer = 0; const face = Math.hypot(i.x, i.z) > 0.3 ? Math.atan2(i.x, i.z) : p.yaw; this.begin(p, kit.combo[this.step], { face }); this.step = (this.step + 1) % kit.combo.length; } }
    if (this.act) return { lock: true, act: { name: this.act.name, t: this.act.t / this.act.dur } };
    if (this.dashAct > 0) return { act: { name: 'dash', t: 1 - this.dashAct / 0.3 } };
    return {};
  }
  element() { return this.infused > 0 && this.me.id === this.infusedBy ? this.infusedEl : this.who.weapon === 'Book' ? this.who.element : 'Physical'; }
  // From the bow towards the point under the crosshair, helped a little if an enemy is close to it
  aimAt(p, aim) {
    let best = null, score = 0.994;
    for (const e of this.enemies) { if (e.state === 'dead') continue; const K = KINDS[e.kind], d = [e.x - p.x, e.y + K.tall * 0.55 - p.y - 1.4, e.z - p.z], l = Math.hypot(...d), c = (d[0] * aim[0] + d[1] * aim[1] + d[2] * aim[2]) / l; if (l < 45 && c > score) { score = c; best = d; } }
    return best || [aim[0], aim[1] + 0.03, aim[2]];
  }

  // ---------- The world moves on ----------

  update(dt, p) {
    const frozen = this.act?.burst && !this.act.done, h = frozen ? 0 : dt * (this.slow > 0 ? 0.22 : 1);
    this.danger = Math.max(0, this.danger - dt);
    if (this.ward && (this.ward.left -= dt) <= 0) this.ward = null;
    for (const k in this.boost) if ((this.boost[k].left -= dt) <= 0) delete this.boost[k];
    for (const c of this.camps) if (c.wait > 0) { c.wait -= dt; if (c.wait <= 0) { if (c.boss) { if (!this.gate(c)) c.wait = 1; else { this.enemies = this.enemies.filter(e => e.camp !== c); this.populate(c); this.emit('rise', { x: c.x, y: this.world.height(c.x, c.z), z: c.z, el: KINDS[c.kinds[0]].aura || 'Tide' }); } } else if (Math.hypot(c.x - p.x, c.z - p.z) < 60) c.wait = 5; else { this.enemies = this.enemies.filter(e => e.camp !== c); this.populate(c); } } }
    if (!h) return;
    for (const z of this.hazards) if ((z.t += h) >= z.delay) { z.gone = true; this.emit('erupt', z); if (near(p, z) < z.r + 0.2 && Math.abs(p.y - z.y) < 2) this.hurt(p, z.power, { x: z.x, z: z.z }, 5); }
    this.hazards = this.hazards.filter(z => !z.gone);
    let attacking = this.enemies.filter(e => ['wind', 'strike'].includes(e.state)).length;
    for (const e of this.enemies) {
      const d = near(e, p);
      if (e.state === 'dead') { e.t += h; continue; }
      if (d > 75) continue; // far away nothing happens
      const was = e.state; this.think(e, h, p, d, attacking);
      if (e.state === 'wind' && was !== 'wind') attacking++;
    }
    this.fly(h, dt, p); this.last(h, p);
  }

  think(e, dt, p, d, busy) {
    const K = KINDS[e.kind], w = this.world, down = !this.me.hp;
    e.t += dt; e.hurt -= dt; e.flash = Math.max(0, e.flash - dt * 6); e.wait -= dt; e.root -= dt; e.scatter = Math.max(0, (e.scatter || 0) - dt);
    if (e.aura && (e.aura.t -= dt) <= 0) e.aura = null;
    if (e.burn > 0) { const k = Math.ceil(e.burn); e.burn -= dt; if (Math.ceil(e.burn) < k) { this.strike(e, { mult: 0.45, el: 'Ember', by: e.burnBy, plain: true, zone: true }); if (e.state === 'dead') return; } }
    for (const k of ['weak', 'frail', 'thaw', 'frozen']) if (e[k] > 0) e[k] -= dt;
    if (e.wire > 0) { // jumps to whoever stands next to her target
      const k = Math.ceil(e.wire); e.wire -= dt;
      if (Math.ceil(e.wire) < k) { const o = { mult: 0.4, el: 'Storm', by: e.wireBy, plain: true, zone: true }, q = this.enemies.find(n => n !== e && n.state !== 'dead' && near(n, e) < 5); if (q) { this.emit('bolt', { from: [e.x, e.y + K.tall * 0.6, e.z], to: [q.x, q.y + KINDS[q.kind].tall * 0.6, q.z], el: 'Storm' }); this.strike(q, o); } this.strike(e, o); if (e.state === 'dead') return; }
    }
    if (K.shield && e.shield <= 0 && (e.mend -= dt) <= 0) e.shield = K.shield;
    const away = Math.hypot(e.x - e.camp.x, e.z - e.camp.z);
    if (!e.seen && d < K.sight && Math.abs(p.y - e.y) < 7 && !down && !this.havens.some(o => near(o, p) < o.r)) { this.wake(e); this.emit('spot', { x: e.x, y: e.y + K.tall + 0.35, z: e.z }); }
    if (e.seen && (away > (K.boss ? 26 : 34) || d > (K.boss ? 30 : 40) || down)) { e.seen = false; e.state = 'home'; e.phase = 0; if (K.boss) for (const o of this.enemies) if (o.extra && o.camp === e.camp) { o.state = 'dead'; o.t = 0; } }
    if (e.seen) this.danger = 3;
    let tx = 0, tz = 0, speed = 0, face = null;
    const toward = Math.atan2(p.x - e.x, p.z - e.z), turn = k => { e.yaw = wrapAngle(e.yaw + clamp(wrapAngle((face ?? toward) - e.yaw), -k * dt, k * dt)); };

    if (e.state === 'stagger') { if (e.t > e.hold) { e.state = 'chase'; e.t = 0; e.wait = 0.4; } }
    else if (e.state === 'wind') {
      if (e.t < e.move.wind * 0.75) turn(5);
      if (e.t >= e.move.wind) { e.state = 'strike'; e.t = 0; e.done = false; if (e.move.leap) { const f = clamp(d - 0.7, 0, 6) / 0.42; e.vx = Math.sin(e.yaw) * f; e.vz = Math.cos(e.yaw) * f; e.vy = 3.6; } else if (e.move.step) { e.vx += Math.sin(e.yaw) * e.move.step; e.vz += Math.cos(e.yaw) * e.move.step; } }
    } else if (e.state === 'strike') {
      if (e.move.dash) { e.vx = Math.sin(e.yaw) * e.move.dash; e.vz = Math.cos(e.yaw) * e.move.dash; if (!e.done && d < K.r + 0.75 && Math.abs(p.y - e.y) < K.tall + 0.6) { e.done = true; this.hurt(p, this.blow(e), e, 8); } }
      else if (!e.done && e.t >= e.move.hit) { e.done = true; this.land(e, p, d); }
      if (e.t > (e.move.time || e.move.hit + 0.22)) { e.state = 'rest'; e.t = 0; }
    } else if (e.state === 'rest') { if (e.t > e.move.rest) { e.state = 'chase'; e.t = 0; e.wait = (0.3 + this.rand() * 1.1) * (K.boss ? 0.8 - (e.phase || 0) * 0.3 : 1); } }
    else if (e.seen) {
      e.state = 'chase';
      const list = ATTACKS[e.kind].filter(a => d - K.r >= a.from && d - K.r <= a.to && (a.phase || 0) <= (e.phase || 0) && !(a.call && this.enemies.some(o => o.extra && o.state !== 'dead')) && !(K.boss && a === e.move && (a.call || a.marks))), level = Math.abs(p.y - e.y + (K.fly || 0)) < (K.fly || list.some(a => a.shot) ? 14 : 2.2);
      if (list.length && level && e.wait <= 0 && (busy < 2 || K.boss) && Math.abs(wrapAngle(toward - e.yaw)) < 0.7) { e.move = list[Math.floor(this.rand() * list.length)]; e.state = 'wind'; e.t = 0; this.emit('warn', { x: e.x, y: e.y + K.tall + 0.2, z: e.z, ring: e.move.ring, gy: e.y, wind: e.move.wind }); }
      else {
        turn(6);
        const keep = K.keep ?? (K.fly ? 7.5 : K.r + 1.35), side = e.id.charCodeAt(e.id.length - 1) % 2 ? 1 : -1, f = d > keep + 0.5 ? 1 : d < keep - 0.8 ? -0.6 : 0, s = Math.abs(f) < 1 ? 0.45 * side * Math.sign(Math.sin(e.t * 0.5 + 0.8)) : 0;
        tx = Math.sin(toward) * f + Math.cos(toward) * s; tz = Math.cos(toward) * f - Math.sin(toward) * s; speed = K.speed * (e.shield > 0 && d < 5 ? 0.6 : 1);
      }
    } else { // at home: stand, stroll, look around
      const g = e.state === 'home' ? e.home : e.goal || e.home, r = Math.hypot(g[0] - e.x, g[1] - e.z);
      if (r > 0.8) { face = Math.atan2(g[0] - e.x, g[1] - e.z); turn(4); tx = Math.sin(face); tz = Math.cos(face); speed = e.state === 'home' ? K.speed : K.speed * 0.32; if (e.state === 'home') e.hp = Math.min(e.max, e.hp + e.max * 0.25 * dt); if (e.t > 9) { e.goal = null; e.t = 0; if (e.state === 'home') { e.x = e.home[0]; e.z = e.home[1]; } } }
      else { e.state = 'idle'; if (e.t > 5) { e.t = this.rand() * 2; const a = this.rand() * 6.28; e.goal = [e.home[0] + Math.sin(a) * 2.6, e.home[1] + Math.cos(a) * 2.6]; } }
    }
    if (e.root > 0 && !['strike'].includes(e.state)) speed = 0;

    // Movement with momentum; feet stay off cliffs and out of deep water
    const drag = Math.exp(-(e.vy || e.move?.leap && e.state === 'strike' ? 0.6 : 7) * dt), want = [tx * speed, tz * speed];
    e.vx *= drag; e.vz *= drag;
    const mx = e.vx + want[0], mz = e.vz + want[1], nx = e.x + mx * dt, nz = e.z + mz * dt, h = w.height(nx, nz);
    const ok = K.fly ? h > -9 && h < e.y + 1 : h > -0.5 && Math.abs(h - w.height(e.x, e.z)) < 0.12 + Math.hypot(mx, mz) * dt * 1.2;
    if (ok) { e.x = nx; e.z = nz; } else { e.vx *= 0.3; e.vz *= 0.3; }
    e.stride += Math.hypot(want[0], want[1]) * dt;
    for (const o of this.enemies) if (o !== e && o.state !== 'dead') { const dx = e.x - o.x, dz = e.z - o.z, q = Math.hypot(dx, dz), m = K.r + KINDS[o.kind].r + 0.1; if (q < m && q > 1e-3) { e.x += dx / q * (m - q) * 0.4; e.z += dz / q * (m - q) * 0.4; } }
    const gap = K.r + 0.3; if (d < gap && p.mode !== 'air' && !K.fly && d > 1e-3) { e.x += (e.x - p.x) / d * (gap - d) * 0.5; e.z += (e.z - p.z) / d * (gap - d) * 0.5; }
    w.push(e, K.r * 0.8, K.tall);
    const g = w.floor(e.x, e.z, K.fly ? e.y : e.y + 0.3);
    if (K.fly) { const want2 = Math.max(g, 0) + (e.state === 'stagger' ? 0.5 : e.state === 'strike' && e.move.dash ? 0.25 : K.fly + Math.sin(e.t * 2) * 0.15); e.y = lerp(e.y, want2, ease(e.state === 'strike' && e.move.dash ? 9 : 3, dt)); e.vy = 0; }
    else if (e.vy || e.y > g + 0.3) { e.vy -= 17 * dt; e.y += e.vy * dt; if (e.y <= g) { e.y = g; e.vy = 0; } } else e.y = g;
  }

  blow(e) { return KINDS[e.kind].attack * (1 + (e.level - 1) * 0.12) * e.move.power; }
  // Circles on the ground that burst a moment later: one under her feet, the others around it, or a line towards her
  threaten(e, p, power) {
    const m = e.move, put = (x, z, late) => { const y = this.world.floor(x, z, p.y + 1), delay = m.delay + late; this.hazards.push({ x, y, z, r: m.r, t: 0, delay, power, el: m.el }); this.emit('warn', { x, y: y + 0.5, z, ring: m.r, gy: y, wind: delay }); };
    if (m.line) { const a = Math.atan2(p.x - e.x, p.z - e.z); for (let k = 0; k < m.marks; k++) { const s = (k % 3 - 1) * 0.42, q = 3.5 + Math.floor(k / 3) * 3.6; put(e.x + Math.sin(a + s) * q, e.z + Math.cos(a + s) * q, Math.floor(k / 3) * 0.25); } return; }
    for (let k = 0; k < m.marks; k++) { const a = this.rand() * 6.28, q = k ? m.spread * (0.5 + this.rand() * 0.6) : 0; put(p.x + Math.sin(a) * q, p.z + Math.cos(a) * q, k * 0.12); }
  }

  // An enemy's blow arrives
  land(e, p, d) {
    const K = KINDS[e.kind], m = e.move, power = this.blow(e), a = Math.abs(wrapAngle(Math.atan2(p.x - e.x, p.z - e.z) - e.yaw));
    if (m.marks) { this.threaten(e, p, power); this.emit('toll', { x: e.x, y: e.y + K.tall * 0.7, z: e.z, el: m.el }); return; }
    if (m.call) { for (let k = 0; k < m.call[1]; k++) { const t = e.yaw + (k ? -1 : 1) * 1.9, x = e.x + Math.sin(t) * 4, z = e.z + Math.cos(t) * 4, o = this.spawn(e.camp, m.call[0], `+${k}`, x, z); Object.assign(o, { extra: true, seen: true, state: 'chase', wait: 1.2 + k }); this.emit('rise', { x: o.x, y: o.y, z: o.z, el: 'Frost', small: true }); } return; }
    if (m.shot) {
      const from = { x: e.x + Math.sin(e.yaw) * (K.r + 0.3), y: e.y + K.tall * (m.shot === 'rock' ? 0.95 : 0.5), z: e.z + Math.cos(e.yaw) * (K.r + 0.3) }, t = m.shot === 'rock' ? clamp(d / 13, 0.6, 1.4) : 1, v = m.shot === 'rock' ? d / t : 13, l = Math.hypot(p.x - from.x, p.y + 1 - from.y, p.z - from.z) || 1;
      const u = m.shot === 'rock' ? [(p.x - from.x) / t, (p.y + 0.6 - from.y) / t + 4.5 * t, (p.z - from.z) / t] : [(p.x - from.x) / l * v, (p.y + 1 - from.y) / l * v, (p.z - from.z) / l * v];
      for (const s of m.fan ? Array.from({ length: m.fan }, (_, k) => (k - (m.fan - 1) / 2) * 0.2) : m.shot === 'bolt' && e.level > 2 ? [-0.16, 0, 0.16] : [0]) this.shots.push({ kind: m.shot, foe: true, ...from, vx: u[0] * Math.cos(s) + u[2] * Math.sin(s), vy: u[1], vz: u[2] * Math.cos(s) - u[0] * Math.sin(s), g: m.shot === 'rock' ? 9 : 0, power, life: 2.6, r: m.shot === 'rock' ? 0.8 : 0.42, el: m.el || 'Ember' });
      this.emit('foeshot', { kind: m.shot, el: m.el || 'Ember', ...from }); return;
    }
    if (m.ring) { this.emit('quake', { x: e.x, y: e.y, z: e.z, r: m.ring }); if (d < m.ring + 0.3 && p.y - e.y < 0.9) this.hurt(p, power, e, 9); return; }
    this.emit('foeslash', { x: e.x, y: e.y + K.tall * 0.5, z: e.z, yaw: e.yaw, r: m.reach, kind: e.kind });
    if (d - K.r < m.reach && a < m.arc / 2 && Math.abs(p.y - e.y) < K.tall + 0.4) this.hurt(p, power, e, 5);
  }

  fly(dt, real, p) {
    for (const s of this.shots) {
      const h = s.foe ? dt : real; s.life -= h;
      if (s.homing && s.homing.state !== 'dead') { const t = s.homing, K = KINDS[t.kind], v = Math.hypot(s.vx, s.vy, s.vz), d = [t.x - s.x, t.y + K.tall * 0.55 - s.y, t.z - s.z], l = Math.hypot(...d) || 1, k = ease(s.turn, h); s.vx = lerp(s.vx, d[0] / l * v, k); s.vy = lerp(s.vy, d[1] / l * v, k); s.vz = lerp(s.vz, d[2] / l * v, k); }
      s.vy -= s.g * h;
      const n = Math.max(1, Math.ceil(Math.hypot(s.vx, s.vy, s.vz) * h / 0.5));
      for (let k = 0; k < n && s.life > 0; k++) {
        s.x += s.vx * h / n; s.y += s.vy * h / n; s.z += s.vz * h / n;
        if (s.foe) { if (Math.hypot(s.x - p.x, s.z - p.z) < s.r + 0.3 && s.y > p.y - 0.2 && s.y < p.y + 1.8) { if (this.hurt(p, s.power, s, s.kind === 'rock' ? 8 : 3) || p.dash <= 0) s.life = 0; } }
        else for (const e of this.enemies) { const K = KINDS[e.kind]; if (e.state !== 'dead' && Math.hypot(s.x - e.x, s.z - e.z) < s.r + K.r && s.y > e.y - 0.4 && s.y < e.y + K.tall + 0.4) { this.strike(e, { mult: s.mult, el: s.el, by: s.by, blow: s.blow, heavy: s.heavy, from: [s.x - s.vx * 0.05, s.z - s.vz * 0.05] }); s.life = 0; break; } }
        if (!s.foe && s.life > 0) for (const m of this.marks) if (Math.hypot(s.x - m.x, s.z - m.z) < s.r + m.r && s.y > m.y - 0.2 && s.y < m.y + m.tall + 0.5) { this.emit('mark', { id: m.id, el: s.el }); s.life = 0; break; }
        if (s.life > 0 && (this.world.height(s.x, s.z) > s.y || this.world.inside(s.x, s.y, s.z, 0))) s.life = 0;
      }
      if (s.life <= 0) this.emit('burst-shot', { x: s.x, y: s.y, z: s.z, kind: s.kind, el: s.el });
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }

  last(dt, p) {
    for (const z of this.zones) {
      z.t += dt; z.tick -= dt;
      if (z.follow) { z.x = p.x; z.z = p.z; z.y = p.y; }
      if (z.kind === 'blizzard') { z.x += z.vx * dt; z.z += z.vz * dt; z.y = this.world.floor(z.x, z.z, z.y + 1.5); }
      if (z.kind === 'debt' && z.t >= z.life) { this.area(z.x, z.z, z.r, 6.3, 0, { mult: z.mult + 0.35 * Math.min(12, z.count), el: 'Frost', by: z.by, heavy: true, zone: true, blow: 7 }); this.emit('blast', { x: z.x, y: z.y, z: z.z, r: z.r, el: 'Frost' }); continue; }
      if (z.kind === 'whirl') { z.x += z.vx * dt; z.z += z.vz * dt; z.y = this.world.floor(z.x, z.z, z.y + 1.5); for (const e of this.enemies) if (e.state !== 'dead' && KINDS[e.kind].poise < 10 && near(e, z) < z.r + 1.5) { const d = near(e, z) || 1, k = clamp(d, 0, 2) * 9 * dt; e.vx -= (e.x - z.x) / d * k * 1.6; e.vz -= (e.z - z.z) / d * k * 1.6; } }
      if (z.kind === 'snare' && z.t > 0.25) for (const e of this.enemies) if (e.state !== 'dead' && near(e, z) < z.r) { e.root = Math.max(e.root, 0.3); if (KINDS[e.kind].poise < 4 && e.state === 'chase') e.wait = Math.max(e.wait, 0.3); }
      if (z.tick > 0 || (z.kind === 'bud' && z.t < 0.7)) continue;
      z.tick += z.every;
      if (z.kind === 'whirl') { const hit = this.enemies.find(e => e.state !== 'dead' && e.aura && near(e, z) < z.r); if (hit && !z.took) z.took = hit.aura.el; this.area(z.x, z.z, z.r, 6.3, 0, { mult: 0.75, el: 'Gale', by: z.by, zone: true }); if (z.took) this.area(z.x, z.z, z.r, 6.3, 0, { mult: 0.35, el: z.took, by: z.by, zone: true }); }
      if (z.kind === 'pool') { this.area(z.x, z.z, z.r, 6.3, 0, { mult: 0.45, el: 'Tide', by: z.by, zone: true }); if (near(p, z) < z.r && this.me.hp > 0) { const n = this.maxHp(z.by) * 0.05 + 30; this.me.hp = Math.min(this.me.max, this.me.hp + n); this.emit('heal', { amount: Math.round(n), x: p.x, y: p.y + 1.6, z: p.z }); } }
      if (z.kind === 'snare') this.area(z.x, z.z, z.r, 6.3, 0, { mult: z.t < 1 ? 1.6 : 0.4, el: 'Bloom', by: z.by, skill: z.t < 1, zone: true });
      if (z.kind === 'blizzard' || z.kind === 'fire') this.area(z.x, z.z, z.r, 6.3, 0, { mult: z.mult, el: z.el, by: z.by, zone: true });
      if (z.kind === 'eye') { const e = this.nearest(z, z.r); if (e) { this.emit('bolt', { from: [z.x, z.y + 2.5, z.z], to: [e.x, e.y + KINDS[e.kind].tall * 0.6, e.z], el: z.el }); this.strike(e, { mult: z.mult, el: z.el, by: z.by, zone: true, from: [z.x, z.z] }); } }
      if (z.kind === 'lantern') for (const e of this.enemies.filter(q => q.state !== 'dead' && near(q, z) < z.r).sort((a, b) => near(a, z) - near(b, z)).slice(0, 3)) { this.emit('bolt', { from: [z.x, z.y + 3.4, z.z], to: [e.x, e.y + KINDS[e.kind].tall * 0.6, e.z], el: z.el }); this.strike(e, { mult: z.mult, el: z.el, by: z.by, zone: true, from: [z.x, z.z] }); }
      if (z.kind === 'moon') { const e = this.nearest(z, z.r); if (e) for (const s of [-1, 1]) this.shots.push({ kind: 'orb', x: z.x + s * 0.4, y: z.y + 2.5, z: z.z, vx: s * 5, vy: 4, vz: 0, g: 0, mult: z.mult, el: z.el, by: z.by, life: 1.8, r: 0.5, blow: 1, homing: e, turn: 7 }); }
      if (z.kind === 'rain') this.area(z.x, z.z, z.r, 6.3, 0, { mult: 0.85, el: 'Bloom', by: z.by, zone: true });
      if (z.kind === 'bud') { z.tick = 9; this.area(z.x, z.z, z.r, 6.3, 0, { mult: 1.4, el: 'Bloom', by: z.by, plain: true, zone: true, blow: 4 }); this.emit('blast', { x: z.x, y: z.y, z: z.z, r: 3, el: 'Bloom', small: true }); if (this.me.hp > 0) { this.me.hp = Math.min(this.me.max, this.me.hp + this.me.max * 0.03); } }
    }
    this.zones = this.zones.filter(z => z.t < z.life);
  }
}
