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
    glow(s * 0.044, -0.0385, 0.019, 0.0105, look.blush, 0.42);
    glow(s * 0.036, 0.004, 0.02, 0.009, look.crease.slice(0, 7), 0.22); // warmth in the hollow below the brow
    // x: inner corner -1, outer +1. tilt lifts the outer corner, eyeH opens the eye further
    c.save(); c.translate(s * 0.0345, -0.0155); c.rotate(s * (look.tilt || 0)); c.scale(s * 0.0224 * (0.86 + 0.14 * wing), 0.0216 * (0.76 + 0.24 * wing) * (look.eyeH || 1)); // plain faces have smaller eyes
    const lid = y => (open === 1 ? y : -0.62 + (y + 0.62) * open);
    // The white, with the lid's shadow
    const shape = () => {
      c.beginPath(); c.moveTo(-0.9, lid(-0.2));
      c.bezierCurveTo(-0.74, lid(0.5), -0.36, lid(0.84), 0.1, lid(0.85));
      c.bezierCurveTo(0.54, lid(0.86), 0.88, lid(0.56), 0.98, lid(0.1));
      c.bezierCurveTo(0.92, -0.34, 0.66, -0.8, 0.14, -0.86);
      c.bezierCurveTo(-0.34, -0.88, -0.74, -0.6, -0.9, lid(-0.2));
      c.closePath();
    };
    if (open > 0) {
      c.save(); shape(); c.clip();
      c.fillStyle = '#fcf8f7'; c.fillRect(-2, -2, 4, 4);
      const ix = 0.0, iy = -0.02, rx = 0.62, ry = 0.88, night = mixHex(look.eyeDark, '#0a0a14', 0.55);
      const disc = (x, y, a, b, fill, turn = 0) => { c.fillStyle = fill; c.beginPath(); c.ellipse(x, y, a, b, turn, 0, 7); c.fill(); };
      disc(ix, iy, rx, ry, night);
      const g = c.createLinearGradient(0, iy + ry, 0, iy - ry);
      g.addColorStop(0, night); g.addColorStop(0.26, look.eyeDark); g.addColorStop(0.56, look.eye); g.addColorStop(0.86, look.eyeLight); g.addColorStop(1, look.eyeLight);
      disc(ix, iy - 0.015, rx * 0.9, ry * 0.92, g);
      c.save(); c.beginPath(); c.ellipse(ix, iy, rx * 0.88, ry * 0.9, 0, 0, 7); c.clip();
      // A glowing bowl in the lower iris, with fine rays rising from it
      const bowl = c.createRadialGradient(ix, iy - 0.62, 0, ix, iy - 0.62, 0.62); bowl.addColorStop(0, mixHex(look.eyeLight, '#ffffff', 0.45)); bowl.addColorStop(1, look.eyeLight + '00');
      c.globalAlpha = 0.9; c.fillStyle = bowl; c.fillRect(-1, -1.4, 2, 1.6);
      for (let k = 0; k < 19; k++) {
        const a = Math.PI * (1.02 + k / 18 * 0.96), l = k % 2 ? 0.84 : 0.68;
        c.strokeStyle = k % 2 ? mixHex(look.eyeLight, '#ffffff', 0.35) : look.eyeDark; c.globalAlpha = k % 2 ? 0.55 : 0.32; c.lineWidth = 0.026;
        c.beginPath(); c.moveTo(ix + Math.cos(a) * 0.24, iy + Math.sin(a) * 0.4); c.lineTo(ix + Math.cos(a) * 0.62 * l, iy + Math.sin(a) * 0.96 * l); c.stroke();
      }
      c.restore();
      // Pupil: a tall oval with a light rim below
      disc(ix, iy + 0.02, 0.21, 0.37, mixHex(look.eye, look.eyeDark, 0.4)); disc(ix, iy + 0.05, 0.18, 0.33, mixHex(look.eyeDark, '#06060e', 0.75));
      // Lid shadow over the upper part
      const sh = c.createLinearGradient(0, lid(0.86), 0, lid(0.86) - 0.6);
      sh.addColorStop(0, 'rgba(46,30,62,.72)'); sh.addColorStop(0.5, 'rgba(46,30,62,.26)'); sh.addColorStop(1, 'rgba(46,30,62,0)');
      c.fillStyle = sh; c.fillRect(-2, -2, 4, 4);
      // Catch lights fall on the same side in both eyes
      disc(ix - s * 0.24, iy + 0.36, 0.16, 0.2, '#ffffff', s * 0.35);
      disc(ix + s * 0.27, iy - 0.34, 0.075, 0.1, 'rgba(255,255,255,.92)'); disc(ix + s * 0.16, iy - 0.56, 0.04, 0.05, 'rgba(255,255,255,.75)');
      c.restore();
      // Lower lid: only its outer half is drawn
      line(0.05, look.lash + 'cc', [0.99, 0.02], [0.93, -0.38, 0.72, -0.74, 0.34, -0.85]); line(0.03, look.lash + '66', [0.34, -0.85], [0.1, -0.9, -0.2, -0.88, -0.42, -0.76]);
    }
    // Upper lashes: a heavy tapered stroke with a wing at the outer corner
    c.fillStyle = look.lash; c.beginPath();
    const y = v => (open > 0 ? lid(v) : v * -0.36 - 0.36), low = open > 0 ? 0 : 0.06;
    c.moveTo(-1.0, y(-0.36));
    c.bezierCurveTo(-0.82, y(0.5), -0.4, y(0.98) + 0.03, 0.1, y(1.0) + 0.09);
    c.bezierCurveTo(0.58, y(1.0) + 0.11, 0.96, y(0.72) + 0.05, 1.06 + 0.24 * wing, y(0.5) + (open > 0 ? 0.06 : -0.1));
    c.bezierCurveTo(1.05 + 0.1 * wing, y(0.34), 1.03 + 0.04 * wing, y(0.14), 1.02, y(-0.12) - low);
    c.bezierCurveTo(0.9, y(0.46), 0.54, y(0.76) - 0.02, 0.1, y(0.78) - 0.02 - low);
    c.bezierCurveTo(-0.34, y(0.78), -0.72, y(0.44), -1.0, y(-0.36));
    c.fill();
    if (wing > 0.6) for (const [x0, y0, x1, y1] of [[0.98, 0.18, 1.32, 0.14], [0.78, 0.7, 1.16, 0.96]]) {
      c.beginPath(); c.moveTo(x0 - 0.12, y(y0) + 0.08); c.quadraticCurveTo((x0 + x1) / 2, y(y0) + 0.05, x1, open > 0 ? lid(y1) : y(y1) - 0.12); c.quadraticCurveTo((x0 + x1) / 2, y(y0) - 0.08, x0, y(y0) - 0.12); c.fill();
    }
    // Crease above the eye
    line(0.042, look.crease, [-0.5, lid(0.94) + 0.2], [-0.16, lid(1.1) + 0.2, 0.42, lid(1.1) + 0.21, 0.84, lid(0.84) + 0.2]);
    c.restore();
    // Eyebrow, tapered. arch lifts its middle, frown lowers its inner end
    const ar = look.arch || 0, fr = look.frown || 0;
    c.fillStyle = look.brow; c.beginPath();
    c.moveTo(s * 0.0175, 0.0168 - fr); c.bezierCurveTo(s * 0.027, 0.0212 - fr * 0.5 + ar * 0.4, s * 0.041, 0.0238 + ar, s * 0.0565, 0.0172);
    c.bezierCurveTo(s * 0.042, 0.0216 + ar, s * 0.029, 0.0188 - fr * 0.5 + ar * 0.4, s * 0.018, 0.0143 - fr); c.closePath(); c.fill();
    if (look.heavy) line(0.0016 * look.heavy, look.brow, [s * 0.019, 0.0162], [s * 0.029, 0.0202, s * 0.041, 0.0218, s * 0.0525, 0.0165]);
    if (look.lines) { // laughter and weather
      for (const k of [0, 1, 2]) line(0.0006, look.crease, [s * 0.0565, -0.0055 - k * 0.0035], [s * 0.059, -0.0055 - k * 0.0045, s * 0.061, -0.005 - k * 0.0055, s * (0.063 + k * 0.0005), -0.004 - k * 0.0062]);
      line(0.0008, look.crease, [s * 0.0165, -0.041], [s * 0.021, -0.046, s * 0.0235, -0.052, s * 0.0235, -0.0585]); line(0.0007, look.crease, [s * 0.02, -0.0295], [s * 0.027, -0.0335, s * 0.036, -0.0345, s * 0.045, -0.032]);
    }
  }
  if (look.lines > 1) for (const y of [0.041, 0.048]) line(0.0007, look.crease, [-0.03, y], [-0.012, y + 0.0025, 0.012, y - 0.0015, 0.03, y + 0.001]);
  if (look.freckles) for (let k = 0; k < 26; k++) { const x = (k % 13 - 6) * 0.0068 + Math.sin(k * 7.3) * 0.0022, y = -0.031 - (k > 12 ? 0.006 : 0) + Math.sin(k * 4.1) * 0.0028; glow(x, y, 0.0011, 0.0011, look.freckles, 0.75); }
  // Nose: a small shadow and a light on the tip
  glow(0.0026, -0.0425, 0.0036, 0.002, look.crease.slice(0, 7), 0.75);
  glow(-0.0006, -0.0345, 0.0018, 0.0026, '#ffffff', 0.5);
  // Lips: smile lifts the corners
  const w = look.mouthW || 1, up = (look.smile ?? 1) * 0.0019;
  c.save(); c.translate(0, 0.0055); c.scale(0.8 * w, 1);
  glow(0, -0.0668, 0.0115, 0.0046, look.lip, 0.8);
  line(0.00105, look.mouth, [-0.0125, -0.0647 + up], [-0.0078, -0.0668, -0.003, -0.0646, 0, -0.0654], [0.003, -0.0646, 0.0078, -0.0668, 0.0125, -0.0647 + up]);
  line(0.0007, look.mouth + '55', [-0.0034, -0.0716], [-0.0014, -0.0724, 0.0014, -0.0724, 0.0034, -0.0716]);
  glow(0, -0.0688, 0.0036, 0.0013, '#ffffff', 0.55);
  c.restore();
  return c.getImageData(0, 0, FACE, FACE).data;
}

export function faceTextures(look) {
  const out = new Uint8Array(FACE * FACE * 4 * EXPRESSIONS.length);
  [1, 0.5, 0].forEach((open, i) => out.set(paint(look, open), i * FACE * FACE * 4));
  // Premultiplied, so filtering leaves no fringe around the paint
  for (let i = 0; i < out.length; i += 4) { const a = out[i + 3] / 255; out[i] *= a; out[i + 1] *= a; out[i + 2] *= a; }
  return out;
}
