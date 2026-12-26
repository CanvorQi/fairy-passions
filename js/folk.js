// The people of Weathervale: where they are, what they do and what they say between quests.
import { TOWN, at } from './places.js';
import { PEOPLE } from './people.js';

const T = (dx, dz) => { const [x, z] = at(dx, dz); return { x, z, yaw: Math.atan2(TOWN.x - x, TOWN.z - z) }; };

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
    ...PEOPLE.quill, x: -69.4, z: 25.6, yaw: -0.65, name: 'Quill', title: 'Scholar of Vesper Hall', pose: 'clasp',
    chat: [['If you see a pencil, about so long, it is mine. They are all mine.', 'People say stones are silent. People are not patient.'], ['The mainland! Snow in summer and a stone with a name on it. I have packed twice already.', 'I have read the last line eleven times. It changes a little when I am not looking.']],
  },
};
