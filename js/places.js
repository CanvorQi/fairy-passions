// Where things are: the town of Weathervale and everything one can touch, open, read or pick up. Only data.
const { PI, atan2, sin, cos } = Math;

export const TOWN = { x: -36, z: 90, r: 24, name: 'Weathervale' };
const T = (dx, dz) => [TOWN.x + dx, TOWN.z + dz];
const facing = (dx, dz) => atan2(-dx, -dz); // towards the square

// kind, position from the square, half width, half depth, height of the walls, roof colour. The door is on the side of the square
export const HOUSES = [
  ['inn', -3, -17.5, 6, 3.8, 5.4, 'teal'], ['shop', 12, -13.5, 3.7, 3.1, 3.1, 'red'], ['forge', -16.5, -9.5, 3.7, 3.1, 3.1, 'slate'], ['hall', -19, 4.5, 4.6, 3.8, 4.6, 'teal'],
  ['cottage', -12.5, 16, 3.1, 2.8, 2.8, 'red'], ['cottage', 1.5, 19.5, 3.3, 2.8, 2.9, 'slate'], ['cottage', 13.5, 15.5, 3.1, 2.8, 2.8, 'teal'],
].map(([kind, dx, dz, hx, hz, h, roof]) => { const [x, z] = T(dx, dz); return { kind, x, z, hx, hz, h, roof, turn: kind === 'inn' ? 0.12 : facing(dx, dz), rise: hz * 0.95 }; });
export const MILL = (([x, z]) => ({ x, z, r: 3, h: 8.4, turn: 0.1 }))(T(21.5, -17.5));
export const FOUNTAIN = { x: TOWN.x, z: TOWN.z, r: 2.3 };
export const FORGE = (h => ({ x: h.x + sin(h.turn) * 4.1 + cos(h.turn) * 1.7, z: h.z + cos(h.turn) * 4.1 - sin(h.turn) * 1.7 }))(HOUSES[2]);
export const POT = (([x, z]) => ({ x, z }))(T(-7.4, -8.4));
export const BOARD = (([x, z]) => ({ x, z, turn: facing(8.6, 5) }))(T(8.6, 5));
export const BENCHES = [[-6.3, 5], [3.4, 7.4], [-0.6, -7.6]].map(([dx, dz]) => { const [x, z] = T(dx, dz); return { x, z, turn: facing(dx, dz) }; });
export const COOP = (([x, z]) => ({ x, z }))(T(18.5, 9.5));
export const TOWN_LAMPS = [0.62, 1.3, 2.25, 3.25, 4.3, 5.15].map((a, id) => { const [x, z] = T(sin(a) * 9.6, cos(a) * 9.6); return { id, x, z }; });
// Lamps on the roads, out since the wind stopped
export const LAMPS = [[-14, 95.6], [0.6, 105], [8.4, 88.6], [-57.5, 82.6], [-62.5, 66], [-64.5, 52]].map(([x, z], id) => ({ id, x, z }));
export const LANES = [[[4, 98], [-12, 93.4], [-27, 90.5]], [[-45, 88], [-55, 86], [-61.5, 70], [-66, 50], [-70, 38]], [[-27, 86], [-17, 77]]];

