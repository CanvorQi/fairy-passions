// Quests: their texts and steps, and the Journey that keeps track of them, the bag and everything already found.
// No drawing here. `events` tells the rest of the game what happened.
import { DROPS, GRADES, ITEMS, KNOWN, RECIPES } from './items.js';
import { CHESTS, GEARS, HENS, LAMPS, LETTERS, REGROW, SEALS, STONES, TOWN, WISPS } from './places.js';

// A step is finished by one of: goto [x, z, r], talk (with lines, and `give` to hand things over), kill [kind, n], have { item: n },
// cook [item], friends n, lights n, shrine, or a number of seals, lamps, hens, letters or stones.
// A line is what the person says, or ['liora', text] for an answer.
export const QUESTS = {
  breath: {
    main: true, name: 'A Town Holding Its Breath', text: 'The wind stopped nine days ago, and twelve lights drifted away from the shrine of Aurel Isle. The people of Weathervale live by the wind. Someone there may know more.',
    steps: [
      { text: 'Follow the road west to Weathervale', goto: [TOWN.x, TOWN.z, 17] },
      { text: 'Speak to Hesper Vane, the Weatherwarden', talk: 'hesper', lines: ['The lighthouse girl. Good. Stand here a moment and tell me what you hear.', ['liora', 'Nothing. A hen, maybe.'], 'Nothing. Nine days of it. The mill has stopped, the washing will not dry, and the hedges have started walking.', ['liora', 'I met the hedges.'], 'Then you know where to start. They sit on the road south of the crossing. Thin them out so that people dare to leave town, and I will tell you what I know.'] },
      { text: 'Drive off bramblekin', kill: ['bramble', 3] },
      { text: 'Tell Hesper that the road is open', talk: 'hesper', lines: ['Quick work. Your grandmother needed two days for that, and complained for a week.', 'Here is what I know. The wind has a home, and that home is the shrine on Windrest Heights. Twelve lights are its breath. Something breathed out.', ['liora', 'Then I bring the lights back.'], 'All twelve, yes. But I have kept weather for forty years, and wind does not leave by itself. Help me find out why before you hand it back.'] },
    ],
    reward: { coins: 150, xp: 80, items: { skewer: 3 } },
  },
  mill: {
    main: true, after: 'breath', name: 'The Stopped Mill', text: 'The mill of Weathervale was built to run in the faintest breeze. Hesper wants it ready for the day the wind returns, and Corin the miller has a problem.',
    steps: [
      { text: 'Talk to Corin at the mill', talk: 'corin', lines: ['Mind the ladder. No, the other ladder.', 'When the wind died, the sails stopped dead and the works did not. Three gears went straight through the wall. One nearly took my hat.', ['liora', 'Which way did they go?'], 'North, all of them, towards the meadow. Brass, big as a dinner plate. You will see them shine.'] },
      { text: 'Find the brass gears', gears: 3 },
      { text: 'Bring the gears to Corin', talk: 'corin', give: { gear: 3 }, lines: ['All three! And hardly bent.', 'Listen. There is something odd about how it stopped. A mill winds down. This one was held, as if a hand had closed around it.', ['liora', 'Does the mill know whose hand?'], 'Mills know flour. But the scholar out at the ruins, Quill, she reads old stones. Tell Hesper, and then go and bother Quill.'] },
      { text: 'Report to Hesper', talk: 'hesper', lines: ['Held. I was afraid of that word.', 'There is an old story that the wind was shut out once before, and that Vesper Hall was where they argued it back in. I thought it was only a story.', 'Go to the ruins in the west. The road leaves between my hall and the forge. Take company if you find any.'] },
    ],
    reward: { coins: 200, xp: 110, items: { ore: 2, tart: 2 } },
  },
  voices: {
    main: true, after: 'mill', name: 'Four Voices', text: 'Four stones stand around the dais of Vesper Ruins. According to Quill they are a lock, and it opens to four elements.',
    steps: [
      { text: 'Find Quill at Vesper Ruins', talk: 'quill', lines: ['Do not step on that slab. Or that one. You may stand on me if you must, I am less important.', ['liora', 'Hesper sent me. She says the wind was held.'], 'Held! Yes. "One voice closed it." I have been staring at that line since spring.', 'These four stones open the hall\'s memory. Breath, coal, tide, seed. I have none of those. I have a pencil.', 'You are breath, plainly. Bring me the other three.'] },
      { text: 'Find companions with other elements', friends: 3 },
      { text: 'Wake the four stones, each with its own element', seals: 4 },
      { text: 'Hear what Quill has read', talk: 'quill', lines: ['It is lit. It is all lit! Wait. Wait, I need a longer pencil.', '"The wind left because it was called by name. It will come home when it is given its breath, and it must not be called again."', ['liora', 'Called by whom?'], 'The name is scratched out. From the inside of the stone, which is not possible, so I am going to have some tea.', 'Take the lights home, Warden. All twelve. I will keep reading.'] },
    ],
    reward: { coins: 260, xp: 180, items: { ore: 3, cordial: 1 } },
  },
  lights: {
    main: true, after: 'voices', name: 'The Twelve Lights', text: 'Twelve lights carry the breath of the first wind. They drifted all over the island, onto rocks, over the lake and into the updrafts. Once they are together, the shrine on Windrest Heights can take them back.',
    steps: [
      { text: 'Find the drifting lights', lights: 12 },
      { text: 'A Cairn guards the heights. Defeat one', kill: ['cairn', 1] },
      { text: 'Give the lights back at the shrine on Windrest Heights', shrine: true },
      { text: 'Tell Hesper', talk: 'hesper', lines: ['You need not say it. My hat is in the fountain.', ['liora', 'The mill is turning.'], 'It is. Corin has been crying into the flour since noon. Do not mention it to him.', 'Quill sent word. The scratched-out name is on a second stone, she says, on the mainland, where it snows out of season. And there is thunder over the strait without any cloud.', ['liora', 'Then that is where I am going.'], 'Not today. Today you eat something. Bram has been cooking since the first gust.'] },
    ],
    reward: { coins: 600, xp: 400, items: { heart: 1, stew: 3 } },
  },

  hens: {
    giver: 'juniper', name: 'Hens at Large', text: 'Five hens have left the coop of Weathervale. Juniper says it was not her fault, before anyone asked.',
    offer: ['I did not leave the gate open.', ['liora', 'I did not say you did.'], 'There are five of them, and they are fast. They only run if you run. If you go slowly they think you are a tree.', 'Can you get them? Please? Before Mum counts?'],
    steps: [{ text: 'Catch the hens around town. Walk slowly', hens: 5 }, { text: 'Tell Juniper', talk: 'juniper', lines: ['Five! You did it! That one is called Admiral.', 'Here. I was saving these, but you can have them.'] }],
    reward: { coins: 90, xp: 60, items: { tart: 2 } },
  },
  lamps: {
    giver: 'wick', name: "The Lamplighter's Round", text: 'Old Wick lights the lamps on both roads out of Weathervale, and has done so for fifty-one years. His knees have resigned.',
    offer: ['Fifty-one years I have walked this round. Never missed a night. Then the wind stops, the lamps go out one by one, and my knees say: no, Wick.', 'Six of them. Three on the way to the lighthouse, three on the road to the ruins. Would you?'],
    steps: [{ text: 'Light the lamps on the two roads', lamps: 6 }, { text: 'Return to Old Wick', talk: 'wick', lines: ['I saw them come on, one after the other, from the bench. You know, I had never seen them from here.', 'It is a good street, this. Thank you.'] }],
    reward: { coins: 140, xp: 80, items: { cordial: 1 } },
  },
  soup: {
    giver: 'bram', name: 'Soup for the Whole Street', text: 'Without wind nobody dries fish, and without fish Bram has had to think. He has thought of a stew.', learn: 'stew',
    offer: ['Nine days without dried fish. Nine! Do you know what people say to a cook after nine days?', 'So: a stew. Three sunroots, they grow under the old trees. Two sprigs of lakemint, from anywhere wet. I will teach you how, and you make it here, in my pot.', 'I would go myself, but then who would be here to be shouted at?'],
    steps: [{ text: 'Gather sunroot under trees and lakemint near water', have: { sunroot: 3, lakemint: 2 } }, { text: 'Cook a Stillwater Stew at the pot by the inn', cook: ['stew'] }, { text: 'Let Bram taste it', talk: 'bram', give: { stew: 1 }, lines: ['Hm. Hm! Oh, that is unfair. That is better than mine.', 'I will tell them it is mine. You understand. Use the pot whenever you like.'] }],
    reward: { coins: 120, xp: 80, items: { skewer: 2, lakemint: 3 } },
  },
  forge: {
    giver: 'tamsin', name: 'The Cold Forge', text: 'A forge needs a draught. Tamsin has found another way to get hers hot, if someone brings her what cindermoths leave behind.',
    offer: ['No wind, no draught. No draught, no fire. No fire, and I am a woman with a hammer and nothing to say.', 'Cindermoths shed a dust that burns without air. Three pinches would wake this up. They hover above the lake road and the ruins, and they do not share.', 'Get me that, and I will put an edge on anything you carry.'],
    steps: [{ text: 'Collect cinder dust from cindermoths', have: { cinder: 3 } }, { text: 'Bring the dust to Tamsin', talk: 'tamsin', give: { cinder: 3 }, lines: ['Stand back. Further. I like your eyebrows.', '...There. Look at that. Hello, old thing.', 'The forge is open. Bring sky iron, coin, and whatever you pulled off the last thing that tried to kill you.'] }],
    reward: { coins: 80, xp: 100, items: { ore: 3 } },
  },
  letters: {
    giver: 'pell', name: 'Letters That Never Flew', text: 'Weathervale sends its post by kite. When the wind stopped, five letters came down wherever they happened to be.',
    offer: ['Post goes by kite here. It is quicker than boots, and the kites never ask for a rise.', 'Five letters were in the air when it stopped. I am the postmaster, so those are five promises I dropped.', 'Two were high up over the updrafts, I should think. You have wings. I have a counter.'],
    steps: [{ text: 'Recover the letters', letters: 5 }, { text: 'Bring the letters to Pell', talk: 'pell', give: { letter: 5 }, lines: ['One, two... all five. This one is for me! From my sister. She says the weather is lovely.', 'You have saved my good name, which was mostly on credit.'] }],
    reward: { coins: 220, xp: 130, items: { ore: 2, windbell: 3 } },
  },
  stones: {
    giver: 'quill', needs: 'voices', name: 'What the Stones Remember', text: 'Six inscribed stones stand around the island. Quill cannot leave the ruins until she has finished this line, and she has been on this line for two days.', learn: 'broth',
    offer: ['There are six more. Stones, with writing. All over the island, in weather, unattended!', 'Read them for me. You need not write it down, only remember. I will make a face, and you tell me if I guessed right.'],
    steps: [{ text: 'Read the inscribed stones', stones: 6 }, { text: 'Tell Quill what they say', talk: 'quill', lines: ['"Ask who closed the door." Oh, I do not like that at all. I love it.', 'So the masons\' Cairns were listening too. To the same voice, I would bet my pencil.', 'Here, for your trouble: a page I use as a bookmark. It is a recipe, I believe.'] }],
    reward: { coins: 260, xp: 200, items: { heart: 1 } },
  },
  bounty1: { giver: 'board', name: 'Notice: Walking Hedges', text: 'Wanted: fewer bramblekin. Paid per hedge. Signed, the whole street.', steps: [{ text: 'Defeat bramblekin', kill: ['bramble', 8] }], reward: { coins: 160, xp: 90 } },
  bounty2: { giver: 'board', needs: 'bounty1', name: 'Notice: Lights Over the Lake Road', text: 'Cindermoths have eaten two scarves and a sail. Please.', steps: [{ text: 'Defeat cindermoths', kill: ['moth', 5] }], reward: { coins: 220, xp: 120, items: { windbell: 2 } } },
  bounty3: { giver: 'board', needs: 'bounty2', name: 'Notice: Armour, No Owner', text: 'Empty armour is standing about with a halberd. It is upsetting the goats.', steps: [{ text: 'Defeat Hollow Guards', kill: ['guard', 4] }], reward: { coins: 320, xp: 180, items: { ore: 4 } } },
};
export const FIRST = 'breath';
const COUNTED = { seals: SEALS.length, lamps: LAMPS.length, hens: HENS.length, letters: LETTERS.length, stones: STONES.length, gears: GEARS.length };
const LISTS = [...Object.keys(COUNTED), 'chests', 'wisps'], ALL = { ...COUNTED, chests: CHESTS.length, wisps: WISPS.length };
const whole = v => Math.max(0, Math.floor(Number(v) || 0));

