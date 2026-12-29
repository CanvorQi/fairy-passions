// Models on the graphics card: made in workers, then animated as characters with a weapon.
import { ease, lerp, smooth } from './math.js';
import { CAST } from './cast.js';
import { FOLK } from './folk.js';
import { B } from './body.js';
import { Actor } from './actor.js';
import { faceTextures } from './face.js';
import { placeWeapon } from './weapons.js';

const LAYOUT = [3, 3, 2, 4, 4, 4];

// Sculpts everything in `jobs` ([type, id]) on several threads. `done(ready, all)` reports progress, `store` names the cache
export function sculptAll(r, jobs, store, done = () => {}, most = 6) {
  return new Promise((resolve, reject) => {
    const out = { cast: {}, folk: {}, weapon: {}, creature: {}, land: {} }, queue = [...jobs], team = [], n = Math.min(most, Math.max(1, (navigator.hardwareConcurrency || 4) - 2));
    let ready = 0;
    const stop = () => team.forEach(w => w.terminate());
    for (let k = 0; k < n; k++) {
      const w = new Worker(new URL('./builder.js', import.meta.url), { type: 'module' }), next = () => { const j = queue.shift(); if (j) w.postMessage({ type: j[0], id: j[1], store }); };
      team.push(w);
      w.onerror = e => { stop(); reject(new Error(e.message || 'a model could not be made')); };
      w.onmessage = ({ data: { type, id, data, index, rig } }) => {
        out[type][id] = type === 'land' ? { h: data, ground: new Uint8Array(index.buffer) } : { mesh: r.mesh({ data, layout: LAYOUT, index }), rig };
        done(++ready, jobs.length);
        if (ready === jobs.length) { stop(); resolve(out); } else next();
      };
      next();
    }
  });
}

export class Figure {
  constructor(r, id, made) {
    const { mesh, rig } = made.cast[id] || made.folk[id];
    this.id = id; this.who = CAST[id] || FOLK[id]; this.mesh = mesh; this.weapon = made.weapon[this.who.model || this.who.weapon]?.mesh;
    this.face = r.faces(faceTextures(this.who.look)); this.actor = new Actor(rig.chains, rig.count, rig.soft); if (this.who.weapon === 'Greatsword') this.actor.reach = -0.12; // both hands on the grip
    this.armed = false; this.grow = 1; this.glow = 0;
  }
  update(dt, s, armed, time) {
    if (armed !== this.armed) { this.armed = armed; this.grow = 0; }
    this.grow = Math.min(1, this.grow + dt * 5); this.glow = lerp(this.glow, 0, ease(5, dt));
    this.actor.update(dt, s);
    if (this.who.height) this.resize([s.x, s.y, s.z], this.who.height, this.who.bigHead || 1);
    if (this.weapon) placeWeapon(this.actor, this.who, armed, 0.05 + 0.95 * smooth(0, 1, this.grow), time);
  }
  // Scales the finished pose around the feet; children have larger heads
  resize(root, k, head) {
    const { palette: m, pos, count } = this.actor, h = pos[B.head];
    for (let i = 0; i < count; i++) for (let r = 0; r < 3; r++) {
      const o = i * 12 + r * 4, q = i === B.head ? head : 1;
      for (let c = 0; c < 3; c++) m[o + c] *= k * q;
      m[o + 3] = root[r] + k * (h[r] + (m[o + 3] - h[r]) * q - root[r]);
    }
  }
}
