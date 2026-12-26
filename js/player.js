// How Liora gets around: walking, sprinting, jumping, gliding, climbing and swimming.
import { clamp, ease, lerp, wrapAngle } from './math.js';
import { EDGE } from './world.js';

export const SPEED = { walk: 1.7, run: 4.9, sprint: 7.6, swim: 2.5, dash: 3.9, glide: 6.8, climb: 1.9 };
const GRAVITY = 17, JUMP = 6.6, STEEP = 1.25, FLOAT = 1.24, MAX = 100;

export class Player {
  constructor(at) {
    Object.assign(this, { x: at.x, y: 0, z: at.z, yaw: at.yaw || 0, vx: 0, vy: 0, vz: 0, mode: 'ground', stamina: MAX, rest: 0, tired: false, slip: 0, leap: 0, climbing: [0, 0], slope: 0, speed: 0, dash: 0, events: [] });
  }

  spend(n) { this.stamina = Math.max(0, this.stamina - n); this.rest = 0.9; if (!this.stamina) this.tired = true; }

  // A quick step in a direction, or backwards without one
  dodge(x, z) {
    const l = Math.hypot(x, z), d = l > 0.2 ? [x / l, z / l] : [Math.sin(this.yaw), Math.cos(this.yaw)];
    this.dash = 0.26; this.dashDir = d; this.yaw = Math.atan2(d[0], d[1]); this.spend(12);
  }

  // i: { x, z } wanted direction in the world (length up to 1), jump (just pressed), sprint, walk, drop
  step(dt, i, world) {
    this.events.length = 0;
    const want = Math.min(1, Math.hypot(i.x, i.z));
    this.rest -= dt; this.slip -= dt; this.dash = Math.max(0, this.dash - dt);
    if (this.rest <= 0 && this.mode !== 'climb' && this.mode !== 'glide') this.stamina = Math.min(MAX, this.stamina + 30 * dt);
    if (this.stamina > 25) this.tired = false;
    this[this.mode](dt, i, want, world);
    const far = Math.hypot(this.x, this.z);
    if (far > EDGE) { this.x *= EDGE / far; this.z *= EDGE / far; }
    if (this.mode !== 'climb') world.push(this, 0.28);
    this.speed = this.mode === 'climb' ? 0 : Math.hypot(this.vx, this.vz);
  }

  steer(dt, i, want, speed, grip, turn) {
    const k = ease(grip, dt), l = Math.hypot(i.x, i.z) || 1;
    this.vx = lerp(this.vx, i.x / l * speed * want, k); this.vz = lerp(this.vz, i.z / l * speed * want, k);
    if (want > 0.05 && !i.face) this.yaw = wrapAngle(this.yaw + wrapAngle(Math.atan2(i.x, i.z) - this.yaw) * ease(turn, dt));
  }

  // Starts climbing if the way ahead is a cliff
  grab(i, want, world) {
    if (want < 0.3 || this.tired || this.slip > 0) return false;
    const l = Math.hypot(i.x, i.z), ax = this.x + i.x / l * 0.45, az = this.z + i.z / l * 0.45, [gx, gz] = world.slope(ax, az, 0.6), s = Math.hypot(gx, gz);
    if (s < STEEP * 1.15 || (gx * i.x + gz * i.z) / (s * l) < 0.35 || world.height(ax, az) < this.y + 0.35) return false;
    Object.assign(this, { mode: 'climb', x: ax, z: az, vx: 0, vz: 0, vy: 0, leap: 0 });
    this.y = world.height(ax, az);
    this.events.push('grab');
    return true;
  }

  ground(dt, i, want, world) {
    const fast = i.sprint && want > 0.3 && !this.tired, deep = clamp(1 + world.height(this.x, this.z) * 0.45, 0.45, 1);
    if (fast) this.spend(13 * dt);
    if (this.dash > 0) { const v = lerp(6.5, 15, this.dash / 0.26); this.vx = this.dashDir[0] * v; this.vz = this.dashDir[1] * v; }
    else this.steer(dt, i, want, (fast ? SPEED.sprint : i.walk ? SPEED.walk : SPEED.run) * (this.y < 0 ? deep : 1), 11, 12);
    if (i.jump) { this.vy = JUMP; this.mode = 'air'; this.events.push('jump'); return; }
    if (this.dash <= 0 && this.grab(i, want, world)) return;
    const [gx, gz] = world.slope(this.x, this.z), s = Math.hypot(gx, gz), onTerrain = this.y < world.height(this.x, this.z) + 0.1;
    if (onTerrain && s > STEEP) { // too steep to stand on
      this.vx -= gx / s * 26 * dt; this.vz -= gz / s * 26 * dt;
      const up = (this.vx * gx + this.vz * gz) / s;
      if (up > 0) { this.vx -= gx / s * up; this.vz -= gz / s * up; }
    }
    const k = 1 / Math.sqrt(1 + (onTerrain ? Math.min(s, 1) ** 2 : 0) * 0.5);
    this.x += this.vx * dt * k; this.z += this.vz * dt * k;
    const g = world.floor(this.x, this.z, this.y);
    if (g < this.y - 0.5) { this.mode = 'air'; this.vy = 0; return; }
    this.y = g; this.vy = 0;
    if (g < -FLOAT) { this.mode = 'swim'; this.events.push('splash'); }
  }

