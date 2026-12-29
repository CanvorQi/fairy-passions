// Soft parts of the body: small weights that hang on a bone by a spring and carry skin and cloth with them.
import { smooth } from './math.js';
import { MAT, VERTEX } from './sculpt.js';
import { B, BUST } from './body.js';

// at: centre, r: reach, share: how much of the bone's hold goes to the spring, hz: swings per second, damp: 1 = no swing, limit: metres,
// root: where the part is held (it tilts around that), step: how hard a footfall shakes it, aside: how much of that goes outwards
export function softParts() {
  const both = (name, parent, [x, y, z], o) => [['L', 1], ['R', -1]].map(([n, s]) => ({ ...o, name: name + n, parent: parent === 'thigh' ? parent + n : parent, at: [s * x, y, z] }));
  // The seat hangs half on the hips and half on the legs, so it takes a spring on each; both swing alike
  const seat = { r: [0.12, 0.13, 0.12], share: 0.8, hz: 3.0, damp: 0.26, limit: 0.009, root: [0, 0.03, 0.07], step: 0.9, aside: 0.3 };
  return [
    ...both('softChest', 'chest', [0.058, BUST, 0.075], { r: [0.08, 0.085, 0.1], share: 0.75, hz: 3.0, damp: 0.28, limit: 0.007, root: [0, 0.035, -0.075], step: 0.6 }),
    ...both('softHip', 'hips', [0.07, 0.915, -0.08], seat),
    ...both('softSeat', 'thigh', [0.07, 0.915, -0.08], seat),
    ...both('softThigh', 'thigh', [0.088, 0.74, 0.01], { r: [0.12, 0.17, 0.12], share: 0.7, hz: 3.8, damp: 0.28, limit: 0.007, root: [0, 0.11, 0], step: 0.8 }),
    { name: 'softBelly', parent: 'spine', at: [0, 1.085, 0.06], r: [0.1, 0.085, 0.08], share: 0.6, hz: 3.4, damp: 0.3, limit: 0.005, root: [0, 0.03, -0.07], step: 0.6 },
  ];
}

// Hands a part of each vertex's weight over from the bone to its springs.
// Layers of cloth in one place get the same share, so they stay together.
export function soften(data, parts, first) {
  for (let o = 0; o < data.length; o += VERTEX) {
    if (data[o + 11] === MAT.HAIR || data[o + 11] === MAT.FACE) continue;
    // The nearest parts choose first; a vertex has four places
    const near = parts.map((p, k) => ({ p, k, d: Math.hypot((data[o] - p.at[0]) / p.r[0], (data[o + 1] - p.at[1]) / p.r[1], (data[o + 2] - p.at[2]) / p.r[2]) })).filter(v => v.d < 1).sort((a, b) => a.d - b.d);
    near.forEach(({ p, k, d }) => {
      let from = -1, free = -1;
      for (let i = 0; i < 4; i++) { const w = data[o + 16 + i]; if (w <= 0) free = i; else if (data[o + 12 + i] === B[p.parent]) from = i; }
      if (from < 0 || free < 0) return;
      const w = data[o + 16 + from] * p.share * (1 - smooth(0.15, 1, d));
      data[o + 16 + from] -= w; data[o + 12 + free] = first + k; data[o + 16 + free] = w;
    });
  }
}
