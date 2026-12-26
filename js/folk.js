// The people of Weathervale and of the mainland: where they are, what they do and what they say between quests.
import { TOWN, at } from './places.js';
import { PEOPLE } from './people.js';
import { COASTPEOPLE as COAST } from './coastpeople.js';
import { EYE, HARBOUR, inHarbour } from './coast.js';

const T = (dx, dz) => { const [x, z] = at(dx, dz); return { x, z, yaw: Math.atan2(TOWN.x - x, TOWN.z - z) }; };

const S = (dx, dz) => { const [x, z] = inHarbour(dx, dz); return { x, z, yaw: Math.atan2(HARBOUR.x - x, HARBOUR.z - z) }; };

// spots: other places, for as long as a quest is between two steps: { land, x, z, yaw, quest, from, to }. The last one that fits counts
// service: what they offer besides talk. pose: how they stand. walk: a round of [x, z]. chat: before and after the wind returns
export const FOLK = {
  hesper: {
    ...PEOPLE.hesper, ...T(-12, 1.5), name: 'Hesper Vane', title: 'Weatherwarden of Weathervale', pose: 'clasp',
    chat: [['The vane on my roof has pointed at the inn for nine days. Bram takes it as advertising.', 'I write down the weather each morning. "Still." Nine times. My wrist is bored.'], ['South-westerly, fresh, a little smug. I could listen to it all day.', 'The wind has questions to answer. So have I. We are getting along.']],
  },
  bram: {
    ...PEOPLE.bram, ...T(-5.3, -10.2), name: 'Bram Holloway', title: 'Keeper of the Still Kettle', pose: 'akimbo', service: 'inn',
    chat: [['We were called the Still Kettle long before it was funny.', 'Beds are clean, soup is hot, and the pot over there is for anyone with an appetite.'], ['Dried fish! Racks of it! I never thought I would weep over a mackerel.', 'Sit, eat, tell me about the shrine again. The bit with the light.']],
  },
  tamsin: {
    ...PEOPLE.tamsin, ...T(-11, -5.4), name: 'Tamsin Rook', title: 'Smith', pose: 'akimbo', service: 'smith',
    chat: [['Cold iron, cold tea, cold forge.', 'Good blade, that. Someone loved it and then did not clean it.'], ['Hear that? That is a bellows doing half the work for free.', 'Bring me something difficult. I am in the mood.']],
  },
  pell: {
    ...PEOPLE.pell, ...T(7.7, -10.3), name: 'Pell', title: 'Provisions, post and good advice', pose: 'clasp', service: 'shop',
    chat: [['Everything has its price, and today it is written on a little card.', 'I had a sale on kites. It was, in hindsight, badly timed.'], ['Four kites sold before breakfast. FOUR.', 'The post is flying again. So is the postmaster, in spirit.']],
  },
  wick: {
    ...PEOPLE.wick, ...T(5.6, 4), name: 'Old Wick', title: 'Lamplighter', pose: null, walk: [[5.6, 4], [1, 5.2], [-3, 5.2], [-4.4, -0.6], [-3, 5.2], [1, 5.2]].map(p => at(...p)),
    chat: [['A lamp is only a promise that someone will come by.', 'You are up late. Or early. At my age it is the same colour.'], ['The flames lean now. I had forgotten how pretty that is.', 'Fifty-one years and nine days. I do not count the nine.']],
  },
  juniper: {
    ...PEOPLE.juniper, ...T(12, 7), name: 'Juniper', title: 'Keeper of hens, mostly', pose: null, pace: 2.2, walk: [[12, 7], [11.4, 1.6], [14, -1.2], [11.4, 1.6]].map(p => at(...p)),
    chat: [['I can whistle with two fingers. Not now. It does not work now.', 'Admiral lays the biggest eggs but she looks at you while she does it.'], ['Look! LOOK! My hat went over the inn!', 'I whistled and the wind whistled back. Nobody believes me.']],
  },
  corin: {
    ...PEOPLE.corin, ...T(16.6, -14.6), name: 'Corin Ash', title: 'Miller', pose: 'akimbo',
    chat: [['Flour we have. What we do not have is flour that is finished.', 'I oil her every morning, just so she knows I am still here.'], ['Listen to her. Listen! That creak is a B flat.', 'I am not crying. It is the flour.']],
  },
  quill: {
    ...PEOPLE.quill, x: -69.4, z: 25.6, yaw: -0.65, name: 'Quill', title: 'Scholar of Vesper Hall', pose: 'clasp', spots: [{ land: 'main', x: -70.6, z: -61.6, yaw: 1.9, quest: 'court' }],
    chat: [['If you see a pencil, about so long, it is mine. They are all mine.', 'People say stones are silent. People are not patient.'], ['The mainland! Snow in summer and a stone with a name on it. I have packed twice already.', 'I have read the last line eleven times. It changes a little when I am not looking.'], ['Aurel. A-U-R-E-L. I write it on everything now. The kettle, mostly.', 'My notebook had eleven blank spaces in it. They have all filled up again. In my own hand!']],
  },

  // ---------- Both shores ----------
  ferry: {
    ...COAST.ferry, x: 1.4, z: 119.8, yaw: 2.6, name: 'The Ferrywoman', title: 'Over the strait, both ways', pose: null, service: 'ferry',
    spots: [{ land: 'main', x: 5.2, z: 128.4, yaw: 0.6, always: true }, { land: 'main', x: EYE.x + 1.6, z: EYE.z - 6.5, yaw: 0.3, quest: 'name', from: 4, to: 4 }, { land: 'isle', x: 1.4, z: 119.8, yaw: 2.6, always: true }],
    chat: [['The sea is in a good mood. It does not last. Nothing I own does.', 'I had a word on the tip of my tongue. It has been there for some time.'], ['The sea is in a good mood. It does not last. Nothing I own does.', 'You are the third person this week to ask whether we have met. I do not think we have.', 'I like the boat. Nobody expects a boat to know anything.'], ['Say it again? ...No, no reason. I just like to hear it.', 'Eight hundred years, and the first thing I did was sleep in. It was glorious.', 'They named an island after me. I shall be impossible about it for at least a week.']],
  },

  // ---------- Saltmere and beyond ----------
  maud: {
    ...COAST.maud, land: 'main', ...S(3.4, 12.4), name: 'Maud Tarrant', title: 'Harbourmaster of Saltmere', pose: 'akimbo',
    chat: [['Ships in, ships out. This year mostly neither.', 'That mast in the square came in on its own. The ship was still attached. The crew was not.'], ['Forty sails on the horizon this morning. I counted them twice, for pleasure.', 'If you see Hesper, tell her the harbour owes her a drink. Tell her it is a small one.']],
  },
  odo: {
    ...COAST.odo, land: 'main', ...S(-4.6, -10.4), name: 'Odo Finch', title: 'Cook of the Dry Anchor', pose: 'akimbo', service: 'inn',
    chat: [['Best beds on the coast. Only beds on the coast. Both are true.', 'The pot outside is for everyone. I only ask that you stir clockwise.'], ['Snow where it belongs, fish where it belongs, guests where they belong. At my table!', 'I have named a dumpling after you. It is the loud one.']],
  },
  ines: {
    ...COAST.ines, land: 'main', ...S(8.6, -8.9), name: 'Ines Marlowe', title: 'Rope, lamps and provisions', pose: 'clasp', service: 'shop',
    chat: [['Everything here has crossed the sea at least once. Some of it on purpose.', 'You came with the ferry? Who is steering it these days? ...How odd. I had it a moment ago.'], ['Business is brisk. I had forgotten the word. Brisk!', 'I looked in the old ledger. The ferry is in there, page after page, with a gap where the name goes. And now it is filled in.']],
  },
  sela: {
    ...COAST.sela, land: 'main', ...S(-11.6, -5.2), name: 'Sela Quarrie', title: 'Glass and blades', pose: 'akimbo', service: 'smith',
    chat: [['When lightning strikes sand it makes glass. I only finish the sentence.', 'You carry that edge like you mean it. Let me see it before it breaks.'], ['The Gate is quiet. Good for sleep, bad for glass. I will manage.', 'Look through this one. Everything is a bit braver on the other side.']],
  },
  lucan: {
    ...COAST.lucan, land: 'main', x: -80.6, z: -70.8, yaw: 0.3, name: 'Lucan Thorne', title: 'Steward of the White Court', pose: 'clasp',
    chat: [['The Court is open to visitors between the second bell and the third. We have wrapped the bells.', 'Please do not lean on the wall. It is older than leaning.'], ['The apology to Lady Yselle runs to nine pages. She has returned it with corrections.', 'It is snowing exactly where it should. I find I miss being worried.']],
  },
  petra: {
    ...COAST.petra, land: 'main', x: 95.4, z: -45.6, yaw: -2.2, name: 'Petra Holt', title: 'Outer watch of the Storm Gate', pose: 'akimbo',
    chat: [['Do not stand under the rods. Do not stand near the rods. You may look at the rods.', 'Raika had this watch before me. She left a very tidy post and an empty jam jar.'], ['A gate with nothing behind it. I still salute it. Habit is a kind of respect.', 'Quiet night. I had forgotten they came in that size.']],
  },
};
