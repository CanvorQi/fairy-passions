// Everything that fits in the bag, what can be cooked from it, bought for it and forged with it. Only data.
export const ITEMS = {
  skewer: { name: 'Sunroot Skewer', kind: 'food', tone: '#e8b36a', icon: 'skewer', price: 45, text: 'Slow-roasted until the edges crisp.', use: { heal: 0.3 }, does: 'Restores 30% health to one character.' },
  tart: { name: 'Amberberry Tart', kind: 'food', tone: '#f08a5c', icon: 'tart', price: 80, text: 'Travels badly. Never has to travel far.', use: { heal: 0.55 }, does: 'Restores 55% health to one character.' },
  stew: { name: 'Stillwater Stew', kind: 'food', tone: '#c9a35f', icon: 'bowl', price: 140, text: "Bram's cure for a quiet street.", use: { heal: 0.35, all: true }, does: 'Restores 35% health to the whole party.' },
  tonic: { name: 'Windbell Tonic', kind: 'food', tone: '#8fd0ff', icon: 'flask', price: 160, text: 'It rings faintly on the way down.', use: { boost: 'attack', by: 0.2, time: 300 }, does: 'Raises the attack of the party by 20% for 5 minutes.' },
  broth: { name: 'Thornroot Broth', kind: 'food', tone: '#a5c96a', icon: 'bowl', price: 160, text: 'Boil the thorns first. This was learned the hard way.', use: { boost: 'defence', by: 0.3, time: 300 }, does: 'Raises the defence of the party by 30% for 5 minutes.' },
  cordial: { name: 'Ember Cordial', kind: 'food', tone: '#ff8a4c', icon: 'flask', price: 220, text: 'One sip and even a hearthstone would sit up.', use: { revive: 0.5 }, does: 'Brings a fallen character back with half of her health.' },
  dumplings: { name: 'Frostcap Dumplings', kind: 'food', tone: '#cfe6f2', icon: 'bowl', price: 230, text: 'Eat them while they still complain about the heat.', use: { heal: 0.6, all: true }, does: 'Restores 60% health to the whole party.' },
  jam: { name: 'Amberberry Jam', kind: 'food', tone: '#ffa042', icon: 'flask', price: 110, text: 'For sentries, on long watches, by the spoon.', use: { heal: 0.9 }, does: 'Restores 90% health to one character.' },
  sunroot: { name: 'Sunroot', kind: 'material', tone: '#e8b36a', icon: 'mushroom', price: 8, text: 'A golden mushroom that grows between the roots of old trees.' },
  lakemint: { name: 'Lakemint', kind: 'material', tone: '#7fd6a4', icon: 'leaf', price: 9, text: 'Grows where the ground is wet. Look along Mirror Lake and the shore.' },
  amberberry: { name: 'Amberberry', kind: 'material', tone: '#ffb14a', icon: 'berry', price: 7, text: 'Sweet, sticky, and found on low bushes in the meadows.' },
  windbell: { name: 'Windbell', kind: 'material', tone: '#a9b8ff', icon: 'bell', price: 14, text: 'A flower of the high ground. It has not rung for nine days.' },
  ore: { name: 'Sky Iron', kind: 'material', tone: '#9fc3d8', icon: 'ore', price: 30, text: 'Blue-veined ore. Smiths ask for it by the handful.' },
  thorn: { name: 'Bramble Thorn', kind: 'material', tone: '#9ab865', icon: 'thorn', price: 6, text: 'Dropped by bramblekin. Still a little cross.' },
  plate: { name: 'Hollow Plate', kind: 'material', tone: '#c3b9a6', icon: 'plate', price: 24, text: 'A scale from a Hollow Guard. There is no one\'s name inside.' },
  cinder: { name: 'Cinder Dust', kind: 'material', tone: '#ff8a4c', icon: 'flame', price: 16, text: 'Shed by cindermoths. Keeps its heat for a week.' },
  heart: { name: 'Cairn Heart', kind: 'material', tone: '#6fe0d0', icon: 'gem', price: 120, text: 'The stone in the middle of a Cairn. It beats once an hour.' },
  frostcap: { name: 'Frostcap', kind: 'material', tone: '#a9dcf2', icon: 'mushroom', price: 14, text: 'A pale mushroom that pushes up through the snow, hat first.' },
  fang: { name: 'Rime Fang', kind: 'material', tone: '#bfe9ff', icon: 'thorn', price: 18, text: 'From a Rimefang. It never quite thaws.' },
  quillfork: { name: 'Storm Barb', kind: 'material', tone: '#c79bff', icon: 'ore', price: 24, text: 'The forked tail of a Stormkite. It points at the nearest cloud.' },
  felt: { name: 'Muffling Felt', kind: 'material', tone: '#a9a7b8', icon: 'plate', price: 26, text: 'Drop something on it. There is no sound.' },
  antler: { name: 'Winter Antler', kind: 'material', tone: '#9fe0ff', icon: 'gem', price: 400, text: 'A tine of the Hoarhart, given rather than taken.' },
  rivet: { name: 'Rivet of the Gate', kind: 'material', tone: '#d99a68', icon: 'gem', price: 500, text: 'It held one door shut for eight hundred and eleven years.' },
  echo: { name: 'Returned Echo', kind: 'material', tone: '#dfe8f2', icon: 'gem', price: 700, text: 'The last thing the Hush was keeping. Hold it to your ear.' },
  glass: { name: 'Storm Glass', kind: 'quest', tone: '#b9d8ff', icon: 'ore', text: 'Sand that a thunderbolt has walked through.' },
  gear: { name: 'Mill Gear', kind: 'quest', tone: '#d9b36a', icon: 'gear', text: 'A brass tooth from the works of the Weathervale mill.' },
  letter: { name: 'Lost Letter', kind: 'quest', tone: '#f7f0e0', icon: 'letter', text: 'Addressed, sealed, and dropped by the wind halfway.' },
};
export const KNOWN = ['skewer', 'tart']; // recipes one starts with
export const RECIPES = { skewer: { sunroot: 2 }, tart: { amberberry: 3 }, stew: { sunroot: 3, lakemint: 2 }, tonic: { windbell: 2, amberberry: 1 }, broth: { thorn: 2, sunroot: 1 }, cordial: { cinder: 1, windbell: 1, amberberry: 2 }, dumplings: { frostcap: 3, amberberry: 1 }, jam: { amberberry: 4 } };
// What Pell sells: price in glims. recipe: teaches how to cook it
export const WARES = [{ id: 'skewer', price: 60 }, { id: 'lakemint', price: 20 }, { id: 'amberberry', price: 16 }, { id: 'windbell', price: 32 }, { id: 'ore', price: 75 }, { id: 'cordial', price: 320 }, { id: 'tonic', price: 260, recipe: true }, { id: 'cordial', price: 380, recipe: true }];
// Cost of the next grade of a weapon
export const GRADES = [{ coins: 120, thorn: 3, ore: 1 }, { coins: 220, thorn: 5, ore: 2 }, { coins: 360, plate: 2, ore: 3 }, { coins: 540, plate: 3, cinder: 3, ore: 4 }, { coins: 800, heart: 1, ore: 5 }, { coins: 1200, heart: 2, ore: 7 }, { coins: 1500, fang: 6, felt: 3, ore: 8 }, { coins: 1900, quillfork: 6, antler: 1, ore: 9 }, { coins: 2400, rivet: 1, echo: 1, ore: 10 }];
export const GRADE_GAIN = 0.07;
// Enemy: glims, item, chance
export const DROPS = { bramble: [9, 'thorn', 0.75], guard: [26, 'plate', 0.8], moth: [15, 'cinder', 0.8], cairn: [120, 'heart', 1], wolf: [20, 'fang', 0.8], kite: [24, 'quillfork', 0.8], muffle: [34, 'felt', 0.8], hart: [600, 'antler', 1], warden: [800, 'rivet', 1], hush: [1200, 'echo', 1] };
export const COIN = 'glims';