export class Journey {
  // facts(): { lights, friends, done } come from the rest of the game
  constructor(save = {}, facts = () => ({ lights: 0, friends: 0, done: false })) {
    this.facts = facts; this.events = [];
    this.coins = whole(save.coins); this.clock = Math.max(0, Number(save.clock) || 0);
    this.bag = {}; for (const id in ITEMS) if (whole(save.bag?.[id])) this.bag[id] = whole(save.bag[id]);
    this.recipes = Object.keys(RECIPES).filter(r => KNOWN.includes(r) || save.recipes?.includes(r));
    for (const k of LISTS) this[k] = [...new Set((save[k] || []).filter(i => Number.isInteger(i) && i >= 0 && i < ALL[k]))];
    this.picked = { ...save.picked }; this.foes = { ...save.foes };
    this.quests = {}; for (const id in QUESTS) { const q = save.quests?.[id]; if (q) this.quests[id] = { step: Math.min(whole(q.step), QUESTS[id].steps.length - 1), n: whole(q.n), done: !!q.done }; }
    this.tracked = QUESTS[save.tracked] ? save.tracked : null;
    if (!this.quests[FIRST]) this.begin(FIRST);
    this.check(); if (!this.isActive(this.tracked)) this.tracked = this.nextTracked();
  }
  saved() {
    for (const k in this.picked) if (this.clock - this.picked[k] >= REGROW) delete this.picked[k];
    return Object.fromEntries(['coins', 'clock', 'bag', 'recipes', ...LISTS, 'picked', 'foes', 'quests', 'tracked'].map(k => [k, this[k]]));
  }
  emit(type, o = {}) { this.events.push({ type, ...o }); }

