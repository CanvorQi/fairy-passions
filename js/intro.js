// Studio ident: the Bihune emblem settles in, a band of light crosses it, the letters rise one by one.
import { clamp, smooth } from './math.js';

const PAPER = '#fdf7ef', NAVY = '#2b3a4a';
const LETTERS = [[0, 0.178], [0.19, 0.247], [0.27, 0.442], [0.46, 0.63], [0.65, 0.822], [0.842, 1]]; // left and right edge in the lettering
const EMBLEM = 0.25, FIRST = 1.15, STEP = 0.09, GAMES = 1.95, OUT = [3.7, 4.5];
export const INTRO_LENGTH = 4.7;

const load = name => { const i = new Image(); i.src = new URL(`../img/${name}.webp`, import.meta.url).href; return i; };
const emblem = load('emblem'), lettering = load('lettering');
const settle = t => 1 - (1 - clamp(t)) ** 4;

export class Intro {
  constructor(audio) { this.audio = audio; this.t = 0; this.cues = new Set(); this.glint = document.createElement('canvas'); }

  cue(at, fn) { if (this.t >= at && !this.cues.has(at)) { this.cues.add(at); fn(); } }

  // Returns true when finished
  draw(canvas, dt) {
    this.t += dt;
    const { t, audio } = this, c = canvas.getContext('2d'), W = canvas.width, H = canvas.height;
    this.cue(EMBLEM, () => audio.whoosh(0.2));
    this.cue(EMBLEM + 0.45, () => audio.beep([294, 440, 587], 0.07, 0.1, 'triangle'));
    LETTERS.forEach((_, i) => this.cue(FIRST + i * STEP, () => audio.beep([[587, 659, 740, 880, 988, 1175][i]], 0.12, 0.05, 'sine')));
    this.cue(GAMES, () => audio.chime());

    c.globalAlpha = 1; c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
    c.imageSmoothingQuality = 'high';
    const h = Math.min(H * 0.5, W * 0.62), w = h * emblem.width / (emblem.height || 1), y = H * 0.12, k = settle((t - EMBLEM) / 0.9);
    if (emblem.complete && emblem.naturalWidth && k > 0) {
      const z = 0.86 + 0.14 * k, ew = w * z, eh = h * z, x = (W - ew) / 2, top = y + (h - eh) / 2 + (1 - k) * h * 0.06;
      c.globalAlpha = smooth(0, 0.35, k); c.drawImage(emblem, x, top, ew, eh); c.globalAlpha = 1;
      const sweep = (t - 1.0) / 0.9;
      if (sweep > 0 && sweep < 1) { // light only on the emblem itself
        const g = this.glint, q = g.getContext('2d');
        g.width = Math.ceil(ew); g.height = Math.ceil(eh);
        q.drawImage(emblem, 0, 0, ew, eh); q.globalCompositeOperation = 'source-in';
        const at = (sweep * 1.8 - 0.4) * ew, s = q.createLinearGradient(at - ew * 0.16, 0, at + ew * 0.16, eh * 0.22);
        s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.5, 'rgba(255,250,235,.62)'); s.addColorStop(1, 'rgba(255,255,255,0)');
        q.fillStyle = s; q.fillRect(0, 0, ew, eh); c.drawImage(g, x, top);
      }
    }
    const lw = w * 1.42, lh = lw * lettering.height / (lettering.width || 1), lx = (W - lw) / 2, ly = y + h + H * 0.055;
    if (lettering.complete && lettering.naturalWidth) LETTERS.forEach(([a, b], i) => {
      const q = settle((t - FIRST - i * STEP) / 0.6);
      if (q <= 0) return;
      c.globalAlpha = smooth(0, 0.6, q);
      c.drawImage(lettering, a * lettering.width, 0, (b - a) * lettering.width, lettering.height, lx + a * lw, ly + (1 - q) * lh * 0.5, (b - a) * lw, lh);
    });
    const q = settle((t - GAMES) / 0.9);
    if (q > 0) {
      const size = lh * 0.4, gap = size * (1.5 - 0.35 * q);
      c.globalAlpha = q; c.fillStyle = NAVY; c.font = `600 ${size}px Montserrat, "Segoe UI", system-ui, sans-serif`; c.textBaseline = 'top'; c.textAlign = 'center';
      [...'GAMES'].forEach((ch, i) => c.fillText(ch, W / 2 + (i - 2) * (size * 0.5 + gap), ly + lh * 1.32));
    }
    c.globalAlpha = smooth(OUT[0], OUT[1], t); c.fillStyle = '#0c2a2c'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    return t > INTRO_LENGTH;
  }
}
