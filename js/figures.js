// Models on the graphics card: made in workers, then animated as characters with a weapon.
import { ease, lerp, smooth } from './math.js';
import { CAST } from './cast.js';
import { Actor } from './actor.js';
import { faceTextures } from './face.js';
import { placeWeapon } from './weapons.js';

const LAYOUT = [3, 3, 2, 4, 4, 4];

// Sculpts everything in `jobs` ([type, id]) on several threads. `done(ready, all)` reports progress, `store` names the cache
export function sculptAll(r, jobs, store, done) {
  return new Promise((resolve, reject) => {
    const out = { cast: {}, weapon: {}, creature: {} }, queue = [...jobs], team = [], n = Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
    let ready = 0;
    const stop = () => team.forEach(w => w.terminate());
    for (let k = 0; k < n; k++) {
      const w = new Worker(new URL('./builder.js', import.meta.url), { type: 'module' }), next = () => { const j = queue.shift(); if (j) w.postMessage({ type: j[0], id: j[1], store }); };
      team.push(w);
      w.onerror = e => { stop(); reject(new Error(e.message || 'a model could not be made')); };
      w.onmessage = ({ data: { type, id, data, index, rig } }) => {
        out[type][id] = { mesh: r.mesh({ data, layout: LAYOUT, index }), rig };
        done(++ready, jobs.length);
        if (ready === jobs.length) { stop(); resolve(out); } else next();
      };
      next();
    }
  });
}

export class Figure {
  constructor(r, id, made) {
    this.id = id; this.who = CAST[id]; this.mesh = made.cast[id].mesh; this.weapon = made.weapon[this.who.weapon].mesh;
    this.face = r.faces(faceTextures(this.who.look)); this.actor = new Actor(made.cast[id].rig.chains, made.cast[id].rig.count);
    this.armed = false; this.grow = 1; this.glow = 0;
  }
  update(dt, s, armed, time) {
    if (armed !== this.armed) { this.armed = armed; this.grow = 0; }
    this.grow = Math.min(1, this.grow + dt * 5); this.glow = lerp(this.glow, 0, ease(5, dt));
    this.actor.update(dt, s);
    placeWeapon(this.actor, this.who, armed, 0.05 + 0.95 * smooth(0, 1, this.grow), time);
  }
}