// Four stones around the dais of the ruins; each answers one element
export const SEALS = ['Gale', 'Ember', 'Tide', 'Bloom'].map((el, id) => { const a = id * PI / 2 + 0.52; return { id, el, x: -76 + sin(a) * 8, z: 34 + cos(a) * 8 }; });
export const GEARS = [[-2, 66], [20, 84], [-14, 58]].map(([x, z], id) => ({ id, x, z }));
export const LETTERS = [[80, -30, 12], [24, 2, 8], [50, 88, 1.1], [-20, 62, 1.1], [-101, 22, 1.1]].map(([x, z, up], id) => ({ id, x, z, up }));
export const HENS = [[15, 1], [-9, 10], [7, 14], [-24, -4], [26, 6]].map(([dx, dz], id) => { const [x, z] = T(dx, dz); return { id, x, z }; });
export const STONES = [
  { x: 6.5, z: 33, title: 'Milestone', text: ['"North: the lake that answers. West: the hall that listened. South: the lamp that waits."', 'Someone has scratched below: "and nowhere a decent inn."'] },
  { x: 47, z: 9, title: 'Drowned marker', text: ['"We asked the lake to keep one light for us. It kept it in the middle, where we could see it and not reach it."', '"We learned to swim. We think that was the lesson."'] },
  { x: -13, z: -43, title: 'Stone of the ninth keeper', text: ['"The wind is not ours. We hold the door open for it, that is all."', '"If it ever stops, ask who closed the door."'] },
  { x: 84, z: -34, title: 'Climber\'s stone', text: ['"Tova went up the Needle in one breath. She came down with a light in her hat."', '"Do not copy Tova."'] },
  { x: -98, z: -6, title: 'Mason\'s mark', text: ['"Here we cut the grey ones. They were to carry stone, and stand still when told."', '"They stood very still. We should have asked what they were listening to."'] },
  { x: -84, z: 50, title: 'Vesper tablet', text: ['"Four voices opened the hall: breath, coal, tide and seed."', '"One voice closed it. We did not write down its name, so that it would not hear."'] },
].map((s, id) => ({ id, ...s }));
// Lost wisps lead to a chest: [way points], the last one is home
export const WISPS = [[[15, 95], [22, 90], [29, 84], [31, 77]], [[-30, 44], [-22, 48], [-14, 46], [-8, 50]], [[52, 0], [58, 4], [66, 2], [72, 6]], [[-86, 60], [-94, 62], [-101, 57], [-106, 50]]].map((way, id) => ({ id, way }));
// x, z, 1 common or 2 rich, number of the camp that guards it
export const CHESTS = [
  [6.5, 57, 1, 0], [43, 102, 1, 1], [-54, 35, 1, 2], [-89, 20, 2, 3], [91, 54, 1, 4], [44, -21, 2, 5], [-10, -36, 1, 6], [78, -33, 2, 7], [-113, -16, 2, 8], [4, -74, 2, 9],
  [-12.5, 66, 1], [92, -48, 2], [58, 108, 2], [-21, -66, 2], [22, 34, 1], [-50, 8, 1], [120, 20, 1], [-118, 40, 1],
].map(([x, z, tier, camp], id) => ({ id, x, z, tier, camp })).concat(WISPS.map((w, k) => ({ id: 18 + k, x: w.way.at(-1)[0], z: w.way.at(-1)[1], tier: 1, wisp: k })));

// Things that grow back: how many of each and how long it takes, in hours of the island
export const HERBS = { sunroot: 20, lakemint: 16, amberberry: 20, windbell: 14, ore: 18 };
export const REGROW = 24;

// Small things standing around in town: kind, position from the square, turn
export const CLUTTER = [
  ['barrel', 4.4, -12.4], ['barrel', 5.2, -12.9], ['barrel', -10.4, -12.6], ['crate', 15.4, -9.2, 0.4], ['crate', 16.2, -8.2, 1.1], ['crate', 14.9, -7.9, 0.2], ['barrel', -13.5, -4.3], ['crate', -11.9, -13.6, 0.8],
  ['sacks', 17.6, -13.8, 0.5], ['sacks', 24.8, -13.6, 2], ['cart', 16.6, -3.4, 0.5], ['planter', -14.2, 0.2, 1.7], ['planter', -13.6, 8.6, 1.9], ['planter', -8.8, 12.8, 2.5], ['planter', 9.8, 11.8, -2.4], ['planter', 4.3, 15.9, 3.1], ['planter', -1.3, 15.9, 3.1],
].map(([kind, dx, dz, turn = 0]) => { const [x, z] = T(dx, dz); return { kind, x, z, turn }; });
// Fences: posts from one point to the next
export const FENCES = [[[16, 7.2], [21.4, 7.6], [21.8, 12]], [[-17.5, 11.5], [-19, 17.5], [-13.5, 21]], [[7, 21.8], [11, 21.4]]].map(f => f.map(([dx, dz]) => T(dx, dz)));
export const at = T;