  air(dt, i, want, world) {
    this.steer(dt, i, want, Math.max(SPEED.run * 0.8, Math.hypot(this.vx, this.vz) * 0.98), 2.6, 7);
    this.vy = Math.max(-32, this.vy - GRAVITY * dt);
    if (i.jump && !this.tired && this.y - world.floor(this.x, this.z, this.y) > 1.1) { this.mode = 'glide'; this.events.push('glide'); return; }
    this.fly(dt, i, want, world);
  }

  glide(dt, i, want, world) {
    const draft = world.draft(this.x, this.y, this.z);
    this.steer(dt, i, Math.max(want, 0.12), want > 0.05 ? SPEED.glide : 1, 2.2, 3.2);
    this.vy = lerp(this.vy, draft ? 6 : -1.7, ease(draft ? 2.4 : 5, dt));
    if (!draft) this.spend(4.2 * dt);
    if (i.jump || i.drop || this.tired) { this.mode = 'air'; this.events.push('fold'); return; }
    this.fly(dt, i, want, world);
  }

  fly(dt, i, want, world) {
    if (this.vy < 4 && this.grab(i, want, world)) return;
    const x = this.x, z = this.z;
    this.x += this.vx * dt; this.z += this.vz * dt; this.y += this.vy * dt;
    const wall = world.height(this.x, this.z);
    if (wall > this.y + 0.6) { this.x = x; this.z = z; this.vx *= 0.2; this.vz *= 0.2; } // bumped into a cliff
    const g = world.floor(this.x, this.z, this.y - Math.min(0, this.vy * dt));
    if (g < -FLOAT && this.y < -FLOAT + 0.15) { this.mode = 'swim'; this.vy *= 0.25; this.events.push('splash'); return; }
    if (this.y <= g) { this.y = g; this.mode = 'ground'; this.events.push('land'); this.impact = -this.vy; this.vy = 0; }
  }

  climb(dt, i, want, world) {
    const [gx, gz] = world.slope(this.x, this.z, 0.6), s = Math.hypot(gx, gz) || 1, nx = gx / s, nz = gz / s;
    this.yaw = wrapAngle(this.yaw + wrapAngle(Math.atan2(nx, nz) - this.yaw) * ease(10, dt));
    // Towards the wall is up, along it is sideways
    let up = i.x * nx + i.z * nz, across = i.x * nz - i.z * nx;
    if (i.jump && this.stamina > 12) { this.leap = 0.32; this.spend(12); this.events.push('leap'); }
    let speed = SPEED.climb;
    if (this.leap > 0) { this.leap -= dt; speed *= 3.4; if (want < 0.2) up = 1; }
    this.climbing = [up * want ? up * speed : this.leap > 0 ? speed : 0, across * speed];
    if (want > 0.1) this.spend(5.5 * dt); else this.rest = 0.3;
    const run = up * speed * dt / Math.sqrt(1 + s * s), slide = across * speed * dt;
    if (want > 0.1 || this.leap > 0) { this.x += nx * run + nz * slide; this.z += nz * run - nx * slide; }
    this.y = world.height(this.x, this.z);
    this.slope = clamp(Math.PI / 2 - Math.atan(s), 0, 0.8);
    if (i.drop || this.tired) { this.mode = 'air'; this.slip = 0.7; this.vx = -nx * 2.4; this.vz = -nz * 2.4; this.vy = 0; this.x -= nx * 0.5; this.z -= nz * 0.5; this.y += 0.1; this.events.push('fold'); return; }
    if (s < STEEP * 0.8 || this.y < -FLOAT) { // over the top, or down at the foot
      this.mode = 'ground'; this.leap = 0; this.slip = 0.25;
      if (up > 0) { this.vx = nx * 2.6; this.vz = nz * 2.6; }
    }
  }

  swim(dt, i, want, world) {
    const fast = i.sprint && want > 0.3 && !this.tired;
    if (fast) this.spend(9 * dt);
    this.steer(dt, i, want, fast ? SPEED.dash : SPEED.swim, 3.2, 5);
    if (this.grab(i, want, world)) return;
    this.x += this.vx * dt; this.z += this.vz * dt;
    this.y = lerp(this.y, -FLOAT, ease(5, dt)); this.vy = 0;
    const g = world.floor(this.x, this.z, this.y);
    if (g > -FLOAT + 0.04) { this.mode = 'ground'; this.y = g; }
  }
}
