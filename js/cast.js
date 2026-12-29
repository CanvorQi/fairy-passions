// The playable cast: numbers, texts and the modules that build them.
import * as liora from './liora.js';
import * as seraphine from './seraphine.js';
import * as maren from './maren.js';
import * as fenna from './fenna.js';
import * as yselle from './yselle.js';
import * as raika from './raika.js';
import * as odile from './odile.js';
import * as brisa from './brisa.js';
import * as nerys from './nerys.js';
import * as isolde from './isolde.js';
import { soften, softParts } from './soft.js';

// model: her own shape of the weapon class. meet.quest: she joins once that quest is done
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
  yselle: {
    ...yselle, name: 'Yselle', title: 'Duellist of the White Court', element: 'Frost', weapon: 'Sword', model: 'Rapier', hp: 1060, attack: 96, defence: 54, energy: 70,
    skill: { name: 'Hoarfrost Step', cooldown: 11, text: 'Frost bursts from under her heel. For six seconds her rapier carries Frost.' },
    burst: { name: 'White Procession', cooldown: 17, text: 'Sends a snowstorm walking slowly ahead of her, which strikes everything it passes.' },
    arms: { name: 'Second Winter', text: 'A rapier of ice that has not melted since the court that made it was dissolved.' },
    story: ['Yselle fenced for the White Court on the mainland, and won so often that they stopped inviting her.', 'When it began to snow in the wrong month, the court blamed her. She left before they could be polite about it.', 'She counts her steps under her breath and is mortified if you notice.'],
    meet: { x: 104, z: 20, yaw: -1.8, place: 'the eastern shore', quest: 'duel' },
  },
  raika: {
    ...raika, name: 'Raika', title: 'Sentinel of the Storm Gate', element: 'Storm', weapon: 'Spear', model: 'Glaive', hp: 1180, attack: 99, defence: 58, energy: 80,
    skill: { name: 'Hunting Eye', cooldown: 13, text: 'An eye of lightning follows the party for twelve seconds and strikes the nearest enemy.' },
    burst: { name: 'Stormcut', cooldown: 18, text: 'One enormous cut. Her glaive carries Storm for seven seconds, and the others regain energy.' },
    arms: { name: 'Gatekeeper', text: 'A glaive hung for a century above a gate that never opened. She took it down the day it did.' },
    story: ['Raika guarded a gate in the mountains. Her orders were to let nothing out, and nobody had told her what was inside.', 'On the night the wind stopped the gate stood open, without a mark on it. She is still following the footprints.', 'She does not sleep in beds. She has a weakness for anything with jam.'],
    meet: { x: 84, z: -56, yaw: -0.6, place: 'the foot of the Lone Needle', quest: 'vigil' },
  },
  odile: {
    ...odile, name: 'Odile', title: 'Doctor of Impossible Weather', element: 'Storm', weapon: 'Book', model: 'Grimoire', hp: 960, attack: 90, defence: 50, energy: 70,
    skill: { name: 'Violet Lecture', cooldown: 9, text: 'Lightning that leaps from one enemy to the next, up to five times.' },
    burst: { name: 'Lantern of Nine Storms', cooldown: 17, text: 'Hangs a lantern in the air. For eight seconds it strikes three enemies at a time.' },
    arms: { name: 'Errata', text: 'Forty chapters on why thunder needs clouds. She has crossed out all of them.' },
    story: ['Odile taught the theory of weather at a university that has since asked for its keys back.', 'Thunder without clouds is impossible. She has proved it twice, and it keeps happening, and she has never been happier.', 'She insists that the hat is an instrument.'],
    meet: { x: -104, z: 34, yaw: 1.4, place: 'the western heights', quest: 'instrument' },
  },
  brisa: {
    ...brisa, name: 'Brisa', title: 'Smith of the Red Festival', element: 'Ember', weapon: 'Greatsword', model: 'Cleaver', hp: 1320, attack: 102, defence: 66, energy: 70,
    skill: { name: 'Kettle Drum', cooldown: 12, text: 'Jumps and lands like a dropped anvil. A shield of heat protects the party for ten seconds.' },
    burst: { name: 'Red Festival', cooldown: 17, text: 'An explosion, and then a ring of fire that dances around whoever is in front.' },
    arms: { name: 'Mind Your Toes', text: 'Half anvil, half sword. The name is engraved on the flat, where people tend to see it last.' },
    story: ['Brisa builds the fireworks for the Red Festival. All of them. Some even on purpose.', 'The festival was cancelled for want of wind to carry the sparks, so she has set out to argue with whoever is responsible.', 'She hums while she fights. It is always the same song, and she is always slightly ahead of it.'],
    meet: { x: 20, z: 102, yaw: -2.2, place: 'the road by the lighthouse', quest: 'picnic' },
  },
  nerys: {
    ...nerys, name: 'Nerys', title: 'Archer of the Drowned Moon', element: 'Tide', weapon: 'Bow', model: 'Moonbow', hp: 1020, attack: 95, defence: 52, energy: 65,
    skill: { name: 'Riptide Thread', cooldown: 9, text: 'Looses five arrows of water at once. They bend towards the enemy.' },
    burst: { name: 'Moonlit Tide', cooldown: 17, text: 'A small moon follows the party for ten seconds and draws water down on enemies.' },
    arms: { name: 'Low Water', text: 'Two ribs of driftwood and one string of moonlight. It is damp to the touch in every season.' },
    story: ['Nerys comes from an island that is only there at low tide. When the sea stopped turning, it did not come back up.', 'She speaks little, listens closely, and has never been seen to hurry.', 'She bets against Seraphine whenever she can. It pays for her arrows.'],
    meet: { x: 68, z: 60, yaw: -2.8, place: 'the north shore of Mirror Lake', quest: 'soundings' },
  },
  isolde: {
    ...isolde, name: 'Isolde', title: 'Knight of the Last Debt', element: 'Frost', weapon: 'Greatsword', model: 'Claymore', hp: 1290, attack: 100, defence: 70, energy: 80,
    skill: { name: 'Cold Courtesy', cooldown: 9, text: 'A wide sweep of ice. Whoever is hit loses half their defence for eight seconds.' },
    burst: { name: 'The Last Debt', cooldown: 18, text: 'Draws a circle of frost that counts every blow landed inside it, then repays them all at once.' },
    arms: { name: 'Receipt', text: 'A claymore with a frozen heart. Notches along the grip record what has been paid.' },
    story: ['Isolde keeps a small black book of everything her family owes. It is nearly all crossed out.', 'The last entry is her own. Someone pulled her out of the sea on the night the wind stopped, and would not give a name.', 'She will carry your bags and will not be thanked for it.'],
    meet: { x: -96, z: -34, yaw: 0.7, place: 'the western cliffs', quest: 'debt' },
  },
};
// Everyone in the cast has a body that gives a little; its springs are the last bones of the rig
for (const who of Object.values(CAST)) {
  const { build, rig } = who, first = rig.count;
  rig.soft = softParts(); rig.count += rig.soft.length;
  who.build = () => { const made = build(); soften(made.data, rig.soft, first); return made; };
}
export const IDS = ['liora', 'fenna', 'seraphine', 'maren', 'yselle', 'raika', 'odile', 'brisa', 'nerys', 'isolde'];
export const PARTY = 4; // how many travel together
export const COLORS = { Gale: '#7ff0c6', Ember: '#ff8a4c', Tide: '#5cc4ff', Bloom: '#a8e05a', Frost: '#bfe9ff', Storm: '#c79bff', Physical: '#ffffff' };
export const GLOW = { Gale: [0.45, 1.5, 1.1], Ember: [2.0, 0.75, 0.22], Tide: [0.3, 1.0, 1.9], Bloom: [0.8, 1.5, 0.35], Frost: [0.85, 1.45, 1.9], Storm: [1.15, 0.6, 2.0], Physical: [1.3, 1.25, 1.1] };
