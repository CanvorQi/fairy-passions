// Everything is synthesised: wind, water, footsteps, chimes and the music written down in music.js.
import { TRACKS } from './music.js';

const midi = n => 440 * 2 ** ((n - 69) / 12);

export class Audio {
  constructor() { this.ctx = null; this.fight = 0; this.boss = 0; this.muted = false; this.piece = 'island'; this.levels = [0.6, 0.8]; }

  // Browsers only allow sound after a user gesture
  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.out = this.gain(0); this.master = this.gain(1); this.music = this.gain(1);
    this.master.connect(this.out);
    // A soft echo gives the music some air
    const echo = c.createDelay(1), back = this.gain(0.34), wet = this.gain(0.3);
    echo.delayTime.value = 0.41;
    this.music.connect(this.out); this.music.connect(echo); echo.connect(back).connect(echo); echo.connect(wet).connect(this.out);
    this.out.connect(c.createDynamicsCompressor()).connect(c.destination);
    this.setVolumes(...this.levels); this.setMuted(this.muted);
    const buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    const loop = (type, f, q) => { const s = c.createBufferSource(), g = this.gain(0), n = this.filter(type, f, q); s.buffer = buf; s.loop = true; s.connect(n).connect(g).connect(this.master); s.start(); return { g: g.gain, f: n.frequency }; };
    this.wind = loop('bandpass', 420, 0.7); this.sea = loop('lowpass', 520, 0.4);
    this.play(this.piece, 0.4);
  }

  gain(v) { const g = this.ctx.createGain(); g.gain.value = v; return g; }
  filter(type, f, q = 1) { const n = this.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.value = m ? 0 : 0.7; }
  sleep(on) { if (this.ctx) (on ? this.ctx.suspend() : this.ctx.resume()).catch(() => {}); }
  setVolumes(music, effects) {
    this.levels = [music, effects];
    if (this.ctx) { this.music.gain.value = music * 0.8; this.master.gain.value = effects * 1.1; }
  }

  // air: speed through the wind 0..1, shore: nearness of water 0..1
  update(playing, air, shore, time) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.wind.g.setTargetAtTime(playing ? 0.025 + 0.02 * Math.sin(time * 0.4) + air * 0.3 : 0, t, 0.3); this.wind.f.setTargetAtTime(380 + air * 700, t, 0.3);
    this.sea.g.setTargetAtTime(playing ? shore * (0.09 + 0.06 * Math.sin(time * 0.9)) : 0, t, 0.5);
    if (playing) this.sequence();
  }

  // Each piece has its own bus, so the old one fades out under the new one
  play(name, pause) {
    const c = this.ctx, t = c.currentTime, old = this.bus;
    if (old) { old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.setTargetAtTime(0, t, pause * 0.5); setTimeout(() => old.disconnect(), 9000); }
    this.bus = this.gain(0); this.bus.connect(this.music); this.bus.gain.setTargetAtTime(1, t + pause, 0.25);
    this.piece = name; this.step = 0; this.since = t; this.next = t + pause;
  }
  // The piece that fits what is going on. Fights cut in at once, everything else takes its time
  suit(name) {
    if (!this.ctx) { this.piece = name; return; }
    const now = this.ctx.currentTime, hurry = name === 'battle';
    if (name === this.piece) { this.other = null; return; }
    if (this.other !== name) { this.other = name; this.asked = now; }
    if (now - this.asked > (hurry ? 0.2 : 2.5) && (hurry || now - this.since > 8)) { this.other = null; this.play(name, hurry ? 0.35 : 1.6); }
  }

  sequence() {
    const c = this.ctx, T = TRACKS[this.piece], len = 30 / T.tempo;
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05; // tab was asleep
    while (this.next < c.currentTime + 0.15) {
      const s = this.step++, bar = Math.floor(s / T.bar), i = s % T.bar, round = Math.floor(bar / T.chords.length) % T.of, t = this.next + Math.random() * 0.012, chord = T.chords[bar % T.chords.length], [type, vol, ring, cut] = T.pluck;
      this.next += len;
      if (!this.levels[0]) continue;
      if (T.arp[i] >= 0) this.note(type, midi(chord[T.arp[i]] + (round === 2 && i % 2 ? 12 : 0)), t, ring, i ? vol : vol * 1.6, cut);
      if (i === 0) for (const n of [chord[0], chord[2], chord[3]]) this.pad(midi(n), t, len * T.bar * 1.07, T.strings);
      if (T.skip && (i === 2 || i === 4)) this.burst(t, 0.05, 0.035, 'highpass', 5200, this.bus); // a brush on the drum
      if (T.bells && i === 0 && bar % 2 === 0) for (const [k, v] of [[12, 0.05], [24, 0.024], [31, 0.012]]) this.note('sine', midi(chord[2] + k), t, 4.5, v, 6000);
      if (T.drums) { // a gallop that thickens from round to round
        if (i === 0 || i === 3 || i === 6) { this.burst(t, 0.2, i ? 0.3 : 0.46, 'lowpass', i ? 150 : 110, this.bus); this.note('sine', i ? 74 : 58, t, 0.22, 0.24, 400); }
        if (i === 4) this.burst(t, 0.13, 0.16, 'bandpass', 1700, this.bus);
        this.burst(t, 0.04, i % 2 ? 0.028 : 0.05, 'highpass', 7000, this.bus); this.note('sawtooth', midi(chord[0]), t, 0.2, 0.085, 520);
        if (round > 1 && bar % 4 === 3 && i > 3) this.burst(t + len / 2, 0.1, 0.2, 'lowpass', 260, this.bus);
      } else if (this.fight > 0.05) { // drums and a low pulse while enemies are near
        const v = this.fight;
        if (i % 4 === 0 || i === 3 || i === 6) { this.burst(t, 0.22, 0.5 * v, 'lowpass', i % 4 ? 170 : 110, this.bus); this.note('sine', i % 4 ? 82 : 62, t, 0.24, 0.3 * v, 400); }
      }
      if (this.boss > 0.05) { // low brass, a choir and drums that do not rest
        const v = this.boss, low = chord[0] - (chord[0] > 42 ? 12 : 0) - (bar % 2);
        this.note('sawtooth', midi(low + (i % 4 === 2 ? 3 : 0)), t, 0.3, 0.13 * v, 620); if (i % 2 === 0) this.burst(t, 0.3, 0.32 * v, 'lowpass', 95, this.bus); if (i === 7) this.burst(t + len / 2, 0.16, 0.3 * v, 'lowpass', 210, this.bus);
        if (i === 0) for (const n of [chord[1] + 12, chord[3], chord[4]]) this.pad(midi(n), t, len * T.bar, 0.026 * v, 'sawtooth', 0.3);
      }
      const n = T.tune[bar % T.tune.length][i], [voice, loud, hold] = T.voice;
      if (n && round >= T.rest) { if (T.box) { this.note('sine', midi(n + 12), t, 1.8, loud, 7000); this.note('sine', midi(n + 24), t, 0.5, loud * 0.35, 9000); } else this.pad(midi(n - (T.drums ? 12 : 0)), t, len * hold, loud, voice, T.drums ? 0.03 : 0.07); }
    }
  }
  pad(f, t, len, vol, type = 'sawtooth', attack = 0.9) {
    const o = this.ctx.createOscillator(), g = this.gain(0), v = this.ctx.createOscillator(), d = this.gain(f * 0.004);
    o.type = type; o.frequency.value = f; v.frequency.value = 4.6; v.connect(d).connect(o.frequency);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setTargetAtTime(0, t + len * 0.72, len * 0.12);
    o.connect(this.filter('lowpass', type === 'sine' ? 3000 : type === 'triangle' ? 2400 : attack < 0.1 ? 1500 : 750)).connect(g).connect(this.bus);
    o.start(t); v.start(t); o.stop(t + len * 1.4); v.stop(t + len * 1.4);
  }

  note(type, f, t, len, vol, cut) {
    const o = this.ctx.createOscillator(), g = this.gain(0);
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(this.filter('lowpass', cut)).connect(g).connect(this.bus);
    o.start(t); o.stop(t + len);
  }

  burst(t, len, vol, type, f, out = this.master) {
    const s = this.ctx.createBufferSource(), g = this.gain(0);
    s.buffer = this.noiseBuf;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(this.filter(type, f)).connect(g).connect(out);
    s.start(t, Math.random() * 0.5, len);
  }

  beep(freqs, len = 0.08, vol = 0.12, type = 'square') {
    if (!this.ctx) return;
    freqs.forEach((f, i) => {
      const o = this.ctx.createOscillator(), g = this.gain(0), t = this.ctx.currentTime + i * len;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + len * 1.5);
      o.connect(g).connect(this.master);
      o.start(t); o.stop(t + len * 1.5);
    });
  }

  puff(len, vol, type, f) { if (this.ctx) this.burst(this.ctx.currentTime, len, vol, type, f); }
  footstep(wet) { if (wet) this.puff(0.16, 0.12, 'bandpass', 900 + Math.random() * 500); else { this.puff(0.06, 0.13, 'lowpass', 420 + Math.random() * 200); this.puff(0.09, 0.03, 'highpass', 3800); } }
  whoosh(v = 0.16) { this.puff(0.4, v, 'bandpass', 700); }
  splash() { this.puff(0.7, 0.3, 'bandpass', 800); this.puff(0.4, 0.12, 'highpass', 3000); }
  wings() { this.puff(0.5, 0.18, 'bandpass', 1300); this.beep([1175, 1480, 1760], 0.06, 0.03, 'sine'); }
  coin() { this.beep([1568, 2093], 0.045, 0.035, 'triangle'); }
  cluck() { this.beep([620, 540, 700], 0.05, 0.05, 'square'); }
  tick() { this.beep([1320], 0.05, 0.04, 'sine'); }
  chime(n = 0) { const k = 2 ** (n / 12); this.beep([587, 740, 880, 1175, 1480].map(f => f * k), 0.09, 0.09, 'sine'); }
  slide(type, a, b, len, vol) {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator(), g = this.gain(0), t = this.ctx.currentTime;
    o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + len);
  }
  swing(k = 1) { this.puff(0.2, 0.2, 'bandpass', 1500 * k); this.puff(0.1, 0.05, 'highpass', 4200 * k); }
  hit(heavy, crit) { this.puff(heavy ? 0.2 : 0.1, heavy ? 0.5 : 0.32, 'lowpass', heavy ? 700 : 1100); this.slide('triangle', heavy ? 210 : 300, 70, 0.12, 0.22); if (crit) this.beep([1760, 2349], 0.05, 0.05, 'sine'); }
  react(name) { const f = { Scald: 520, Wildfire: 392, Overgrowth: 660, Scatter: 784, Freeze: 880, Shatter: 1047, Melt: 466, Rimecrack: 740, Thunderburst: 349, Livewire: 622, Stormbloom: 698, Winterthorn: 587 }[name]; this.beep([f, f * 1.25, f * 1.5], 0.05, 0.08, 'triangle'); }
  clang(k = 1) { this.beep([1210 * k, 1830 * k], 0.03, 0.09, 'triangle'); this.puff(0.12, 0.16, 'highpass', 3000); }
  vanish() { this.slide('sine', 420, 1400, 0.5, 0.07); this.puff(0.6, 0.12, 'highpass', 2600); }
  blast(k = 1) { this.puff(0.5 + 0.3 * k, 0.55 * k, 'lowpass', 520); this.slide('sine', 130, 38, 0.45, 0.4 * k); }
  loose(kind) { if (kind === 'arrow') { this.slide('triangle', 520, 160, 0.12, 0.16); this.puff(0.16, 0.14, 'highpass', 2600); } else { this.slide('sine', 640, 980, 0.16, 0.08); this.puff(0.2, 0.1, 'bandpass', 1100); } }
  hurt() { this.puff(0.16, 0.4, 'lowpass', 600); this.slide('triangle', 240, 90, 0.2, 0.2); }
  swap() { this.puff(0.25, 0.14, 'bandpass', 1800); this.beep([880, 1320], 0.05, 0.05, 'sine'); }
  zap() { this.slide('sawtooth', 1500, 180, 0.12, 0.035); this.puff(0.14, 0.12, 'highpass', 3200); }
  cast(el) { const f = { Gale: 587, Ember: 392, Tide: 523, Bloom: 659, Frost: 784, Storm: 440 }[el] || 587; this.beep([f, f * 1.5, f * 2], 0.07, 0.08, 'triangle'); this.puff(0.5, 0.18, 'bandpass', f * 1.6); }
  burstCall() { this.beep([392, 587, 784, 1175, 1568], 0.08, 0.1, 'triangle'); this.puff(0.9, 0.2, 'bandpass', 900); }
  roar(el) { if (!this.ctx) return; const f = { Frost: 150, Storm: 92, Tide: 240 }[el] || 130; for (const k of [1, 1.27, 1.89]) this.slide('sawtooth', f * k * 1.5, f * k * 0.7, 1.3, 0.11); this.puff(1.3, 0.5, 'lowpass', 420); }
  toll() { this.beep([196, 293, 415], 0.004, 0.13, 'sine'); this.slide('sine', 98, 92, 1.6, 0.25); }
  thunder(k) { if (!this.ctx) return; const t = this.ctx.currentTime + 0.25 + (1 - k) * 1.2; this.burst(t, 1.9, 0.5 * k, 'lowpass', 190); this.burst(t + 0.3, 1.4, 0.35 * k, 'lowpass', 90); }
  fanfare() { this.beep([587, 740, 880, 1175, 880, 1175, 1480, 1760], 0.14, 0.1, 'triangle'); }

  // Used by the studio ident
  crash(v) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = Math.min(1, v / 20);
    this.burst(t, 0.12 + k * 0.4, 0.25 + k * 0.5, 'lowpass', 900 + k * 1600);
    if (v > 8) this.burst(t + 0.04, 0.35, 0.18 * k, 'highpass', 4200);
  }
  pass() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.gain(0);
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70, t);
    o.frequency.linearRampToValueAtTime(190, t + 0.6);
    o.frequency.linearRampToValueAtTime(85, t + 1.3);
    g.gain.setValueAtTime(0.02, t);
    g.gain.linearRampToValueAtTime(0.35, t + 0.65);
    g.gain.linearRampToValueAtTime(0.001, t + 1.35);
    o.connect(this.filter('lowpass', 1100)).connect(g).connect(this.master);
    o.start(t); o.stop(t + 1.4);
    this.burst(t + 0.25, 0.9, 0.3, 'bandpass', 1700);
  }
}
