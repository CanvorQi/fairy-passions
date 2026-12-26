// Attacks: their timing for the rules (MOVES) and their key poses for the figures (ACTS).

// dur: length, open: when the next input counts, hits: [time, strength], reach and arc: who is hit,
// push: step forward (m/s), blow: how hard it shoves, slash: [tilt, direction, radius] of the drawn arc
export const MOVES = {
  Sword: {
    combo: [
      { act: 'cutLeft', dur: 0.5, open: 0.3, hits: [[0.17, 0.85]], reach: 2.7, arc: 2.3, push: 6, blow: 2, slash: [0.12, 1, 1.75] },
      { act: 'cutRight', dur: 0.5, open: 0.3, hits: [[0.16, 0.9]], reach: 2.7, arc: 2.3, push: 6, blow: 2, slash: [-0.5, -1, 1.75] },
      { act: 'cutDown', dur: 0.56, open: 0.36, hits: [[0.2, 1.1]], reach: 2.9, arc: 1.5, push: 7, blow: 3, slash: [-1.35, 1, 1.85] },
      { act: 'whirl', dur: 0.78, open: 0.6, hits: [[0.2, 0.7], [0.42, 1.1]], reach: 3, arc: 6.3, push: 5, blow: 6, slash: [0.08, 1, 2.1, true] },
    ],
    heavy: { act: 'whirl', dur: 0.78, open: 0.55, hits: [[0.2, 1.1], [0.42, 1.3]], reach: 3.3, arc: 6.3, push: 9, blow: 7, cost: 20, heavy: true, slash: [0.05, 1, 2.4, true] },
  },
  Spear: {
    combo: [
      { act: 'thrust', dur: 0.46, open: 0.27, hits: [[0.15, 0.85]], reach: 3.5, arc: 0.9, push: 7, blow: 2, stab: 3.2 },
      { act: 'sweep', dur: 0.54, open: 0.34, hits: [[0.19, 0.95]], reach: 3.3, arc: 2.7, push: 5, blow: 3, slash: [0.1, 1, 2.3] },
      { act: 'thrust', dur: 0.44, open: 0.26, hits: [[0.12, 0.6], [0.22, 0.6]], reach: 3.6, arc: 0.9, push: 7, blow: 2, stab: 3.4 },
      { act: 'cutDown', dur: 0.7, open: 0.52, hits: [[0.24, 1.7]], reach: 3.5, arc: 1.6, push: 8, blow: 7, slash: [-1.4, 1, 2.5] },
    ],
    heavy: { act: 'thrust', dur: 0.62, open: 0.42, hits: [[0.16, 2.3]], reach: 4.6, arc: 0.8, push: 22, blow: 8, cost: 22, heavy: true, stab: 4.4 },
  },
  Greatsword: {
    combo: [
      { act: 'broadLeft', dur: 0.82, open: 0.56, hits: [[0.36, 1.5]], reach: 3.3, arc: 2.7, push: 6, blow: 5, slash: [0.12, 1, 2.3] },
      { act: 'broadRight', dur: 0.82, open: 0.56, hits: [[0.36, 1.6]], reach: 3.3, arc: 2.7, push: 6, blow: 5, slash: [-0.3, -1, 2.3] },
      { act: 'heave', dur: 1.05, open: 0.8, hits: [[0.45, 2.5]], reach: 3.5, arc: 1.8, push: 8, blow: 8, heavy: true, slash: [-1.4, 1, 2.5] },
    ],
    heavy: { act: 'whirl', dur: 1.15, open: 0.9, hits: [[0.3, 1.4], [0.6, 1.8]], reach: 3.7, arc: 6.3, push: 8, blow: 8, cost: 28, heavy: true, slash: [0.05, 1, 2.8, true] },
  },
  Book: {
    combo: [
      { act: 'castRight', dur: 0.5, open: 0.32, shots: [[0.18, 0.75]], blow: 1.5 },
      { act: 'castLeft', dur: 0.5, open: 0.32, shots: [[0.18, 0.8]], blow: 1.5 },
      { act: 'castBoth', dur: 0.72, open: 0.52, shots: [[0.26, 0.55], [0.32, 0.55], [0.38, 0.55]], blow: 3 },
    ],
    heavy: { act: 'castBoth', dur: 0.85, open: 0.6, blast: [0.36, 2.1, 3.2], cost: 28, heavy: true, blow: 6 },
  },
  Bow: {
    combo: [
      { act: 'shoot', dur: 0.42, open: 0.26, shots: [[0.16, 0.7]], blow: 1.5 },
      { act: 'shoot', dur: 0.42, open: 0.26, shots: [[0.16, 0.75]], blow: 1.5 },
      { act: 'shoot', dur: 0.66, open: 0.46, shots: [[0.16, 0.6], [0.24, 0.6], [0.32, 0.6]], blow: 2 },
    ],
  },
};
export const SKILLS = {
  liora: { act: 'whirl', dur: 0.8, open: 0.6, at: 0.28 }, seraphine: { act: 'twirl', dur: 0.75, open: 0.55, at: 0.4 }, maren: { act: 'castBoth', dur: 0.75, open: 0.5, at: 0.35 }, fenna: { act: 'toss', dur: 0.6, open: 0.4, at: 0.25 },
  yselle: { act: 'twirl', dur: 0.75, open: 0.55, at: 0.4 }, raika: { act: 'raise', dur: 0.75, open: 0.55, at: 0.45 }, odile: { act: 'castLeft', dur: 0.62, open: 0.42, at: 0.27 }, brisa: { act: 'crash', dur: 1.1, open: 0.92, at: 0.76 }, nerys: { act: 'shoot', dur: 0.62, open: 0.42, at: 0.27 }, isolde: { act: 'broadLeft', dur: 0.85, open: 0.6, at: 0.4 },
};
export const BURSTS = {
  liora: { act: 'raise', dur: 1.5, open: 1.35, at: 1.0 }, seraphine: { act: 'crash', dur: 1.7, open: 1.5, at: 1.15 }, maren: { act: 'raise', dur: 1.6, open: 1.4, at: 1.05 }, fenna: { act: 'skyshot', dur: 1.5, open: 1.35, at: 1.0 },
  yselle: { act: 'raise', dur: 1.5, open: 1.35, at: 1.0 }, raika: { act: 'drawcut', dur: 1.6, open: 1.4, at: 1.1 }, odile: { act: 'raise', dur: 1.5, open: 1.35, at: 1.0 }, brisa: { act: 'crash', dur: 1.6, open: 1.4, at: 1.1 }, nerys: { act: 'skyshot', dur: 1.5, open: 1.35, at: 1.0 }, isolde: { act: 'raise', dur: 1.5, open: 1.35, at: 1.0 },
};

