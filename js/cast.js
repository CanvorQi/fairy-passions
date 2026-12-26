// The playable cast: numbers, texts and the modules that build them.
import * as liora from './liora.js';
import * as seraphine from './seraphine.js';
import * as maren from './maren.js';
import * as fenna from './fenna.js';

export const CAST = {
  liora: {
    ...liora, name: 'Liora', title: 'Warden of the First Wind', element: 'Gale', weapon: 'Sword', hp: 1120, attack: 86, defence: 64, energy: 60,
    skill: { name: 'Rising Gale', cooldown: 7, text: 'Spins on her heel. The wind drags enemies in, then throws them up.' },
    burst: { name: 'The First Wind', cooldown: 15, text: 'Lets a whirlwind loose that pulls enemies along and takes on the element it touches.' },
    arms: { name: 'Larkspur', text: 'A slim blade tempered in the draught of a mountain pass. It hums before the weather turns.' },
    story: ['Liora grew up in the lighthouse at Aurel Isle, where her family has kept the first wind for nine generations.', 'She is patient with people and impatient with maps. If there is a cliff between her and the horizon, she has already started climbing.', 'On the night the wind stopped, twelve lights left the shrine. She went out after them without her coat.'],
  },
  seraphine: {
    ...seraphine, name: 'Seraphine', title: 'Lancer of the Last Hearth', element: 'Ember', weapon: 'Spear', hp: 1240, attack: 98, defence: 52, energy: 70,
    skill: { name: 'Cinder Waltz', cooldown: 14, text: 'Gives up some of her health. For eight seconds her spear burns and strikes harder.' },
    burst: { name: "Phoenix's Fall", cooldown: 16, text: 'Leaps and brings the fire down with her. Restores some of her health.' },
    arms: { name: 'Hearthspite', text: 'A lance forged from the grate of a fireplace that was never allowed to go out.' },
    story: ['Seraphine guarded a mountain inn whose hearth had burned for two hundred years. When the wind stopped, the smoke had nowhere to go, and the fire died.', 'She carries its last coal in the head of her spear. She does not talk about it unless asked twice.', 'She bets on everything, loses often, and pays up at once.'],
    meet: { x: -60, z: 31, yaw: 1.2, place: 'Vesper Ruins', lines: ['Careful. That armour gets up again if you turn your back on it.', 'You are the lighthouse girl. So the wind stopped for you as well.', 'My hearth went cold the same night. I will walk with you until it burns again. Try to keep up.'] },
  },
  maren: {
    ...maren, name: 'Maren', title: 'Keeper of the Tide Rolls', element: 'Tide', weapon: 'Book', hp: 980, attack: 80, defence: 58, energy: 70,
    skill: { name: 'Tidesong', cooldown: 14, text: 'A pool of singing water heals whoever stands in it and soaks enemies.' },
    burst: { name: 'Mirror Flood', cooldown: 18, text: 'A ring of waves sweeps out and restores health to the whole party.' },
    arms: { name: 'The Tide Rolls', text: 'Every high water since the island had a name, in forty different hands. The last page is still wet.' },
    story: ['Maren writes down the tides. Her mother did, and hers, back to the first page.', 'On the night the wind stopped the sea forgot to turn, and for the first time the book was wrong.', 'She is polite to everyone, including the things that try to eat her.'],
    meet: { x: 41, z: 52, yaw: 0.6, place: 'Mirror Lake', lines: ['Oh! Forgive me. I was apologising to the lake. It has been still for nine days.', 'You carry one of the lights, or you will soon. The water leans towards you.', 'May I come? I heal well, and I will not slow you down very much.'] },
  },
  fenna: {
    ...fenna, name: 'Fenna', title: 'Ranger of the Thornwood', element: 'Bloom', weapon: 'Bow', hp: 1040, attack: 92, defence: 50, energy: 60,
    skill: { name: 'Briar Snare', cooldown: 10, text: 'Plants a seed that bursts into thorns and holds enemies in place.' },
    burst: { name: 'Rain of Petals', cooldown: 15, text: 'Arrows fall on the enemies for six seconds and leave flowers behind.' },
    arms: { name: 'Greenheart', text: 'A bow cut from a branch that fell by itself. Fenna waited three years for it.' },
    story: ['Fenna knows every tree on the island and has opinions about most of them.', 'Without wind the seeds fall straight down, and saplings choke in the shade of their mothers. She takes this personally.', 'She laughs loudly, sleeps lightly and never misses twice.'],
    meet: { x: 9, z: 84, yaw: -0.6, place: 'Lighthouse Meadow', lines: ['Shh. Three bramblekin, just past the bend. They were hedges last week.', 'Something is waking up things that ought to stay asleep. I would like a word with it.', 'You swing, I shoot. Press 2 when you want me in front.'] },
  },
};
export const IDS = ['liora', 'fenna', 'seraphine', 'maren'];
export const COLORS = { Gale: '#7ff0c6', Ember: '#ff8a4c', Tide: '#5cc4ff', Bloom: '#a8e05a', Physical: '#ffffff' };
export const GLOW = { Gale: [0.45, 1.5, 1.1], Ember: [2.0, 0.75, 0.22], Tide: [0.3, 1.0, 1.9], Bloom: [0.8, 1.5, 0.35], Physical: [1.3, 1.25, 1.1] };
