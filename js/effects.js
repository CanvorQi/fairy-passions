// What a fight looks like: slashes, rings, sparks, numbers and health bars. Fed by the events of combat.js.
import { add, clamp, lerp, scale, smooth } from './math.js';
import { COLORS, GLOW } from './cast.js';
import { KINDS } from './combat.js';

// Kinds of the "arc" shader
const SLASH = 0, RING = 1, WARN = 2, FIELD = 3, STAB = 4, COLUMN = 5;
const NAMES = { Scald: '#ffd9a0', Wildfire: '#ffb04a', Overgrowth: '#c6f26a', Scatter: '#9ff7d6', Freeze: '#d4f2ff', Shatter: '#ffffff', Melt: '#ffc9a0', Rimecrack: '#c9d6ff', Thunderburst: '#ffa27a', Livewire: '#b9a8ff', Stormbloom: '#dcb6ff', Winterthorn: '#bdf0d2' };
const RED = [1.9, 0.35, 0.2], { sin, cos, random } = Math;

export class Effects {
  constructor() { this.clear(); }
  clear() { this.arcs = []; this.motes = []; this.words = []; this.shake = 0; this.stop = 0; }

  arc(kind, p, size, life, color, o = {}) { this.arcs.push({ kind, p, size, life, color, t: -(o.delay || 0), yaw: 0, tilt: 0, dir: 1, ...o }); }
  spark(p, n, color, speed = 3, o = {}) {
    for (let k = 0; k < n && this.motes.length < 700; k++) { const a = random() * 6.28, u = random() * 2 - 1, r = Math.sqrt(1 - u * u), q = speed * (0.35 + random() * 0.8); this.motes.push({ p: [...p], v: [sin(a) * r * q, u * q + (o.up || 0), cos(a) * r * q], t: 0, life: (o.life || 0.5) * (0.6 + random() * 0.8), size: (o.size || 0.09) * (0.6 + random() * 0.8), color, fall: o.fall || 0, drag: o.drag ?? 3.5, kind: o.kind || 0 }); }
  }
  word(p, text, o = {}) { this.words.push({ p: add(p, [(random() - 0.5) * 0.5, random() * 0.3, (random() - 0.5) * 0.5]), text: String(text), t: 0, life: 0.95, size: 21, color: '#fff', ...o }); if (this.words.length > 40) this.words.shift(); }
  jolt(a) { this.shake = Math.max(this.shake, a); }