  // ---------- Bag ----------

  count(id) { return id === 'coins' ? this.coins : this.bag[id] || 0; }
  add(id, n = 1, quiet = false) { if (id === 'coins') this.coins += n; else this.bag[id] = this.count(id) + n; if (!quiet) this.emit('gain', { id, n }); this.check(); }
  has(cost) { return Object.entries(cost).every(([id, n]) => this.count(id) >= n); }
  spend(cost) { if (!this.has(cost)) return false; for (const [id, n] of Object.entries(cost)) if (id === 'coins') this.coins -= n; else if (!(this.bag[id] -= n)) delete this.bag[id]; return true; }
  reward(r) { if (r.coins) this.add('coins', r.coins); for (const [id, n] of Object.entries(r.items || {})) this.add(id, n); if (r.xp) this.emit('xp', { n: r.xp }); }

  cook(id, n = 1) {
    if (!this.recipes.includes(id) || !this.spend(Object.fromEntries(Object.entries(RECIPES[id]).map(([k, v]) => [k, v * n])))) return false;
    this.add(id, n); this.each('cook', s => (s.cook[0] === id ? 1 : 0)); return true;
  }
  learn(id) { if (this.recipes.includes(id)) return false; this.recipes.push(id); this.emit('learn', { id }); return true; }
  buy({ id, price, recipe }) { if ((recipe && this.recipes.includes(id)) || !this.spend({ coins: price })) return false; if (recipe) this.learn(id); else this.add(id); return true; }
  sell(id, n = 1) { if (ITEMS[id].kind === 'quest' || !this.spend({ [id]: n })) return false; this.add('coins', ITEMS[id].price * n); return true; }
  // Pays for the next grade of a weapon
  forge(grade) { return !!GRADES[grade] && this.spend(GRADES[grade]); }

