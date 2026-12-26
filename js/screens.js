// The book-like screens: quests, bag, shop, smithy, cooking, saved journeys and the handbook.
// Each one describes its tabs, its list and the page on the right; Ui.book draws them all.
import { CAST, COLORS, IDS } from './cast.js';
import { KINDS } from './combat.js';
import { GRADES, GRADE_GAIN, ITEMS, RECIPES, WARES } from './items.js';
import { STONES } from './places.js';
import { QUESTS } from './quests.js';
import { el, itemIcon } from './ui.js';
import { clock } from './daylight.js';

const p = (text, className = '') => el('p', { textContent: text, className });
const button = (label, act, disabled = false) => el('button', { textContent: label, onclick: act, disabled, className: 'do' });
const row = (...kids) => el('div', { className: 'doing' }, ...kids);
const REACTIONS = [['Scald', 'Tide', 'Ember', 'Steam bursts from the target. Strong extra damage at once.'], ['Wildfire', 'Bloom', 'Ember', 'Sets the target alight. It keeps burning for four seconds.'], ['Overgrowth', 'Tide', 'Bloom', 'A bud opens under the target, hurts everything near it and heals you a little.'], ['Scatter', 'Gale', null, 'Wind carries the element on the target to every enemy near it.']];
const FOES = {
  bramble: 'Hedges that learned to walk when the wind stopped. They come in threes, swipe, and pounce from a few steps away.', guard: 'Armour without anyone in it. Break the shield with heavy attacks and skills, or strike while it swings or from behind.',
  moth: 'Hovers out of reach of a patient sword and spits embers. Arrows and pages find it easily.', cairn: 'Stone that was told to stand still, and has stopped listening. Leave the red circle before the slam lands.',
};
const TIPS = [
  ['Moving', ['Walk into a cliff to climb it. Rest on ledges: stamina only returns when you stand.', 'In the air, press Space again to open your wings. Columns of rising leaves carry you up.', 'A lost wisp wants to go home. Follow it, and it will show you where someone hid a chest.']],
  ['Fighting', ['Dodge just before a blow lands and the world slows down for a moment.', 'Two different elements on one enemy react. Change characters often.', 'Waystones heal everyone who comes near.']],
  ['Living', ['Pick what grows, cook it at the pot by the inn, eat it when the healer is tired.', 'Plants and ore return after one day on the island. Benches make days pass.', 'Bring sky iron and trophies to Tamsin. A better weapon helps more than a level.']],
];

export class Screens {
  // g gives access to the running game: ui, combat, journey, act (see main.js)
  constructor(g) { this.g = g; this.now = null; }
  open(name, o = {}) { this.now = { name, tab: 0, pick: null, ...o }; this.g.show('book'); this.draw(); }
  draw(focus = false) {
    const n = this.now, spec = this[n.name](n), ids = spec.list.map(i => i.id);
    if (!ids.includes(n.pick)) { n.pick = ids[0] ?? null; if (n.pick != null) Object.assign(spec, this[n.name](n)); }
    this.g.ui.book({ ...spec, tab: n.tab, pick: n.pick, coins: spec.coins ? this.g.journey.coins : null, onTab: tab => { Object.assign(n, { tab, pick: null }); this.g.tick(); this.draw(); }, onPick: id => { n.pick = id; this.g.tick(); this.draw(true); } }, focus);
  }

  cost(cost) { // what is needed and what is there
    const j = this.g.journey;
    return el('ul', { className: 'cost' }, ...Object.entries(cost).map(([id, n]) => { const have = j.count(id), li = el('li', { className: have >= n ? '' : 'short' }, itemIcon(id), el('span', { textContent: id === 'coins' ? 'Glims' : ITEMS[id].name }), el('b', { textContent: `${have} / ${n}` })); return li; }));
  }
  gifts(r) { return el('ul', { className: 'gifts' }, ...[...(r.coins ? [['coins', r.coins]] : []), ...Object.entries(r.items || {})].map(([id, n]) => el('li', { title: id === 'coins' ? 'Glims' : ITEMS[id].name }, itemIcon(id), el('b', { textContent: n }))), el('li', {}, el('b', { textContent: `${r.xp} experience` }))); }