  on(e, audio) {
    const at = [e.x, e.y, e.z], c = GLOW[e.el] || GLOW.Physical;
    switch (e.type) {
      case 'slash': { const [tilt, dir, r, full] = e.move.slash; this.arc(SLASH, at, r, full ? 0.34 : 0.24, c, { yaw: e.yaw, tilt, dir, wide: full ? 6.0 : 2.7 }); audio.swing(e.move.heavy ? 0.75 : 1); break; }
      case 'stab': this.arc(STAB, at, e.move.stab, 0.2, c, { yaw: e.yaw }); audio.swing(1.25); break;
      case 'hit': this.spark(at, e.heavy ? 18 : 9, c, e.heavy ? 6 : 4.2); this.arc(RING, at, e.heavy ? 0.8 : 0.45, 0.2, scale(c, 0.55), { up: true });
        this.word(at, e.amount, { color: COLORS[e.el], size: e.crit ? 34 : e.heavy ? 27 : 21, crit: e.crit }); if (e.name) { this.word(add(at, [0, 0.55, 0]), e.name, { color: NAMES[e.name], size: 20, life: 1.2, name: true }); this.spark(at, 16, c, 5, { size: 0.13 }); audio.react(e.name); }
        audio.hit(e.heavy, e.crit); break;
      case 'connect': this.stop = Math.max(this.stop, e.heavy ? 0.085 : 0.035); this.jolt(e.heavy ? 0.09 : 0.03); break;
      case 'block': this.spark(at, 12, [1.8, 1.5, 0.9], 5); this.word(at, 'Blocked', { color: '#d9d2bf', size: 17 }); audio.clang(); break;
      case 'break': this.spark(at, 40, [1.8, 1.5, 0.9], 7, { fall: 8 }); this.word(at, 'Guard broken', { color: '#ffe0a0', size: 22, life: 1.3, name: true }); this.jolt(0.12); audio.clang(0.6); break;
      case 'die': this.spark(at, 46, [0.5, 1.4, 1.1], 3.2, { up: 1.5, life: 1.3, size: 0.12, fall: -1.4 }); this.arc(COLUMN, [e.x, e.y - 0.8, e.z], 0.6, 0.7, [0.15, 0.5, 0.4]); audio.vanish(); break;
      case 'ring': this.arc(RING, at, e.r, 0.5, c); this.spark(at, 26, c, 6, { up: 1 }); audio.blast(0.6); break;
      case 'blast': this.arc(RING, at, e.r, e.small ? 0.4 : 0.7, c); if (!e.small) this.arc(COLUMN, at, e.r * 0.45, 0.75, scale(c, 0.45)); if (!e.small) this.arc(RING, at, e.r * 0.75, 0.6, c, { delay: 0.12 }); this.spark(add(at, [0, 0.4, 0]), e.small ? 24 : 60, c, e.small ? 6 : 10, { up: 3, fall: 7, life: 0.8, size: 0.13 }); this.jolt(e.small ? 0.07 : 0.22); audio.blast(e.small ? 0.7 : 1.2); break;
      case 'bolt': { // a jagged line of short-lived sparks
        const n = Math.ceil(Math.hypot(...e.from.map((v, k) => e.to[k] - v)) / 1.1) + 1; let a = e.from;
        for (let k = 1; k <= n; k++) { const b = e.from.map((v, i) => lerp(v, e.to[i], k / n) + (k < n ? (random() - 0.5) * 0.9 : 0)); for (let q = 0; q < 1; q += 0.12) this.motes.push({ p: a.map((v, i) => lerp(v, b[i], q)), v: [0, 0, 0], t: 0, life: 0.16 + random() * 0.14, size: 0.13, color: c, fall: 0, drag: 0, kind: 0 }); a = b; }
        this.spark(e.to, 8, c, 4); audio.zap(); break;
      }
      case 'ward': this.arc(RING, at, 1, 0.3, GLOW.Ember, { up: true }); this.spark(at, 14, GLOW.Ember, 4); audio.clang(0.8); break;
      case 'warn': if (e.ring) this.arc(WARN, [e.x, e.gy, e.z], e.ring, e.wind, RED); this.spark(at, 1, [2.2, 0.6, 0.3], 0, { size: 0.75, life: 0.3 }); break;
      case 'quake': this.arc(RING, at, e.r * 1.15, 0.45, [1.5, 1.1, 0.7]); this.spark(add(at, [0, 0.2, 0]), 50, [0.8, 0.65, 0.45], 8, { up: 3, fall: 12, life: 0.8, size: 0.14 }); this.jolt(0.2); audio.blast(1); break;
      case 'foeslash': this.arc(SLASH, at, e.r, 0.24, [1.3, 0.55, 0.35], { yaw: e.yaw, tilt: e.kind === 'cairn' ? 0.1 : 0.5, dir: 1, wide: 2.4 }); audio.swing(0.7); break;
      case 'shot': audio.loose(e.kind); this.spark(at, 5, c, 2); break;
      case 'foeshot': audio.loose('orb'); this.spark(at, 12, GLOW[e.el] || GLOW.Ember, 2.5); break;
      case 'erupt': { const high = e.el === 'Storm'; this.arc(RING, at, e.r * 1.1, 0.4, c); this.arc(COLUMN, at, e.r * (high ? 0.3 : 0.55), high ? 0.35 : 0.6, scale(c, high ? 1.1 : 0.6)); this.spark(add(at, [0, 0.2, 0]), 26, c, 6, { up: 4, fall: 9, life: 0.7, size: 0.13 }); this.jolt(0.1); if (high) audio.zap(); audio.blast(0.6); break; }
      case 'phase': this.arc(RING, at, e.r || 8, 0.9, c); this.arc(RING, at, (e.r || 8) * 0.6, 0.7, c, { delay: 0.15 }); this.arc(COLUMN, at, 2.4, 1, scale(c, 0.6)); this.spark(add(at, [0, 1.2, 0]), 70, c, 11, { up: 2, life: 1.1, size: 0.15 }); this.jolt(0.3); audio.roar(e.el); break;
      case 'rise': this.arc(RING, at, e.small ? 1.6 : 4.5, 0.8, c); this.arc(COLUMN, at, e.small ? 0.7 : 2, 1.1, scale(c, 0.6)); this.spark(add(at, [0, 0.4, 0]), e.small ? 18 : 60, c, e.small ? 3 : 6, { up: 3, life: 1.1, size: 0.13 }); if (!e.small) audio.roar(e.el); break;
      case 'toll': this.arc(RING, at, 2.2, 0.7, scale(c, 0.8), { up: true }); this.spark(at, 10, c, 2.4); audio.toll(); break;
      case 'burst-shot': this.spark(at, 12, e.kind === 'rock' ? [0.8, 0.65, 0.45] : c, 4, { fall: 4 }); if (e.kind === 'rock') { this.jolt(0.08); audio.blast(0.6); } break;
      case 'hurt': this.word(at, e.amount, { color: '#ff7a68', size: 26 }); this.jolt(0.1); this.spark(at, 10, [1.8, 0.4, 0.3], 3); audio.hurt(); break;
      case 'heal': this.word(at, '+' + e.amount, { color: '#a5f58a', size: 21 }); this.spark(add(at, [0, -0.7, 0]), 9, [0.5, 1.5, 0.9], 1, { up: 1.2, life: 1, fall: -1 }); break;
      case 'perfect': this.word(at, 'Perfect dodge', { color: '#fff1c4', size: 22, life: 1.2, name: true }); this.spark(at, 26, [1.3, 1.4, 1.6], 5); audio.chime(7); break;
      case 'dash': this.spark(add(at, [0, 0.4, 0]), 12, [0.6, 0.9, 0.9], 1.6, { life: 0.4 }); audio.whoosh(0.2); break;
      case 'swap': { const g = GLOW[e.el] || c; this.arc(RING, at, 1.6, 0.4, g); this.spark(add(at, [0, 0.9, 0]), 26, g, 3.4); audio.swap(); break; }
      case 'spot': this.word(at, '!', { color: '#ffd25a', size: 38, life: 0.9, name: true }); break;
      case 'skill': case 'burst': { const g = GLOW[e.el]; this.arc(RING, [e.x, e.y + 0.05, e.z], e.type === 'burst' ? 2.6 : 1.6, 0.6, g); if (e.type === 'burst') audio.burstCall(); else audio.cast(e.el); break; }
      default:
    }
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 0.55);
    for (const list of [this.arcs, this.motes, this.words]) { for (const o of list) o.t += dt; }
    for (const m of this.motes) { const k = Math.exp(-m.drag * dt); m.v = scale(m.v, k); m.v[1] -= m.fall * dt; m.p = add(m.p, m.v, dt); }
    this.arcs = this.arcs.filter(o => o.t < o.life); this.motes = this.motes.filter(o => o.t < o.life); this.words = this.words.filter(o => o.t < o.life);
  }

  // Continuous glow around projectiles and lasting effects
  live(combat, dt) {
    for (const s of combat.shots) { const c = GLOW[s.el] || GLOW.Physical, n = s.kind === 'rock' ? 0 : s.kind === 'arrow' ? 0.5 : 0.8; if (dt && random() < n) this.spark([s.x, s.y, s.z], 1, scale(c, 0.8), 0.4, { life: 0.35, size: s.kind === 'arrow' ? 0.05 : 0.12 }); }
    if (!dt) return;
    for (const z of combat.zones) {
      const c = GLOW[z.took || z.el], rate = { whirl: 5, pool: 0.5, snare: 0.8, rain: 2, bud: 0.8, blizzard: 6, fire: 4, eye: 1.2, moon: 1.2, lantern: 2, debt: 2 }[z.kind];
      for (let k = rate; k > 0; k--) {
        if (random() > k) break;
        const a = random() * 6.28, q = Math.sqrt(random()) * (z.show || z.r);
        if (z.kind === 'whirl') { const h = random(), r = 0.35 + h * z.r * 0.55; this.motes.push({ p: [z.x + sin(a) * r, z.y + h * 4.6, z.z + cos(a) * r], v: [cos(a) * 9, 2.5, -sin(a) * 9], t: 0, life: 0.32, size: 0.1 + random() * 0.1, color: k > 3 && z.took ? GLOW[z.took] : GLOW.Gale, fall: 0, drag: 1, kind: 0 }); }
        else if (z.kind === 'blizzard') { const h = random() * 3.6; this.motes.push({ p: [z.x + sin(a) * q, z.y + h, z.z + cos(a) * q], v: [cos(a) * 4 + z.vx, -1.2, -sin(a) * 4 + z.vz], t: 0, life: 0.5, size: 0.06 + random() * 0.09, color: c, fall: 0, drag: 0.6, kind: 0 }); }
        else if (z.kind === 'fire') this.spark([z.x + sin(a) * z.r, z.y + 0.15, z.z + cos(a) * z.r], 1, c, 0.5, { up: 2.4, life: 0.7, size: 0.2, drag: 0.8 });
        else if (z.show || z.kind === 'lantern') this.spark([z.x + sin(a) * 0.3, z.y + (z.show ? 2.5 : 3.4) + cos(a) * 0.3, z.z], 1, c, 0.8, { life: 0.4, size: 0.12 });
        else if (z.kind === 'rain') this.motes.push({ p: [z.x + sin(a) * q, z.y + 7, z.z + cos(a) * q], v: [0, -21, 0], t: 0, life: 0.33, size: 0.55, color: c, fall: 0, drag: 0, kind: 2 });
        else this.spark([z.x + sin(a) * q, z.y + 0.15, z.z + cos(a) * q], 1, scale(c, 0.8), 0.3, { up: 1.3, life: 1, size: 0.08, drag: 0.8 });
      }
    }
  }

  // Instances for the arc shader: [x y z size] [yaw tilt progress kind] [r g b extra]
  instances(combat, time) {
    const out = [];
    for (const a of this.arcs) if (a.t >= 0) out.push(...a.p, a.size, a.yaw, a.tilt, a.t / a.life, a.up ? RING + 10 : a.kind, ...a.color, a.kind === SLASH ? a.dir * a.wide : 0);
    for (const z of combat.zones) out.push(z.x, z.y, z.z, z.show || z.r, time * (z.kind === 'whirl' ? 4 : 0.35), 0, Math.min(clamp(z.t * 4), clamp((z.life - z.t) * 3)), FIELD, ...scale(GLOW[z.took || z.el], z.kind === 'whirl' ? 0.35 : 0.6), 0);
    return out;
  }
  sprites(put, combat, time) {
    for (const m of this.motes) put(m.p, m.size * (m.kind === 2 ? 1 : 1 - m.t / m.life), scale(m.color, m.kind === 2 ? 0.8 : 1), m.kind);
    for (const s of combat.shots) {
      const p = [s.x, s.y, s.z]; if (s.kind === 'rock') continue;
      if (s.kind === 'arrow') { if (s.el !== 'Physical') put(p, 0.4, scale(GLOW[s.el], 0.6)); continue; }
      const c = GLOW[s.el]; put(p, s.foe ? 0.62 : 0.5, c); put(p, 0.3, [1.6, 1.5, 1.4]); put(p, 0.4 + sin(time * 12) * 0.05, scale(c, 0.5), 1);
    }
    for (const z of combat.zones) if (z.show || z.kind === 'lantern') { const c = GLOW[z.el], p = [z.x, z.y + (z.show ? 2.5 : 3.4) + sin(time * 2) * 0.08, z.z], s = z.show ? 1 : 1.5; put(p, 0.34 * s, scale(c, 0.6)); put(p, 0.16 * s, [1.5, 1.4, 1.5]); put(p, (0.3 + sin(time * 9) * 0.03) * s, scale(c, 0.45), 1); }
    for (const e of combat.enemies) {
      if (e.state === 'dead') continue;
      const K = KINDS[e.kind], a = e.aura?.el || (e.burn > 0 ? 'Ember' : null);
      if (a) for (let k = 0; k < 5; k++) { const h = (time * 0.7 + k * 0.2) % 1, q = k * 2.4 + time * 2; put([e.x + sin(q) * K.r * 1.2, e.y + h * K.tall, e.z + cos(q) * K.r * 1.2], 0.13 * sin(h * 3.14), GLOW[a]); }
    }
  }

  // Numbers and health bars on a flat canvas above the picture. see(p) gives [x, y, depth] or null
  overlay(c, W, H, k, combat, player, see) {
    c.clearRect(0, 0, W, H); c.textAlign = 'center'; c.lineJoin = 'round';
    for (const e of combat.enemies) {
      const far = Math.hypot(e.x - player.x, e.z - player.z);
      const K = KINDS[e.kind]; if (e.state === 'dead' || !e.seen || far > 32 || K.boss) continue; // a boss has its own bar
      const s = see([e.x, e.y + K.tall + 0.32, e.z]); if (!s) continue;
      const big = K.poise > 10, w = (big ? 150 : 78) * k * clamp(9 / s[2], 0.62, 1), h = (big ? 8 : 5.5) * k, x = s[0] - w / 2, y = s[1];
      e.ghost = Math.max(e.hp, lerp(e.ghost ?? e.max, e.hp, 0.06));
      c.globalAlpha = 1 - smooth(24, 32, far); c.fillStyle = 'rgba(9,24,28,.72)'; c.fillRect(x - 1.5 * k, y - 1.5 * k, w + 3 * k, h + 3 * k);
      c.fillStyle = '#ffe6b8'; c.fillRect(x, y, w * e.ghost / e.max, h); c.fillStyle = '#ea5a4c'; c.fillRect(x, y, w * e.hp / e.max, h);
      if (K.shield) { c.fillStyle = 'rgba(9,24,28,.72)'; c.fillRect(x - 1.5 * k, y + h + 2.5 * k, w + 3 * k, 4.5 * k); c.fillStyle = '#e8d9a8'; c.fillRect(x, y + h + 3.2 * k, w * Math.max(0, e.shield) / K.shield, 3 * k); }
      c.font = `600 ${12 * k}px "Segoe UI", system-ui, sans-serif`; c.fillStyle = '#f7f0e0'; c.strokeStyle = 'rgba(9,24,28,.8)'; c.lineWidth = 3 * k;
      const label = `Lv. ${e.level}` + (big || far < 9 ? `  ${K.name}` : ''); c.strokeText(label, s[0], y - 5 * k); c.fillText(label, s[0], y - 5 * k);
      if (e.aura) { c.fillStyle = COLORS[e.aura.el]; c.beginPath(); c.arc(x + w + 9 * k, y + h / 2, 4.5 * k, 0, 7); c.fill(); }
    }
    for (const w of this.words) {
      const s = see(w.p); if (!s) continue;
      const u = w.t / w.life, pop = w.t < 0.12 ? lerp(w.crit ? 2 : 1.5, 1, w.t / 0.12) : 1, size = w.size * k * pop * clamp(10 / s[2], 0.7, 1.15), y = s[1] - (1 - (1 - u) ** 2) * 46 * k;
      c.globalAlpha = 1 - smooth(0.65, 1, u); c.font = `700 ${size}px ${w.name ? '"Palatino Linotype", Palatino, Georgia, serif' : '"Segoe UI", system-ui, sans-serif'}`;
      c.lineWidth = Math.max(3 * k, size * 0.15); c.strokeStyle = 'rgba(14,26,30,.75)'; c.strokeText(w.text, s[0], y); c.fillStyle = w.color; c.fillText(w.text, s[0], y);
    }
    c.globalAlpha = 1;
  }
}