// ---------- Key poses: [time 0..1, pose]. See actor.js for the letters ----------

const stance = { xL: 0.11, zL: 0.24, xR: -0.13, zR: -0.22, pR: 0.32, hy: -0.075, k: 0.12 };
const lunge = { xL: 0.1, zL: 0.4, xR: -0.13, zR: -0.38, pR: 0.6, hy: -0.15, k: 0.1 };
const other = { fL: 0.1, oL: 0.6, eL: 0.7 }; // the free arm keeps balance
const draw = { hw: -0.45, sw: -0.3, cw: -0.5, nw: 1.15, fL: 0.2, oL: 1.5, eL: 0.06, tL: 1.5, fR: 0.1, oR: 1.42, eR: 2.35, tR: 0.1, xL: 0.1, zL: 0.2, xR: -0.12, zR: -0.16, hy: -0.04, k: 0.1, pull: 1 };
export const ACTS = {
  // Townspeople; time runs back and forth with their breath
  akimbo: [[0, { hx: 0.02, hr: 0.05, hw: 0.08, cp: -0.02, iL: 1, hxL: 0.185, hyL: 1.0, hzL: 0.02, iR: 1, hxR: -0.16, hyR: 1.0, hzR: 0.03, nw: -0.03, xL: 0.11, xR: -0.11, zR: 0.05, k: 0.12 }], [1, { hx: 0.022, hy: 0.002, hr: 0.05, hw: 0.08, cp: -0.035, iL: 1, hxL: 0.188, hyL: 1.004, hzL: 0.02, iR: 1, hxR: -0.163, hyR: 1.004, hzR: 0.03, np: 0.02, nw: 0.03, xL: 0.11, xR: -0.11, zR: 0.05, k: 0.12 }]],
  clasp: [[0, { hw: 0.05, cp: 0.02, iL: 1, hxL: 0.045, hyL: 1.02, hzL: 0.215, iR: 1, hxR: -0.045, hyR: 1.03, hzR: 0.225, wL: 0.2, wR: 0.2, np: 0.02, xL: 0.08, xR: -0.085, zR: 0.04, k: 0.06 }], [1, { hy: 0.002, hw: 0.05, cp: 0.005, iL: 1, hxL: 0.045, hyL: 1.028, hzL: 0.22, iR: 1, hxR: -0.045, hyR: 1.038, hzR: 0.23, wL: 0.2, wR: 0.2, np: 0.0, xL: 0.08, xR: -0.085, zR: 0.04, k: 0.06 }]],
  explain: [[0, { oL: 0.2, eL: 0.4, oR: 0.2, eR: 0.4, k: 0.06 }], [0.35, { cw: 0.08, cp: 0.03, nr: 0.06, np: 0.04, fL: 0.2, oL: 0.25, eL: 0.9, fR: 0.45, oR: 0.35, eR: 1.45, tR: 0.8, wR: -0.4, k: 0.06 }], [0.65, { cw: 0.04, cp: 0.03, nr: -0.04, np: 0.0, fL: 0.2, oL: 0.25, eL: 0.9, fR: 0.4, oR: 0.45, eR: 1.3, tR: 0.9, wR: -0.2, k: 0.06 }], [1, { oL: 0.2, eL: 0.4, oR: 0.2, eR: 0.4, k: 0.06 }]],
  stoop: [[0, { hp: 0.2, sp: 0.35, cp: 0.25, np: -0.2, hy: -0.16, hz: -0.05, fR: 1.1, oR: 0.1, eR: 0.3, fL: 0.6, oL: 0.25, eL: 0.6, xL: 0.1, zL: 0.12, xR: -0.1, zR: -0.12, k: 0.2 }], [1, { hp: 0.05, cp: 0.05, fR: 0.4, oR: 0.2, eR: 1.2, fL: 0.1, eL: 0.4 }]],
  cutLeft: [[0, { ...stance, ...other, hw: -0.2, cw: -0.75, sw: -0.35, fR: 0.9, oR: 1.35, eR: 0.9, gR: 0.2, nw: 0.8 }], [0.3, { ...stance, ...other, hw: -0.1, cw: -0.7, sw: -0.4, fR: 1.0, oR: 1.45, eR: 0.8, gR: 0.4, nw: 0.8 }], [0.46, { ...lunge, ...other, fL: -0.4, hw: 0.15, cw: 0.6, sw: 0.35, cp: 0.1, fR: 1.45, oR: -0.3, eR: 0.2, gR: 1.2, nw: -0.7 }], [1, { ...stance, ...other, fL: -0.3, hw: 0.1, cw: 0.55, sw: 0.35, fR: 1.1, oR: -0.6, eR: 0.7, gR: 1.1, nw: -0.7 }]],
  cutRight: [[0, { ...stance, ...other, hw: 0.1, cw: 0.6, sw: 0.35, fR: 1.0, oR: -0.65, eR: 1.2, gR: 0.8, nw: -0.7 }], [0.26, { ...stance, ...other, hw: 0.15, cw: 0.7, sw: 0.4, fR: 0.9, oR: -0.7, eR: 1.3, gR: 0.6, nw: -0.8 }], [0.44, { ...lunge, ...other, fL: 0.5, hw: -0.15, cw: -0.5, sw: -0.3, cp: -0.05, fR: 1.75, oR: 0.95, eR: 0.12, gR: 1.2, nw: 0.6 }], [1, { ...stance, ...other, cw: -0.5, sw: -0.3, fR: 1.5, oR: 1.3, eR: 0.5, gR: 0.8, nw: 0.6 }]],
  cutDown: [[0, { ...stance, ...other, cp: -0.15, cw: -0.3, fR: 2.3, oR: 0.4, eR: 1.1, gR: 0.2 }], [0.3, { ...stance, ...other, hy: 0.02, sp: -0.1, cp: -0.22, cw: -0.3, fR: 2.9, oR: 0.25, eR: 0.9, gR: 0.2, np: 0.2 }], [0.46, { ...lunge, ...other, fL: -0.5, hp: 0.16, sp: 0.15, cp: 0.25, cw: 0.15, fR: 0.85, oR: 0.05, eR: 0.08, gR: 1.15, np: -0.35 }], [1, { ...lunge, ...other, fL: -0.4, hp: 0.12, sp: 0.1, cp: 0.18, cw: 0.1, fR: 0.7, oR: 0.05, eR: 0.3, gR: 1.0, np: -0.25 }]],
  whirl: [[0, { ...stance, ...other, cw: -0.6, fR: 1.1, oR: 1.3, eR: 0.6, gR: 0.8, ry: 0 }], [0.18, { ...stance, hy: -0.12, cw: -0.6, fL: 0.8, oL: 0.9, eL: 0.4, fR: 1.2, oR: 1.4, eR: 0.3, gR: 1.2, ry: -0.35 }], [0.72, { ...stance, hy: -0.1, cw: 0.2, fL: 0.5, oL: 1.35, eL: 0.2, fR: 1.3, oR: 0.9, eR: 0.1, gR: 1.3, ry: 6.1 }], [1, { ...stance, ...other, cw: 0.3, fR: 1.1, oR: 0.2, eR: 0.4, gR: 1.1, ry: 6.283 }]],
  thrust: [[0, { ...stance, cw: -0.8, sw: -0.3, nw: 1.0, fR: -0.5, oR: 0.45, eR: 1.9, gR: 1.5, tw: 1 }], [0.24, { ...stance, hz: -0.05, cw: -0.9, sw: -0.35, nw: 1.1, fR: -0.65, oR: 0.4, eR: 2.05, gR: 1.5, tw: 1 }], [0.38, { ...lunge, hz: 0.1, cw: 0.35, sw: 0.2, nw: -0.4, cp: 0.12, fR: 1.25, oR: 0.0, eR: 0.22, gR: 1.55, tw: 0, fL: -0.5, oL: 0.5, eL: 0.4 }], [1, { ...stance, cw: -0.2, nw: 0.2, fR: 0.5, oR: 0.25, eR: 1.0, gR: 1.5, tw: 0.6, fL: 0.3, oL: 0.4, eL: 0.8 }]],
  sweep: [[0, { ...stance, ...other, cw: -0.75, sw: -0.4, fR: 0.8, oR: 1.35, eR: 0.7, gR: 1.0, nw: 0.8 }], [0.28, { ...stance, ...other, cw: -0.85, sw: -0.45, fR: 0.9, oR: 1.45, eR: 0.6, gR: 1.1, nw: 0.9 }], [0.48, { ...lunge, ...other, fL: -0.5, cw: 0.7, sw: 0.4, fR: 1.35, oR: -0.25, eR: 0.15, gR: 1.4, nw: -0.8 }], [1, { ...stance, ...other, cw: 0.6, sw: 0.35, fR: 1.1, oR: -0.45, eR: 0.5, gR: 1.3, nw: -0.7 }]],
  broadLeft: [[0, { ...stance, hw: -0.15, cw: -0.6, sw: -0.3, fR: 0.7, oR: 0.8, eR: 1.2, gR: 0.4, nw: 0.8, tw: 1 }], [0.36, { ...stance, hz: -0.04, hw: -0.25, cw: -0.8, sw: -0.4, fR: 0.75, oR: 0.95, eR: 1.15, gR: 0.5, nw: 1.0, tw: 1 }], [0.5, { ...lunge, hw: 0.15, cw: 0.6, sw: 0.35, cp: 0.12, fR: 1.3, oR: -0.15, eR: 0.3, gR: 1.3, nw: -0.7, tw: 1 }], [1, { ...stance, cw: 0.55, sw: 0.3, fR: 0.95, oR: -0.35, eR: 0.8, gR: 1.1, nw: -0.6, tw: 1 }]],
  broadRight: [[0, { ...stance, cw: 0.55, sw: 0.3, fR: 0.95, oR: -0.35, eR: 0.9, gR: 1.0, nw: -0.6, tw: 1 }], [0.36, { ...stance, hz: -0.04, hw: 0.15, cw: 0.7, sw: 0.4, fR: 0.9, oR: -0.45, eR: 1.2, gR: 0.7, nw: -0.8, tw: 1 }], [0.5, { ...lunge, hw: -0.15, cw: -0.4, sw: -0.25, fR: 1.55, oR: 0.6, eR: 0.3, gR: 1.25, nw: 0.5, tw: 0.8 }], [1, { ...stance, cw: -0.45, sw: -0.25, fR: 1.2, oR: 0.75, eR: 0.8, gR: 0.8, nw: 0.5, tw: 0.9 }]],
  heave: [[0, { ...stance, cp: -0.05, cw: -0.3, fR: 1.6, oR: 0.2, eR: 1.4, gR: 0.2, tw: 1 }], [0.34, { ...stance, hy: 0.02, sp: -0.12, cp: -0.25, cw: -0.15, fR: 2.7, oR: 0.05, eR: 1.2, gR: 0.1, np: 0.2, tw: 1 }], [0.46, { ...lunge, hy: -0.2, hp: 0.2, sp: 0.18, cp: 0.28, fR: 0.85, oR: -0.1, eR: 0.2, gR: 1.15, np: -0.4, tw: 1 }], [1, { ...lunge, hp: 0.14, sp: 0.1, cp: 0.18, fR: 0.75, oR: -0.05, eR: 0.5, gR: 1.0, np: -0.25, tw: 1 }]],
  drawcut: [[0, { ...stance, ...other, cw: 0.4, fR: 0.8, oR: -0.4, eR: 1.2, gR: 0.7 }], [0.6, { ...stance, ...other, hy: -0.2, hp: 0.12, hw: 0.2, cw: 0.75, sw: 0.4, cp: 0.15, fR: 0.75, oR: -0.6, eR: 1.45, gR: 0.6, nw: -0.9 }], [0.7, { ...lunge, ...other, fL: -0.5, hw: -0.2, cw: -0.6, sw: -0.35, fR: 1.6, oR: 1.1, eR: 0.08, gR: 1.35, nw: 0.7 }], [1, { ...lunge, ...other, cw: -0.5, sw: -0.3, fR: 1.4, oR: 1.2, eR: 0.3, gR: 1.1, nw: 0.6 }]],
  castRight: [[0, { ...stance, cw: -0.35, fR: 0.5, oR: 0.6, eR: 1.9, fL: 0.9, oL: 0.35, eL: 1.0 }], [0.3, { ...stance, cw: -0.45, fR: 0.4, oR: 0.75, eR: 2.0, fL: 0.9, oL: 0.35, eL: 1.0, nw: 0.4 }], [0.42, { ...stance, cw: 0.35, sw: 0.15, fR: 1.55, oR: 0.12, eR: 0.12, wR: -0.7, fL: 0.7, oL: 0.45, eL: 1.2, nw: -0.4 }], [1, { ...stance, cw: 0.15, fR: 1.1, oR: 0.3, eR: 0.7, wR: -0.4, fL: 0.8, oL: 0.4, eL: 1.1 }]],
  castLeft: [[0, { ...stance, cw: 0.3, fL: 0.5, oL: 0.6, eL: 1.9, fR: 0.9, oR: 0.3, eR: 1.2 }], [0.3, { ...stance, cw: 0.45, fL: 0.6, oL: -0.3, eL: 2.0, fR: 0.8, oR: 0.4, eR: 1.2, nw: -0.4 }], [0.44, { ...stance, cw: -0.35, sw: -0.15, fL: 1.5, oL: 0.6, eL: 0.12, wL: -0.6, fR: 0.4, oR: 0.6, eR: 1.0, nw: 0.4 }], [1, { ...stance, cw: -0.1, fL: 1.1, oL: 0.5, eL: 0.6, fR: 0.5, oR: 0.5, eR: 1.0 }]],
  castBoth: [[0, { ...stance, cp: 0.1, fL: 0.7, oL: 0.2, eL: 1.8, fR: 0.7, oR: 0.2, eR: 1.8 }], [0.32, { ...stance, hy: 0, sp: -0.1, cp: -0.18, np: -0.1, fL: 1.7, oL: 1.1, eL: 0.6, fR: 1.7, oR: 1.1, eR: 0.6 }], [0.48, { ...stance, cp: 0.18, sp: 0.08, fL: 1.5, oL: 0.25, eL: 0.1, wL: -0.7, fR: 1.5, oR: 0.25, eR: 0.1, wR: -0.7, np: -0.2 }], [1, { ...stance, cp: 0.05, fL: 1.0, oL: 0.35, eL: 0.7, fR: 1.0, oR: 0.35, eR: 0.7 }]],
  shoot: [[0, { ...draw, pull: 0.2, eR: 1.4, fR: 0.8 }], [0.3, draw], [0.38, draw], [0.44, { ...draw, pull: 0, eR: 2.0, oR: 1.6 }], [1, { ...draw, pull: 0, eR: 1.7, oR: 1.2, fR: 0.4 }]],
  aim: [[0, { ...draw, pull: 0 }], [1, draw]],
  toss: [[0, { ...stance, cw: -0.3, fR: 0.2, oR: 0.7, eR: 1.6, fL: 0.5, oL: 0.3, eL: 0.5 }], [0.3, { ...stance, cw: -0.6, sw: -0.2, fR: -0.7, oR: 0.6, eR: 0.7, fL: 0.9, oL: 0.3, eL: 0.4 }], [0.5, { ...lunge, cw: 0.45, fR: 1.7, oR: 0.1, eR: 0.15, fL: -0.3, oL: 0.5, eL: 0.4, np: -0.1 }], [1, { ...stance, cw: 0.2, fR: 1.0, oR: 0.3, eR: 0.5, fL: 0, oL: 0.4, eL: 0.4 }]],
  twirl: [[0, { ...stance, ...other, fR: 0.8, oR: 0.6, eR: 0.9, gR: 0.5 }], [0.3, { ...stance, ...other, cp: -0.1, fR: 1.5, oR: 0.9, eR: 0.4, gR: 0.3, ry: 0.4 }], [0.55, { ...stance, fL: 0.3, oL: 1.0, eL: 0.3, hy: -0.13, cp: 0.12, fR: 1.2, oR: 0.25, eR: 0.5, gR: 0.1, ry: 6.0 }], [1, { ...stance, ...other, fR: 1.0, oR: 0.4, eR: 0.8, gR: 0.2, ry: 6.283 }]],
  raise: [[0, { ...stance, cp: 0.16, sp: 0.1, hy: -0.13, np: 0.1, fL: 0.5, oL: 0.25, eL: 1.7, fR: 0.6, oR: 0.25, eR: 1.7, gR: 0.2 }], [0.35, { ...stance, cp: 0.18, sp: 0.1, hy: -0.15, np: 0.15, fL: 0.6, oL: 0.2, eL: 1.8, fR: 0.7, oR: 0.2, eR: 1.8, gR: 0.2 }], [0.62, { hy: 0.02, sp: -0.12, cp: -0.2, np: -0.3, fL: 0.2, oL: 1.35, eL: 0.25, fR: 2.9, oR: 0.2, eR: 0.08, gR: 0.35, xL: 0.09, xR: -0.09, zR: -0.08, pR: 0.35 }], [1, { ...stance, ...other, cp: -0.05, fR: 1.6, oR: 0.4, eR: 0.4, gR: 0.8 }]],
  crash: [[0, { ...stance, ...other, cp: 0.15, hy: -0.2, fR: 0.3, oR: 0.5, eR: 1.2, gR: 0.8 }], [0.3, { ...stance, ...other, cp: 0.2, hy: -0.25, fR: 0.1, oR: 0.6, eR: 1.2, gR: 0.8 }], [0.45, { lift: 2.3, sp: -0.15, cp: -0.3, np: 0.1, fL: 1.2, oL: 1.0, eL: 0.4, fR: 3.0, oR: 0.4, eR: 0.7, gR: 0.3, xL: 0.09, yL: 0.35, zL: 0.1, pL: 0.6, xR: -0.09, yR: 0.2, zR: -0.3, pR: 1.0 }], [0.62, { lift: 2.6, sp: -0.15, cp: -0.35, np: 0.25, fL: 1.3, oL: 1.1, eL: 0.4, fR: 3.1, oR: 0.4, eR: 0.8, gR: 0.2, xL: 0.09, yL: 0.4, zL: 0.1, pL: 0.6, xR: -0.09, yR: 0.25, zR: -0.3, pR: 1.0 }], [0.69, { ...lunge, hy: -0.3, hp: 0.25, sp: 0.2, cp: 0.25, np: -0.4, fL: -0.6, oL: 0.7, eL: 0.3, fR: 0.7, oR: 0.1, eR: 0.1, gR: 1.2 }], [1, { ...stance, ...other, cp: 0.1, fR: 0.7, oR: 0.2, eR: 0.5, gR: 0.9 }]],
  skyshot: [[0, { ...draw, pull: 0, eR: 1.5 }], [0.4, { ...draw, cr: 0.35, sr: 0.15, nr: 0.15, np: -0.2, oL: 2.1 }], [0.62, { ...draw, cr: 0.42, sr: 0.18, nr: 0.15, np: -0.25, oL: 2.2 }], [0.67, { ...draw, cr: 0.42, sr: 0.18, np: -0.25, oL: 2.2, pull: 0, eR: 1.9, oR: 1.7 }], [1, { ...draw, pull: 0, eR: 1.3, oR: 0.9 }]],
  plunge: [[0, { hp: 0.35, cp: 0.2, np: -0.3, fL: -0.6, oL: 0.9, eL: 0.4, fR: 1.0, oR: 0.2, eR: 0.3, gR: 1.4, xL: 0.09, yL: 0.4, zL: 0.12, pL: 0.6, xR: -0.09, yR: 0.2, zR: -0.25, pR: 1.0 }], [1, { hp: 0.35, cp: 0.2, np: -0.3, fL: -0.6, oL: 0.9, eL: 0.4, fR: 1.0, oR: 0.2, eR: 0.3, gR: 1.4, xL: 0.09, yL: 0.4, zL: 0.12, pL: 0.6, xR: -0.09, yR: 0.2, zR: -0.25, pR: 1.0 }]],
  dash: [[0, { ...lunge, hp: 0.45, cp: 0.1, np: -0.4, fL: -0.7, oL: 0.4, eL: 0.3, fR: -0.8, oR: 0.4, eR: 0.3 }], [1, { ...lunge, hp: 0.4, cp: 0.1, np: -0.4, fL: -0.8, oL: 0.4, eL: 0.2, fR: -0.9, oR: 0.4, eR: 0.2 }]],
  hurt: [[0, { ...stance, hy: -0.1, hz: -0.06, hp: -0.12, cp: 0.35, np: 0.3, cw: 0.25, fL: 0.4, oL: 0.6, eL: 1.2, fR: 0.4, oR: 0.6, eR: 1.2 }], [1, { ...stance, cp: 0.1, fL: 0.2, oL: 0.35, eL: 0.6, fR: 0.2, oR: 0.35, eR: 0.6 }]],
};
