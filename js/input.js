// Keyboard, mouse, touch and gamepad, merged into one set of controls.
const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab']);
const PAD_KEYS = [[0, 'Space'], [2, 'ShiftLeft'], [1, 'Back'], [3, 'KeyF'], [4, 'KeyQ'], [5, 'KeyE'], [7, 'Attack'], [9, 'Escape'], [8, 'KeyM'], [11, 'KeyC'], [12, 'ArrowUp'], [13, 'ArrowDown'], [14, 'ArrowLeft'], [15, 'ArrowRight']];

export class Input {
  constructor({ view, key, lift: up, gesture, playing }) {
    Object.assign(this, { keys: new Set(), look: [0, 0], zoom: 0, stick: [0, 0], pad: null, padWas: {}, key, up, view, refused: false, touch: matchMedia('(pointer: coarse)').matches });
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      gesture();
      if (GAME_KEYS.has(e.code) && playing()) e.preventDefault();
      if (e.repeat) return;
      this.keys.add(e.code);
      if (key(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { this.keys.delete(e.code); up(e.code); });
    addEventListener('blur', () => this.release());
    addEventListener('click', gesture);
    addEventListener('contextmenu', e => e.preventDefault());

    // Mouse: the view captures the pointer; without capture, dragging looks around
    let drag = false;
    view.addEventListener('mousedown', e => {
      drag = true;
      if (!playing() || this.touch) return;
      if (!this.captured()) { this.capture(); if (!this.refused) return; }
      const code = e.button === 2 ? 'ShiftRight' : e.button === 0 ? 'Attack' : null;
      if (code) { this.keys.add(code); key(code); }
    });
    addEventListener('mouseup', e => { drag = false; const code = e.button === 2 ? 'ShiftRight' : 'Attack'; if (this.keys.delete(code)) up(code); });
    addEventListener('mousemove', e => { if (this.captured() || (drag && !this.touch)) { this.look[0] += e.movementX; this.look[1] += e.movementY; } });
    view.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY); }, { passive: true });

    // Touch: left half is a stick, right half looks around, buttons press keys
    const fingers = new Map(), knob = document.querySelector('#stick i');
    view.addEventListener('touchstart', e => { for (const t of e.changedTouches) fingers.set(t.identifier, { x: t.clientX, y: t.clientY, x0: t.clientX, y0: t.clientY, move: t.clientX < innerWidth * 0.42 }); }, { passive: true });
    addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        const f = fingers.get(t.identifier);
        if (!f) continue;
        if (f.move) { const x = (t.clientX - f.x0) / 55, y = (t.clientY - f.y0) / 55, l = Math.max(1, Math.hypot(x, y)); this.stick = [x / l, y / l]; knob.style.transform = `translate(${x / l * 34}px,${y / l * 34}px)`; }
        else { this.look[0] += (t.clientX - f.x) * 1.7; this.look[1] += (t.clientY - f.y) * 1.7; }
        f.x = t.clientX; f.y = t.clientY;
      }
    }, { passive: true });
    const lift = e => { gesture(); for (const t of e.changedTouches) { if (fingers.get(t.identifier)?.move) { this.stick = [0, 0]; knob.style.transform = ''; } fingers.delete(t.identifier); } };
    addEventListener('touchend', lift); addEventListener('touchcancel', lift);
    for (const b of document.querySelectorAll('[data-key]')) {
      b.addEventListener('pointerdown', e => { e.preventDefault(); this.keys.add(b.dataset.key); key(b.dataset.key); });
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { if (this.keys.delete(b.dataset.key)) up(b.dataset.key); });
    }
  }

  captured() { return document.pointerLockElement === this.view; }
  capture() { try { this.view.requestPointerLock()?.catch?.(() => { this.refused = true; }); } catch { this.refused = true; } }
  free() { if (this.captured()) { this.freed = true; document.exitPointerLock(); } }
  release() { this.keys.clear(); this.stick = [0, 0]; }
  held(...codes) { return codes.some(c => this.keys.has(c)); }

  poll(dt) {
    this.pad = [...(navigator.getGamepads?.() || [])].find(p => p && p.mapping === 'standard') || null;
    if (!this.pad) return;
    for (const [i, code] of PAD_KEYS) {
      const on = !!this.pad.buttons[i]?.pressed, was = this.padWas[i];
      this.padWas[i] = on;
      if (on && !was) this.key(code, true); else if (was && !on) this.up(code);
    }
    const [, , x, y] = this.pad.axes;
    if (Math.hypot(x, y) > 0.15) { this.look[0] += x * dt * 900; this.look[1] += y * dt * 620; }
  }

  // x right, y towards the camera
  move() {
    let x = (this.held('KeyD', 'ArrowRight') ? 1 : 0) - (this.held('KeyA', 'ArrowLeft') ? 1 : 0), y = (this.held('KeyS', 'ArrowDown') ? 1 : 0) - (this.held('KeyW', 'ArrowUp') ? 1 : 0);
    if (Math.hypot(...this.stick) > 0.15) [x, y] = this.stick;
    if (this.pad && Math.hypot(this.pad.axes[0], this.pad.axes[1]) > 0.2) [x, y] = this.pad.axes;
    const l = Math.max(1, Math.hypot(x, y));
    return [x / l, y / l];
  }
  sprint() { return this.held('ShiftLeft', 'ShiftRight') || !!this.pad?.buttons[2]?.pressed; }
  takeLook() { const l = this.look; this.look = [0, 0]; return l; }
  takeZoom() { const z = this.zoom; this.zoom = 0; return z; }
}