  // ---------- Out in the world ----------

  // Marks one of a kind as found; false if it already was
  find(kind, id) {
    if (this[kind].includes(id)) return false;
    this[kind].push(id);
    if (kind === 'gears') this.add('gear'); if (kind === 'letters') this.add('letter');
    this.check(); return true;
  }
  open(chest, rand = Math.random) { // a chest
    if (!this.find('chests', chest.id)) return null;
    const rich = chest.tier > 1, one = list => list[Math.floor(rand() * list.length)], items = {};
    for (const id of rich ? ['ore', one(['plate', 'cinder']), one(['tart', 'cordial', 'tonic'])] : [one(['ore', 'sunroot', 'amberberry']), one(['skewer', 'thorn'])]) items[id] = (items[id] || 0) + (id === 'ore' ? 2 : 1);
    const r = { coins: rich ? 140 + chest.id * 5 : 60 + chest.id * 3, xp: rich ? 60 : 30, items };
    this.reward(r); return r;
  }
  grown(herb) { return !(herb.id in this.picked) || this.clock - this.picked[herb.id] >= REGROW; }
  pick(herb, rand = Math.random) { if (!this.grown(herb)) return false; this.picked[herb.id] = this.clock; this.add(herb.kind, rand() < 0.25 ? 2 : 1); return true; }
  slain(kind, rand = Math.random) {
    const [coins, item, chance] = DROPS[kind];
    this.foes[kind] = (this.foes[kind] || 0) + 1;
    this.add('coins', Math.round(coins * (0.8 + rand() * 0.4)));
    if (rand() < chance || (item === 'cinder' && this.isActive('forge'))) this.add(item);
    this.each('kill', s => (s.kill[0] === kind ? 1 : 0));
  }

