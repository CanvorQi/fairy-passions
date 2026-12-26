// Where things are on the mainland: the harbour of Saltmere, the White Court, the Storm Gate and the Still Eye. Only data.
const { PI, atan2, sin, cos } = Math;

export const HARBOUR = { x: 8, z: 104, r: 23, name: 'Saltmere' };
const T = (dx, dz) => [HARBOUR.x + dx, HARBOUR.z + dz], facing = (dx, dz) => atan2(-dx, -dz);
export const MERE = { x: -58, z: 22, r: 23, y: 6 }, COURT = { x: -78, z: -66, r: 27, y: 22 }, GATE = { x: 112, z: -50, r: 15, y: 20 }, EYE = { x: 12, z: -122, r: 19, y: 9 };

export const COAST_HOUSES = [
  ['inn', -4, -17, 6, 3.8, 5.4, 'plum'], ['shop', 13, -12, 3.7, 3.1, 3.1, 'ochre'], ['shop', -16.5, -7.5, 3.7, 3.1, 3.1, 'slate'], ['hall', 19, 3.5, 4.6, 3.8, 4.6, 'slate'],
  ['cottage', -17, 7.5, 3.1, 2.8, 2.8, 'plum'], ['cottage', -11, 17.5, 3.3, 2.8, 2.9, 'ochre'], ['cottage', 12.5, 17, 3.1, 2.8, 2.8, 'plum'],
].map(([kind, dx, dz, hx, hz, h, roof]) => { const [x, z] = T(dx, dz); return { kind, x, z, hx, hz, h, roof, turn: kind === 'inn' ? 0.1 : facing(dx, dz), rise: hz * 1.1 }; });
export const COAST_LAMPS = [0.5, 1.35, 2.3, 3.35, 4.3, 5.4].map((a, id) => { const [x, z] = T(sin(a) * 9.4, cos(a) * 9.4); return { id, x, z }; });
export const COAST_POT = (([x, z]) => ({ x, z }))(T(-7.8, -8.6));
export const COAST_BOARD = (([x, z]) => ({ x, z, turn: facing(-8.4, 4.4) }))(T(-8.4, 4.4));
export const COAST_BENCHES = [[-3.4, 7.2], [6.6, 4.4], [0.6, -7.4]].map(([dx, dz]) => { const [x, z] = T(dx, dz); return { x, z, turn: facing(dx, dz) }; }).concat([{ x: -70, z: -57, turn: 2.4 }]);
export const CAPSTAN = { x: HARBOUR.x, z: HARBOUR.z, r: 1.5 }; // in the middle of the square, where Weathervale has its fountain
// Landing stages: x, from the beach to the end, and on which side the boat lies
export const JETTY = { isle: { x: 4, z0: 121.5, z1: 139, side: 1 }, main: { x: 8, z0: 131, z1: 150, side: -1 } };

// The White Court: halls and walls as boxes [dx, dz, half width, half depth, height], towers as [dx, dz, radius, height]
export const COURT_WALLS = [[0, -13, 9, 5, 9], [-13, -3, 3.4, 6, 6], [13, -3, 3.4, 6, 6], [-11.5, 14, 5.5, 0.7, 4], [11.5, 14, 5.5, 0.7, 4], [-17, 8, 0.7, 6, 4], [17, 8, 0.7, 6, 4]].map(([dx, dz, hx, hz, h]) => ({ x: COURT.x + dx, z: COURT.z + dz, hx, hz, h }));
export const COURT_TOWERS = [[-10.5, -17, 2.4, 15], [10.5, -17, 2.4, 15], [-17, 14, 1.9, 8.5], [17, 14, 1.9, 8.5], [-5.4, 14, 1.3, 6.2], [5.4, 14, 1.3, 6.2], [0, -14, 2.9, 19]].map(([dx, dz, r, h]) => ({ x: COURT.x + dx, z: COURT.z + dz, r, h }));
// The Storm Gate: two pillars, seen from the south-west
export const GATE_TURN = -0.98, GATE_POSTS = [-1, 1].map(s => ({ x: GATE.x + sin(GATE_TURN + PI) * 13.5 + cos(GATE_TURN) * s * 5.4, z: GATE.z + cos(GATE_TURN + PI) * 13.5 - sin(GATE_TURN) * s * 5.4, r: 2.1, h: 15 }));
export const BEHIND = { x: GATE.x + sin(GATE_TURN + PI) * 17, z: GATE.z + cos(GATE_TURN + PI) * 17 };
export const DOOR = { x: EYE.x, z: EYE.z - 14 };
export const MONOLITHS = Array.from({ length: 11 }, (_, k) => { const a = PI + (k - 5) * 0.46 + (k < 5 ? -0.12 : k > 5 ? 0.12 : 0); return { x: EYE.x + sin(a) * 16.5, z: EYE.z + cos(a) * 16.5, r: 0.95, h: 5 + (k * 7 % 5) * 0.7, a }; }).filter((_, k) => k !== 5);

export const COAST_PATHS = [
  [[8, 131], [8, 104], [13.5, 90], [11, 76], [-6, 58]],
  [[-6, 58], [-24, 44], [-30, 24], [-36, -6], [-60, -20], [-72, -38], [-78, -52]],
  [[-6, 58], [26, 44], [50, 12], [76, -12], [94, -36], [104, -44]],
  [[-36, -6], [-14, -36], [2, -70], [12, -100]],
];

