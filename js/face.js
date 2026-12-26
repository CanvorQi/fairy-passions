// Painted faces: one square picture per expression, projected onto the front of the head.
// Pictures cover 20 cm; (0, 0) is the middle of the skull, y up, units are metres.
export const FACE = 1024;
export const EXPRESSIONS = ['open', 'half', 'closed'];
const PX = FACE / 0.2;

const mixHex = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

function paint(look, open) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = FACE;
  const c = canvas.getContext('2d');
  c.translate(FACE / 2, FACE / 2); c.scale(PX, -PX);
  c.lineCap = c.lineJoin = 'round';
  const wing = 1 - (look.plain || 0); // how far the lashes sweep out
  const line = (w, color, ...pts) => {
    c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(...pts[0]);
    for (const p of pts.slice(1)) c.bezierCurveTo(...p);
    c.stroke();
  };
  const glow = (x, y, rx, ry, color, alpha) => {
    c.save(); c.translate(x, y); c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color); g.addColorStop(1, color + '00');
    c.globalAlpha = alpha; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore();
  };

  for (const s of [-1, 1]) {
    glow(s * 0.043, -0.036, 0.021, 0.012, look.blush, 0.5);
    for (const k of [0, 1, 2]) line(0.0006, look.blush + '99', [s * (0.039 + k * 0.0045), -0.0385], [s * (0.04 + k * 0.0045), -0.037, s * (0.041 + k * 0.0045), -0.0355, s * (0.0415 + k * 0.0045), -0.034]);
    c.save(); c.translate(s * 0.0338, -0.0095); c.scale(s * 0.0192, 0.0186); // x: inner corner -1, outer +1
    const lid = y => (open === 1 ? y : -0.62 + (y + 0.62) * open);
    // The white, with the lid's shadow
    const shape = () => {
      c.beginPath(); c.moveTo(-0.92, lid(-0.22));
      c.bezierCurveTo(-0.72, lid(0.55), -0.3, lid(0.92), 0.12, lid(0.9));
      c.bezierCurveTo(0.55, lid(0.86), 0.88, lid(0.5), 1, lid(0.12));
      c.bezierCurveTo(0.92, -0.35, 0.68, -0.78, 0.2, -0.86);
      c.bezierCurveTo(-0.3, -0.9, -0.72, -0.62, -0.92, lid(-0.22));
      c.closePath();
    };
    if (open > 0) {
      c.save(); shape(); c.clip();
      c.fillStyle = '#fbf7f6'; c.fillRect(-2, -2, 4, 4);
      const ix = 0.02, iy = 0, rx = 0.62, ry = 0.9;
      const disc = (x, y, a, b, fill, turn = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill(); };
      disc(ix, iy, rx, ry, look.eyeDark);
      const g = c.createLinearGradient(0, 0.85, 0, -0.85);
      g.addColorStop(0, look.eyeDark); g.addColorStop(0.42, look.eye); g.addColorStop(1, look.eyeLight);
      disc(ix, iy - 0.02, rx * 0.88, ry * 0.91, g);
      // Rays in the iris
      c.save(); c.beginPath(); c.ellipse(ix, iy, rx * 0.86, ry * 0.88, 0, 0, 7); c.clip();
      for (let k = 0; k < 15; k++) {
        const a = Math.PI * (1.04 + k / 15 * 0.94);
        c.strokeStyle = k % 2 ? look.eyeLight : look.eye; c.globalAlpha = 0.55; c.lineWidth = 0.045;
        c.beginPath(); c.moveTo(ix + Math.cos(a) * 0.27, iy + Math.sin(a) * 0.4); c.lineTo(ix + Math.cos(a) * 0.56, iy + Math.sin(a) * 0.8); c.stroke();
      }
      c.globalAlpha = 0.75; disc(ix, iy - 0.62, 0.36, 0.2, look.eyeLight); c.restore();
      disc(ix, iy + 0.04, 0.22, 0.36, mixHex(look.eyeDark, '#0a0a14', 0.6));
      disc(ix, iy - 0.04, 0.08, 0.14, look.eye);
      // Lid shadow over the upper part
      const sh = c.createLinearGradient(0, lid(0.92), 0, lid(0.92) - 0.62);
      sh.addColorStop(0, 'rgba(60,40,70,.62)'); sh.addColorStop(1, 'rgba(60,40,70,0)');
      c.fillStyle = sh; c.fillRect(-2, -2, 4, 4);
      // Catch lights fall on the same side in both eyes
      disc(ix - s * 0.24, iy + 0.38, 0.17, 0.22, '#ffffff', s * 0.3);
      disc(ix + s * 0.26, iy - 0.4, 0.09, 0.12, 'rgba(255,255,255,.85)');
      c.restore();
      // Lower lashes
      line(0.05, look.lash + 'aa', [0.98, 0.0], [0.9, -0.4, 0.68, -0.78, 0.2, -0.87]);
      line(0.05, look.lash + 'cc', [0.72, -0.66], [0.8, -0.72, 0.86, -0.78, 0.94, -0.8]);
      line(0.045, look.lash + 'aa', [0.5, -0.8], [0.56, -0.87, 0.6, -0.92, 0.66, -0.95]);
    }
    // Upper lashes: a heavy tapered stroke with a wing at the outer corner
    c.fillStyle = look.lash; c.beginPath();
    const y = v => (open > 0 ? lid(v) : v * -0.36 - 0.36), low = open > 0 ? 0 : 0.06;
    c.moveTo(-1.02, y(-0.34));
    c.bezierCurveTo(-0.76, y(0.62), -0.32, y(1.02) + 0.05, 0.12, y(1.0) + 0.1);
    c.bezierCurveTo(0.6, y(0.98) + 0.1, 0.94, y(0.66) + 0.06, 1.06 + 0.28 * wing, y(0.52) + (open > 0 ? 0.08 : -0.1));
    c.bezierCurveTo(1.05 + 0.15 * wing, y(0.32), 1.04 + 0.08 * wing, y(0.16), 1.03, y(-0.06) - low);
    c.bezierCurveTo(0.86, y(0.5), 0.52, y(0.8) - 0.03, 0.12, y(0.84) - 0.02 - low);
    c.bezierCurveTo(-0.3, y(0.86), -0.7, y(0.5), -1.02, y(-0.34));
    c.fill();
    if (wing > 0.6) for (const [x0, y0, x1, y1] of [[0.98, 0.3, 1.42, 0.2], [0.72, 0.72, 1.2, 0.98], [0.42, 0.88, 0.72, 1.2]]) {
      c.beginPath(); c.moveTo(x0 - 0.12, y(y0) + 0.08); c.quadraticCurveTo((x0 + x1) / 2, y(y0) + 0.05, x1, open > 0 ? lid(y1) : y(y1) - 0.12); c.quadraticCurveTo((x0 + x1) / 2, y(y0) - 0.08, x0, y(y0) - 0.12); c.fill();
    }
    // Crease above the eye
    line(0.055, look.crease, [-0.55, lid(0.98) + 0.2], [-0.2, lid(1.12) + 0.22, 0.4, lid(1.12) + 0.22, 0.86, lid(0.86) + 0.2]);
    c.restore();
    // Eyebrow, tapered
    c.fillStyle = look.brow; c.beginPath();
    c.moveTo(s * 0.0165, 0.0212); c.bezierCurveTo(s * 0.026, 0.0262, s * 0.04, 0.0286, s * 0.0555, 0.0212);
    c.bezierCurveTo(s * 0.042, 0.0262, s * 0.028, 0.0234, s * 0.0172, 0.0186); c.closePath(); c.fill();
    if (look.heavy) line(0.0016 * look.heavy, look.brow, [s * 0.019, 0.0212], [s * 0.029, 0.0252, s * 0.041, 0.0268, s * 0.0525, 0.0215]);
    if (look.lines) { // laughter and weather
      for (const k of [0, 1, 2]) line(0.0006, look.crease, [s * 0.0565, -0.0055 - k * 0.0035], [s * 0.059, -0.0055 - k * 0.0045, s * 0.061, -0.005 - k * 0.0055, s * (0.063 + k * 0.0005), -0.004 - k * 0.0062]);
      line(0.0008, look.crease, [s * 0.0165, -0.041], [s * 0.021, -0.046, s * 0.0235, -0.052, s * 0.0235, -0.0585]); line(0.0007, look.crease, [s * 0.02, -0.0295], [s * 0.027, -0.0335, s * 0.036, -0.0345, s * 0.045, -0.032]);
    }
  }
  if (look.lines > 1) for (const y of [0.041, 0.048]) line(0.0007, look.crease, [-0.03, y], [-0.012, y + 0.0025, 0.012, y - 0.0015, 0.03, y + 0.001]);
  if (look.freckles) for (let k = 0; k < 26; k++) { const x = (k % 13 - 6) * 0.0068 + Math.sin(k * 7.3) * 0.0022, y = -0.031 - (k > 12 ? 0.006 : 0) + Math.sin(k * 4.1) * 0.0028; glow(x, y, 0.0011, 0.0011, look.freckles, 0.75); }
  // Nose: a small shadow and a light on the tip
  glow(0.0035, -0.039, 0.0052, 0.0028, look.crease.slice(0, 7), 0.65);
  glow(-0.0008, -0.0315, 0.0024, 0.003, '#ffffff', 0.55);
  // Lips
  glow(0, -0.0665, 0.0125, 0.0052, look.lip, 0.75);
  line(0.00115, look.mouth, [-0.0128, -0.0618], [-0.0075, -0.0664, -0.003, -0.0642, 0, -0.0652], [0.003, -0.0642, 0.0075, -0.0664, 0.0128, -0.0618]);
  line(0.0008, look.mouth + '66', [-0.004, -0.0722], [-0.0015, -0.0731, 0.0015, -0.0731, 0.004, -0.0722]);
  glow(0, -0.0686, 0.0036, 0.0014, '#ffffff', 0.5);
  return c.getImageData(0, 0, FACE, FACE).data;
}

export function faceTextures(look) {
  const out = new Uint8Array(FACE * FACE * 4 * EXPRESSIONS.length);
  [1, 0.5, 0].forEach((open, i) => out.set(paint(look, open), i * FACE * FACE * 4));
  // Premultiplied, so filtering leaves no fringe around the paint
  for (let i = 0; i < out.length; i += 4) { const a = out[i + 3] / 255; out[i] *= a; out[i + 1] *= a; out[i + 2] *= a; }
  return out;
}