  // ---------- Quests ----------

  isActive(id) { return !!this.quests[id] && !this.quests[id].done; }
  isDone(id) { return !!this.quests[id]?.done; }
  active() { return Object.keys(QUESTS).filter(id => this.isActive(id)); }
  step(id) { return this.isActive(id) ? QUESTS[id].steps[this.quests[id].step] : null; }
  nextTracked() { const a = this.active(); return a.find(id => QUESTS[id].main) || a[0] || null; }
  begin(id) {
    if (this.quests[id]) return;
    this.quests[id] = { step: 0, n: 0, done: false }; this.emit('quest', { what: 'new', id });
    if (QUESTS[id].learn === 'stew') this.learn('stew');
    if (QUESTS[id].main || !this.isActive(this.tracked)) this.tracked = id;
    this.check();
  }
  // How far the current step is: [now, needed], or null if there is nothing to count
  progress(id) {
    const s = this.step(id); if (!s) return null;
    const f = this.facts();
    if (s.kill) return [Math.min(this.quests[id].n, s.kill[1]), s.kill[1]];
    if (s.lights) return [f.lights, s.lights]; if (s.friends) return [Math.min(f.friends, s.friends), s.friends];
    if (s.have) { const e = Object.entries(s.have); return [e.reduce((a, [k, n]) => a + Math.min(n, this.count(k)), 0), e.reduce((a, [, n]) => a + n, 0)]; }
    for (const k in COUNTED) if (s[k]) return [this[k].length, s[k]];
    return null;
  }
  met(id) {
    const s = this.step(id), p = this.progress(id);
    if (p) return p[0] >= p[1];
    return s.shrine ? this.facts().done : s.cook ? this.quests[id].n > 0 : false; // places and people report themselves
  }
  check() { // moves every quest on as far as it goes
    if (this.busy) return;
    this.busy = true;
    for (let again = true; again;) { again = false; for (const id of this.active()) if (this.met(id)) { this.advance(id); again = true; } }
    this.busy = false;
  }
  advance(id) {
    const q = this.quests[id], Q = QUESTS[id];
    q.n = 0;
    if (q.step < Q.steps.length - 1) { q.step++; this.emit('quest', { what: 'step', id }); return; }
    q.done = true; this.emit('quest', { what: 'done', id });
    if (Q.learn) this.learn(Q.learn);
    this.reward(Q.reward);
    for (const n in QUESTS) if (QUESTS[n].main && QUESTS[n].after === id) this.begin(n);
    if (this.tracked === id) this.tracked = this.nextTracked();
  }
  each(kind, amount) { for (const id of this.active()) if (this.step(id)?.[kind]) this.quests[id].n += amount(this.step(id)); this.check(); }
  arrive(x, z) { for (const id of this.active()) { const g = this.step(id).goto; if (g && Math.hypot(x - g[0], z - g[1]) < g[2]) { this.advance(id); this.check(); } } }

  // What a person or the notice board has to say about quests: a finished step first, then something new
  business(who) {
    const talk = this.active().filter(id => this.step(id).talk === who && this.has(this.step(id).give || {})).sort((a, b) => !!QUESTS[b].main - !!QUESTS[a].main)[0];
    if (talk) return { id: talk, kind: 'step', lines: this.step(talk).lines };
    const offer = Object.keys(QUESTS).find(id => QUESTS[id].giver === who && !this.quests[id] && (!QUESTS[id].needs || this.isDone(QUESTS[id].needs)));
    return offer ? { id: offer, kind: 'offer', lines: QUESTS[offer].offer || [QUESTS[offer].text] } : null;
  }
  heard(id) { const s = this.step(id); if (!s?.talk || !this.spend(s.give || {})) return false; this.advance(id); this.check(); return true; }
}