// Beacons on the way up to the Court, lightning rods around the Gate, storm glass in the sand below it
export const BRAZIERS = [[-30.5, 33], [-41, -9], [-67, -33]].map(([x, z], id) => ({ id, x, z }));
export const SPIRES = [[94, -61], [107, -30.5], [131, -45]].map(([x, z], id) => ({ id, x, z }));
export const SHARDS = [[70, 18], [98, 6], [64, -42], [78, -84], [118, 14]].map(([x, z], id) => ({ id, x, z }));
export const TABLETS = [
  { x: -1, z: 62, title: 'Crossroads stone', text: ['"West, the Court, where winter is kept. East, the Gate, where thunder is kept. North, nothing is kept. Do not go and look."'] },
  { x: -31, z: 10, title: 'Stone of the drovers', text: ['"The stag brings the snow down in autumn and carries it up in spring. Give it the road."', '"It knows one voice. Do not call it with any other."'] },
  { x: -73, z: -62, title: 'The second stone', text: ['"She who shut the door in the north did it alone, and with the strongest thing she had. In thanks we set down her name, so that it may never be lost:"', 'The next line is empty. There is no scratch and no groove. The stone is as smooth as if nothing had ever been written there.'] },
  { x: 98, z: -50, title: 'Orders of the Gate', text: ['"The keeper inside is not to be disturbed. The guard outside is not to leave before he is relieved."', 'Below, in chalk: "By whom?"'] },
  { x: 7, z: -93, title: 'The last milestone', text: ['"The tenth keeper went north one afternoon. The people of her island gave it her own name, so that she would always find the way home."', '"If you have come this far, turn round. If you cannot, be loud."'] },
].map((s, id) => ({ id, ...s }));

export const COAST_WAYSTONES = [
  { id: 'saltmere', name: 'Saltmere', x: T(-5.4, -3.6)[0], z: T(-5.4, -3.6)[1] },
  { id: 'mere', name: 'The Glass Mere', x: -27, z: 30 }, { id: 'court', name: 'The White Court', x: -84, z: -56 },
  { id: 'gate', name: 'The Storm Gate', x: 92, z: -42 }, { id: 'eye', name: 'The Still Eye', x: 16, z: -90 },
];
// [x, z, level, enemies]; the last three are bosses, who appear when the story has reached them: [quest, step]
export const COAST_CAMPS = [
  [28, 62, 7, ['guard', 'bramble', 'bramble', 'bramble']], [-34, 64, 7, ['muffle', 'bramble', 'bramble']], [-96, 14, 8, ['wolf', 'wolf', 'wolf']], [-22, -26, 8, ['wolf', 'wolf', 'muffle']], [-112, -36, 9, ['cairn']],
  [46, -8, 8, ['kite', 'kite']], [84, 20, 9, ['guard', 'guard', 'kite']], [76, -62, 9, ['kite', 'kite', 'muffle']], [-10, -72, 10, ['muffle', 'muffle', 'guard']], [48, -78, 10, ['wolf', 'wolf', 'wolf', 'muffle']],
  [MERE.x, MERE.z, 10, ['hart'], ['court', 1]], [GATE.x, GATE.z, 11, ['warden'], ['gate', 2]], [EYE.x, EYE.z, 12, ['hush'], ['name', 2]],
];
// x, z, tier, camp
export const COAST_CHESTS = [
  [31, 65, 1, 0], [-38, 66, 1, 1], [-99, 11, 2, 2], [-19, -29, 1, 3], [-114, -40, 2, 4], [48, -11, 1, 5], [87, 23, 2, 6], [79, -65, 2, 7], [-13, -75, 2, 8], [51, -81, 2, 9],
  [56, 34, 2], [-78, -56, 1], [8.7, 148.6, 1], [-80, 88, 1], [40, 100, 1], [126, -55, 2], [4, -134, 2], [-122, 34, 1],
].map(([x, z, tier, camp], k) => ({ id: 22 + k, x, z, tier, camp, land: 'main' }));
export const COAST_HERBS = { frostcap: 18, amberberry: 14, windbell: 8, ore: 18 };
export const COAST_CLUTTER = [
  ['barrel', 5.2, -11.6], ['barrel', 6, -12.2], ['crate', 16.6, -7.4, 0.4], ['crate', 17.4, -6.6, 1.1], ['barrel', -12.6, -11.4], ['crate', -11.8, -12.4, 0.8], ['sacks', 8.6, -15.8, 0.5], ['cart', -15, 0.8, 1.7],
  ['crate', 3.6, 26, 0.3], ['crate', 4.4, 27, 1.2], ['barrel', -4, 26.4], ['barrel', -4.8, 25.8], ['barrel', -4.2, 27.4], ['sacks', 5.4, 24.6, 2], ['planter', 14.6, 9.6, -2.1], ['planter', -13.4, 12.6, 2.4],
].map(([kind, dx, dz, turn = 0]) => { const [x, z] = T(dx, dz); return { kind, x, z, turn }; });
export const inHarbour = T;