  quests(n) {
    const { journey: j, act } = this.g, done = n.tab === 1, ids = Object.keys(QUESTS).filter(id => (done ? j.isDone(id) : j.isActive(id))), id = n.pick, Q = QUESTS[id], q = j.quests[id];
    const list = [true, false].flatMap(main => ids.filter(i => !!QUESTS[i].main === main).map((i, k) => ({ id: i, head: k ? null : main ? 'Story' : 'Side quests', label: QUESTS[i].name, note: done ? 'Finished' : j.step(i).text, on: j.tracked === i && !done })));
    const page = Q && q ? [
      el('h2', { textContent: Q.name }), p(Q.main ? 'Story' : 'Side quest', 'sub'), p(Q.text),
      el('ol', { className: 'steps' }, ...Q.steps.slice(0, q.done ? undefined : q.step + 1).map((s, i) => { const now = !q.done && i === q.step, g = now && j.progress(id); return el('li', { className: now ? 'now' : 'done', textContent: s.text + (g ? ` (${g[0]} of ${g[1]})` : '') }); })),
      el('h3', { textContent: q.done ? 'You received' : 'Reward' }), this.gifts(Q.reward),
      ...(q.done ? [] : [row(button(j.tracked === id ? 'Following' : 'Follow this quest', () => { j.tracked = id; this.g.tick(); this.draw(true); }, j.tracked === id), button('Show on the map', () => { j.tracked = id; act.map(); }))]),
    ] : [];
    return { title: 'Quests', tabs: ['Current', 'Finished'], list, page, empty: done ? 'Nothing finished yet.' : 'Nothing to do. Ask around in Weathervale.' };
  }

  bag(n) {
    const { journey: j, combat: c, ui, act } = this.g, kind = ['food', 'material', 'quest'][n.tab], ids = Object.keys(ITEMS).filter(i => ITEMS[i].kind === kind && j.count(i)), id = n.pick, I = ITEMS[id];
    const use = who => { if (c.eat(I.use, who)) { j.spend({ [id]: 1 }); act.ate(); } else this.g.refuse(I.use.revive ? 'She is still standing.' : 'No one needs that right now.'); this.draw(true); };
    const page = I && j.count(id) ? [
      itemIcon(id, 'big'), el('h2', { textContent: I.name }), p(`You have ${j.count(id)}`, 'sub'), p(I.text), ...(I.does ? [p(I.does, 'does')] : []),
      ...(I.use ? [I.use.all || I.use.boost ? row(button(I.use.boost && c.boost[I.use.boost] ? 'Use, and start the time again' : 'Use', () => use())) : el('div', { className: 'eaters' }, ...c.party.map(m => { const b = el('button', { onclick: () => use(m.id), ariaLabel: `Give to ${CAST[m.id].name}` }, ui.portrait(m.id), el('span', {}, CAST[m.id].name, el('small', { textContent: m.hp > 0 ? `${Math.ceil(m.hp)} / ${m.max}` : 'Fallen' }))); return b; }))] : []),
    ] : [];
    return { title: 'Bag', coins: true, grid: true, tabs: ['Food', 'Materials', 'Quest items'], list: ids.map(i => ({ id: i, item: i, label: ITEMS[i].name, count: j.count(i) })), page, empty: ['No food left. Bram has a pot by the inn.', 'Nothing gathered yet.', 'Nothing here.'][n.tab] };
  }

  shop(n) {
    const { journey: j, act } = this.g;
    if (n.tab === 0) {
      const list = WARES.map((w, i) => ({ id: i, item: w.id, label: (w.recipe ? 'Recipe: ' : '') + ITEMS[w.id].name, note: w.recipe && j.recipes.includes(w.id) ? 'You know this one' : `${w.price} glims`, dim: w.recipe && j.recipes.includes(w.id) })), w = WARES[n.pick], known = w?.recipe && j.recipes.includes(w.id);
      const page = w ? [itemIcon(w.id, 'big'), el('h2', { textContent: ITEMS[w.id].name }), p(w.recipe ? 'Recipe' : `You have ${j.count(w.id)}`, 'sub'), p(ITEMS[w.id].text), ...(ITEMS[w.id].does ? [p(ITEMS[w.id].does, 'does')] : []), ...(w.recipe ? [this.cost(RECIPES[w.id])] : []), row(button(known ? 'Already known' : `Buy for ${w.price} glims`, () => { if (j.buy(w)) act.paid(); this.draw(true); }, known || j.coins < w.price))] : [];
      return { title: "Pell's Provisions", coins: true, tabs: ['Buy', 'Sell'], list, page };
    }
    const ids = Object.keys(ITEMS).filter(i => ITEMS[i].price && j.count(i)), I = ITEMS[n.pick], have = j.count(n.pick), sell = k => () => { if (j.sell(n.pick, k)) act.paid(); this.draw(true); };
    return { title: "Pell's Provisions", coins: true, tabs: ['Buy', 'Sell'], list: ids.map(i => ({ id: i, item: i, label: ITEMS[i].name, note: `${ITEMS[i].price} glims each`, count: j.count(i) })), empty: 'You have nothing Pell would buy.', page: I && have ? [itemIcon(n.pick, 'big'), el('h2', { textContent: I.name }), p(`You have ${have}`, 'sub'), p(I.text), row(button(`Sell one for ${I.price}`, sell(1)), ...(have > 1 ? [button(`Sell all for ${I.price * have}`, sell(have))] : []))] : [] };
  }

  cook(n) {
    const { journey: j, act } = this.g, id = n.pick, R = RECIPES[id], most = R ? Math.min(...Object.entries(R).map(([k, v]) => Math.floor(j.count(k) / v))) : 0, make = k => () => { if (j.cook(id, k)) act.cooked(id, k); this.draw(true); };
    return { title: 'Cooking', tabs: null, list: j.recipes.map(r => ({ id: r, item: r, label: ITEMS[r].name, note: j.has(RECIPES[r]) ? 'Ready to cook' : 'Ingredients missing', count: j.count(r) || null, dim: !j.has(RECIPES[r]) })), page: R ? [itemIcon(id, 'big'), el('h2', { textContent: ITEMS[id].name }), p(`You have ${j.count(id)}`, 'sub'), p(ITEMS[id].does, 'does'), this.cost(R), row(button('Cook one', make(1), most < 1), ...(most > 1 ? [button(`Cook ${most}`, make(most))] : []))] : [] };
  }

  smith(n) {
    const { journey: j, combat: c, act } = this.g, id = n.pick, who = CAST[id], g = id ? c.grades[id] : 0, cost = GRADES[g];
    return {
      title: "Tamsin's Forge", coins: true, tabs: null, list: c.party.map(m => ({ id: m.id, face: m.id, label: CAST[m.id].arms.name, note: `${CAST[m.id].name}, grade ${c.grades[m.id]} of ${GRADES.length}` })),
      page: who ? [el('h2', { textContent: who.arms.name }), p(`${who.weapon} of ${who.name}`, 'sub'), p(who.arms.text), el('div', { className: 'grades', ariaLabel: `Grade ${g} of ${GRADES.length}` }, ...GRADES.map((_, i) => el('i', { className: i < g ? 'on' : '' }))), el('dl', {}, el('div', {}, el('dt', { textContent: 'Attack' }), el('dd', { textContent: cost ? `${Math.round(c.attackOf(id))} \u2192 ${Math.round(c.attackOf(id) * (1 + (g + 1) * GRADE_GAIN) / (1 + g * GRADE_GAIN))}` : Math.round(c.attackOf(id)) }))), ...(cost ? [this.cost(cost), row(button('Improve the weapon', () => { if (j.forge(g)) { c.grades[id]++; act.forged(id); } this.draw(true); }, !j.has(cost)))] : [p('There is nothing left to improve.', 'does')])] : [],
    };
  }

  // Three journeys side by side. fromTitle: load, start or delete; otherwise copy the present one
  saves(n) {
    const { act } = this.g, title = n.fromTitle, k = n.pick, s = act.peek(k), mine = !title && k === act.slot();
    const about = x => (x ? `Level ${x.fight?.level || 1}, ${x.found.length} of 12 lights` : 'Empty');
    return {
      title: 'Journeys', tabs: null, list: [0, 1, 2].map(i => ({ id: i, label: `Journey ${i + 1}`, note: about(act.peek(i)), on: !title && i === act.slot() })),
      page: [
        el('h2', { textContent: `Journey ${(k ?? 0) + 1}` }), p(mine ? 'You are playing this one. It saves by itself.' : s ? 'Saved' : 'Nothing here yet', 'sub'),
        ...(s ? [el('div', { className: 'faces' }, ...IDS.filter(i => (s.fight?.party || ['liora']).includes(i)).map(i => this.g.ui.portrait(i))), el('dl', {}, ...[['Level', s.fight?.level || 1], ['Story', QUESTS[Object.keys(QUESTS).filter(q => QUESTS[q].main && s.journey?.quests?.[q]).at(-1) || 'breath'].name], ['Lights', `${s.found.length} of 12`], ['Glims', s.journey?.coins || 0], ['Chests', s.journey?.chests?.length || 0], ['Time on the island', clock(s.hour)], ...(s.at ? [['Last played', new Date(s.at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })]] : [])].map(([a, b]) => el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))))] : []),
        row(...(title ? (s ? [button('Continue', () => act.load(k)), button('Delete', () => act.remove(k))] : [button('Begin here', () => act.begin(k))]) : mine ? [] : [button(s ? 'Replace with this journey' : 'Save a copy here', () => act.copy(k))])),
      ],
    };
  }

  guide(n) {
    const { journey: j } = this.g, tabs = ['Enemies', 'Elements', 'Inscriptions', 'Advice'], id = n.pick; let list = [], page = [], empty = '';
    if (n.tab === 0) {
      list = Object.keys(KINDS).map(k => ({ id: k, label: j.foes[k] ? KINDS[k].name : 'Not met yet', note: j.foes[k] ? `${j.foes[k]} defeated` : 'Defeat one to write about it', dim: !j.foes[k] }));
      if (j.foes[id]) page = [el('h2', { textContent: KINDS[id].name }), p(`${j.foes[id]} defeated`, 'sub'), p(FOES[id]), el('dl', {}, ...[['Weak to', KINDS[id].weak || 'Nothing in particular'], ['Carries', KINDS[id].aura || 'No element']].map(([a, b]) => { const dd = el('dd', { textContent: b }); if (COLORS[b]) dd.style.color = COLORS[b]; return el('div', {}, el('dt', { textContent: a }), dd); }))];
    } else if (n.tab === 1) {
      list = REACTIONS.map(([name, a, b]) => ({ id: name, label: name, note: b ? `${a} and ${b}` : `${a} and any other` })); const r = REACTIONS.find(x => x[0] === id);
      if (r) page = [el('h2', { textContent: r[0] }), el('p', { className: 'pair' }, ...[r[1], r[2] || 'Any other'].map(e => { const s = el('b', { textContent: e }); s.style.color = COLORS[e] || '#fff'; return s; })), p(r[3])];
    } else if (n.tab === 2) {
      list = STONES.filter(s => j.stones.includes(s.id)).map(s => ({ id: s.id, label: s.title, note: `Stone ${s.id + 1} of ${STONES.length}` })); const s = STONES[id]; empty = 'Inscribed stones stand around the island. What you read is kept here.';
      if (s && j.stones.includes(id)) page = [el('h2', { textContent: s.title }), ...s.text.map(t => p(t))];
    } else { list = TIPS.map(([t], i) => ({ id: i, label: t })); if (TIPS[id]) page = [el('h2', { textContent: TIPS[id][0] }), ...TIPS[id][1].map(t => p(t))]; }
    return { title: 'Handbook', tabs, list, page, empty };
  }
}
