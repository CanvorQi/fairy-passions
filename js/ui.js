// Menus, map and the heads-up display, as ordinary page elements over the 3D view.
import { HALF, N, SIZE } from './world.js';
import { clock } from './daylight.js';
import { CAST, COLORS, IDS } from './cast.js';
import { KINDS, MAX_LEVEL, needed } from './combat.js';
import { ITEMS } from './items.js';

const $ = (s, root = document) => root.querySelector(s);
export const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
const ICONS = {
  back: 'M5 12h14M5 12l6-6M5 12l6 6', character: 'M12 3a4 4 0 0 1 4 4c0 3-2 5-4 5s-4-2-4-5a4 4 0 0 1 4-4zM4 21c1-5 4-7 8-7s7 2 8 7', map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  party: 'M9 4a3 3 0 1 0 .1 0zM16.500 6a2.4 2.4 0 1 0 .1 0zM3 20c0-5 3-7 6-7s6 2 6 7M15.500 13c3 0 5 2 5 6',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4', title: 'M10 4H5v16h5M13 12h8M17 8l4 4-4 4',
  quests: 'M5 4h11l3 3v13H5zM16 4v3h3M8 11h8M8 15h6', bag: 'M6 9h12l1 11H5zM9 9V7a3 3 0 0 1 6 0v2M9 13h6', guide: 'M12 6c-2-2-5-2-8-2v14c3 0 6 0 8 2 2-2 5-2 8-2V4c-3 0-6 0-8 2zM12 6v14', saves: 'M5 4h12l3 3v13H4V4zM8 4v5h7V4M8 20v-6h8v6',
};
const THINGS = {
  coins: 'M12 3l6 9-6 9-6-9zM12 8v8M9.5 12h5', skewer: 'M4 20L20 4M8 13a2.6 2.6 0 1 0 3 3M11 9.500a2.8 2.8 0 1 0 4 4M15 6.500a2.4 2.4 0 1 0 3 3', tart: 'M3 12h18l-2.5 7h-13zM4 12c1-3 3-4 4-2 1-3 4-4 5-1 2-2 4-1 4 1 1-1 3 0 3 2', bowl: 'M3 11h18c0 5-3 9-9 9s-9-4-9-9zM8 8c-1-2 1-2 0-4M12 8c-1-2 1-2 0-4M16 8c-1-2 1-2 0-4', flask: 'M9 3h6M10 3v6l-5 9c-1 2 0 3 2 3h10c2 0 3-1 2-3l-5-9V3M7.5 15h9',
  mushroom: 'M3 12c0-5 4-8 9-8s9 3 9 8zM9.5 12l-1 8h7l-1-8M8 8h.1M13 7h.1M16 10h.1', leaf: 'M5 19C4 9 10 4 20 4c0 10-5 16-15 15zM5 19L14 10', berry: 'M8 11a4 4 0 1 0 .1 0zM16 13a4 4 0 1 0 .1 0zM8 11c1-4 4-6 8-7-1 3-1 6 0 9M12 5c-2-2-4-2-6-1', bell: 'M12 3v3M6 16c0-6 2-10 6-10s6 4 6 10l2 2H4zM10 20c1 1 3 1 4 0', ore: 'M4 19l3-9 4-5 5 3 4 11zM11 5l1 8-5 6M12 13l8 6', thorn: 'M4 20C10 18 17 12 20 3c-6 2-13 8-16 17zM9 14l-4-3M13 10l-2-4M13 13l4 1', plate: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 7v10M8 10h8', flame: 'M12 21c-4 0-6-3-6-6 0-4 4-5 4-11 4 2 4 5 4 7 1 0 1-1 1-2 2 2 3 4 3 6 0 3-2 6-6 6z', gem: 'M7 4h10l4 5-9 11L3 9zM3 9h18M9 9l3 11 3-11-3-5z', gear: 'M12 8.500a3.5 3.5 0 1 0 .1 0zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.600l2.2 2.200M16.2 16.200l2.2 2.200M18.4 5.600l-2.2 2.200M7.8 16.200l-2.2 2.2', letter: 'M3 6h18v12H3zM3 6l9 7 9-7',
};
export function itemIcon(id, size = '') { const i = ITEMS[id], e = el('span', { className: `item ${size}` }); e.innerHTML = svg(THINGS[id === 'coins' ? 'coins' : i.icon]); e.style.setProperty('--tone', id === 'coins' ? '#ffe08a' : i.tone); return e; }
// Skill, then burst
const TALENTS = {
  liora: ['M4 18c9 3 16-2 15-8-1-5-9-6-11-1-1 4 4 6 7 3M7 5l4-3 1 5', 'M4 4h16M6 8h13M8 12h9M9 16h5M11 20h3'],
  seraphine: ['M4 20L16 8M13 4l7 0 0 7zM5 11c-2 3 0 5 0 8M10 5c-2 2-2 3-1 5', 'M12 21V9M12 10C10 5 6 4 2 4c0 7 4 10 10 11M12 10c2-5 6-6 10-6 0 7-4 10-10 11'],
  maren: ['M9 18a3 2.4 0 1 1-6 0 3 2.4 0 0 1 6 0zV5l10-2v12M19 15a3 2.4 0 1 1-6 0 3 2.4 0 0 1 6 0z', 'M2 7c3-4 5-4 7 0s5 4 7 0 4-4 6 0M2 13c3-4 5-4 7 0s5 4 7 0 4-4 6 0M2 19c3-4 5-4 7 0s5 4 7 0 4-4 6 0'],
  fenna: ['M4 20c2-8 6-12 16-16M8 13l-5-2M11 9L9 4M14 7l5 4M9 12l4 5', 'M6 3v13M3 13l3 4 3-4M12 6v14M9 17l3 4 3-4M18 3v13M15 13l3 4 3-4'],
  yselle: ['M12 3v18M4 7.500l16 9M20 7.500l-16 9M9 4.500l3 2.500 3-2.500M9 19.500l3-2.500 3 2.500', 'M3 8c4-3 7 2 11 0s4-5 7-4M3 14c4-3 7 2 11 0s5-3 7-2M6 19h.1M12 20h.1M17 18h.1'],
  raika: ['M2 12c5-7 15-7 20 0-5 7-15 7-20 0zM13 8l-3 4h4l-3 4', 'M3 20C6 10 13 5 21 3c-3 8-9 14-18 17zM12 13l-3-1 5-3'],
  odile: ['M5 3L3 9h4l-3 6M13 6l-2 5h4l-3 6M20 9l-2 5h3l-2 6', 'M9 3h6M12 3v3M7 9h10l-1 9H8zM9 6h6l2 3M13 10l-3 4h4l-2 3'],
  brisa: ['M4 11c0-3 16-3 16 0v7c0 3-16 3-16 0zM4 11c0 3 16 3 16 0M8 3l3 5M17 3l-3 5', 'M12 12V3M12 12l7-6M12 12h9M12 12l6 7M12 12v9M12 12l-6 7M12 12H3M12 12L5 6'],
  nerys: ['M3 18c6 1 6-6 11-6M3 12c6 1 7-7 13-7M12 15l5-4-5-2M14 9l6-4-6-2M9 21c5 0 6-4 11-4', 'M16 4a8 8 0 1 0 4 11A7 7 0 0 1 16 4zM4 21c3-2 5 1 8 0s5 1 8 0'],
  isolde: ['M4 18C5 9 11 4 20 4M7 20c1-7 6-11 13-12M4 11l3 1M9 6l2 3M15 3l1 3', 'M12 2v14M8 5h8M12 16l-3 3M12 16l3 3M5 21h14M4 9l3 2M20 9l-3 2'],
};
const CONTROLS = [['Move', 'W A S D'], ['Look', 'Mouse'], ['Attack', 'Left button'], ['Heavy attack, aim the bow', 'Hold left button'], ['Skill', 'E'], ['Burst', 'Q'], ['Dodge, hold to sprint', 'Shift or right button'], ['Change character', '1 2 3 4'], ['Jump, glide, leap', 'Space'], ['Plunge', 'Attack in the air'], ['Walk slowly', 'Ctrl or Z'], ['Let go, fold wings', 'X'], ['Interact, talk', 'F'], ['Quests', 'J'], ['Follow another quest', 'V'], ['Bag', 'I'], ['Characters', 'C'], ['Choose your party', 'P'], ['Map', 'M'], ['Menu', 'Esc'], ['Music on or off', 'B'], ['All sound on or off', 'N']];
const HINTS = {
  ground: [['Space', 'Jump'], ['Shift', 'Dodge'], ['J', 'Quests'], ['I', 'Bag'], ['M', 'Map']], fight: [['Left button', 'Attack'], ['Hold', 'Heavy attack'], ['Shift', 'Dodge']], bow: [['Left button', 'Shoot'], ['Hold', 'Aim'], ['Shift', 'Dodge']],
  air: [['Space', 'Glide'], ['Left button', 'Plunge']], glide: [['Space', 'Fold wings']], climb: [['Space', 'Leap'], ['X', 'Let go']], swim: [['Shift', 'Swim faster']],
};

export class Ui {
  constructor() {
    this.hint = this.where = this.crew = this.shown = ''; this.zoom = 1.15; this.faces = {}; this.queue = [];
    this.mini = $('#minimap').getContext('2d');
    for (let i = 0; i < 12; i++) $('#pips').append(el('i'));
    for (const [what, keys] of CONTROLS) $('#controls').append(el('div', {}, el('dt', { textContent: what }), el('dd', { textContent: keys })));
  }

  screen(name) { document.body.dataset.screen = name; document.activeElement?.blur?.(); }
  // Moves the focus between the buttons of the open screen, for keyboard and gamepad
  focus(name, d) {
    const all = [...document.querySelectorAll(`#${name} button:not(:disabled)`)].filter(b => b.offsetParent), i = all.indexOf(document.activeElement);
    all[i < 0 ? 0 : (i + d + all.length) % all.length]?.focus();
  }

  list(where, items) { $(where).replaceChildren(...items.map(({ label, icon, act }) => { const b = el('button', { onclick: act }); if (icon) b.innerHTML = svg(ICONS[icon]); b.append(label); return b; })); }
  ask(title, text, items) { $('#confirm h2').textContent = title; $('#confirm p').textContent = text; this.list('#confirm nav', items); this.screen('confirm'); }
  settings(rows) {
    $('#settings-rows').replaceChildren(...rows.map(r => {
      const out = el('output', { textContent: r.value() }), step = d => () => { r.adj(d); setTimeout(() => { out.textContent = r.value(); }, 60); };
      return el('div', { className: 'row' }, el('span', { textContent: r.label }), el('div', {}, el('button', { textContent: '\u2039', ariaLabel: r.label + ': less', onclick: step(-1) }), out, el('button', { textContent: '\u203a', ariaLabel: r.label + ': more', onclick: step(1) })));
    }));
  }

  // A screen with tabs, a list and a page; screens.js decides what is on it
  book({ title, tabs, tab, onTab, list, pick, onPick, page, coins, grid, empty }, focus) {
    $('#book h1').textContent = title;
    $('#book-tabs').replaceChildren(...(tabs || []).map((t, i) => { const b = el('button', { textContent: t, onclick: () => onTab(i) }); b.setAttribute('aria-pressed', i === tab); return b; }));
    $('#book-coins').replaceChildren(...(coins == null ? [] : [itemIcon('coins'), el('b', { textContent: coins })]));
    const box = $('#book-list'), top = box.scrollTop; box.className = grid ? 'grid' : ''; let on;
    box.replaceChildren(...list.flatMap(i => {
      const b = el('button', { onclick: () => onPick(i.id), className: (i.dim ? 'dim ' : '') + (i.on ? 'on' : ''), title: grid ? i.label : '' });
      if (i.item) b.append(itemIcon(i.item)); if (i.face) b.append(this.portrait(i.face));
      if (!grid) b.append(el('span', {}, i.label, ...(i.note ? [el('small', { textContent: i.note })] : [])));
      if (i.count) b.append(el('b', { textContent: i.count }));
      b.setAttribute('aria-pressed', i.id === pick); if (i.id === pick) on = b; if (grid) b.ariaLabel = `${i.label}, ${i.count}`;
      return i.head ? [el('h3', { textContent: i.head }), b] : [b];
    }), ...(list.length ? [] : [el('p', { textContent: empty || 'Nothing here.' })]));
    box.scrollTop = top; $('#book-page').replaceChildren(...page.filter(Boolean)); if (focus) on?.focus({ preventScroll: true });
  }

  // combat supplies level and health; pick(id, tab) shows another page
  character(id, tab, combat, pick) {
    const who = CAST[id], member = combat.member(id), tabs = ['Attributes', 'Talents', 'Weapon', 'Story'];
    $('#character-cast').replaceChildren(...IDS.map(i => { const b = el('button', { ariaLabel: CAST[i].name, title: CAST[i].name, onclick: () => pick(i, tab) }, this.portrait(i)); b.setAttribute('aria-pressed', i === id); return b; }));
    $('#character-tabs').replaceChildren(...tabs.map((t, i) => { const b = el('button', { textContent: t, onclick: () => pick(id, i) }); b.setAttribute('aria-pressed', i === tab); return b; }));
    const p = t => el('p', { textContent: t }), rows = o => el('dl', {}, ...Object.entries(o).map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))), head = [el('h2', { textContent: who.name }), el('p', { className: 'sub', textContent: who.title })];
    const next = combat.level < MAX_LEVEL ? `${combat.xp} / ${needed(combat.level)}` : 'Highest level';
    $('#character-info').replaceChildren(...[
      [...head, ...(member ? [] : [p(`She has not joined you yet. Last seen at ${who.meet.place}.`)]), rows({ Level: combat.level, Experience: next, Element: who.element, Weapon: who.weapon, Health: member ? `${Math.ceil(member.hp)} / ${member.max}` : combat.maxHp(id), Attack: Math.round(combat.attackOf(id)), Defence: Math.round(combat.defenceOf(id)) })],
      [...head, el('h3', { textContent: who.skill.name }), p(who.skill.text), rows({ Key: 'E', Cooldown: `${who.skill.cooldown} s` }), el('h3', { textContent: who.burst.name }), p(who.burst.text), rows({ Key: 'Q', Cooldown: `${who.burst.cooldown} s`, Energy: who.energy })],
      [el('h2', { textContent: who.arms.name }), el('p', { className: 'sub', textContent: `${who.weapon}, grade ${combat.grades[id]}` }), p(who.arms.text), p('Tamsin in Weathervale and Sela in Saltmere improve weapons.')],
      [...head, ...who.story.map(p)],
    ][tab]);
  }

  // ---------- Portraits ----------

  keepPortrait(id, source) { const c = el('canvas', { width: 144, height: 144 }), n = Math.min(source.width, source.height); c.getContext('2d').drawImage(source, (source.width - n) / 2, (source.height - n) / 2, n, n, 0, 0, 144, 144); this.faces[id] = c; }
  portrait(id) { const c = el('canvas', { width: 144, height: 144 }); c.getContext('2d').drawImage(this.faces[id], 0, 0); return c; }
  menuPortrait(id) { const c = $('#menu-portrait').getContext('2d'); c.clearRect(0, 0, 144, 144); c.drawImage(this.faces[id], 0, 0); }

  // ---------- Map ----------

  setMap(canvas) { this.map = canvas; }
  // lands: buttons for the other side of the sea; player is null on a map of somewhere else
  openMap({ map, world, lands, player, found, stones, lights, open, travel, friends, camps, goals, folk }) {
    const at = (e, x, z) => { e.style.left = (x + HALF) / SIZE * 100 + '%'; e.style.top = (z + HALF) / SIZE * 100 + '%'; return e; }, marks = [], big = $('#map-canvas');
    if (this.drawn !== map) { this.drawn = map; big.width = big.height = N * 2; const c = big.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(map, 0, 0, N * 2, N * 2); }
    $('#map h2').textContent = world.name; $('#map-lands').replaceChildren(...lands.map(l => { const b = el('button', { textContent: l.label, onclick: l.act }); b.setAttribute('aria-pressed', l.on); return b; }));
    for (const [name, x, z] of world.areas) marks.push(at(el('span', { className: 'area', textContent: name }), x, z));
    for (const l of lights) if (!found.includes(l.id)) marks.push(at(el('i', { className: 'light' }), l.x, l.z));
    for (const c of camps) if (c.wait <= 0) marks.push(at(el('span', { className: 'camp', title: `Enemies, level ${c.level}`, textContent: c.level }), c.x, c.z));
    for (const f of friends) { const m = at(el('i', { className: 'friend', title: f.name }), f.x, f.z); m.style.background = COLORS[f.element]; marks.push(m); }
    for (const w of stones) { const on = open.includes(w.id), b = at(el('button', { className: 'stone' + (on ? ' on' : ''), title: w.name, textContent: w.name, onclick: () => on && travel(w) }), w.x, w.z); marks.push(b); }
    for (const f of folk) marks.push(at(el('i', { className: 'folk' + (f.main ? ' main' : ''), title: f.name, textContent: f.sign }), f.x, f.z));
    for (const g of goals) marks.push(at(el('i', { className: 'goal' + (g.on ? ' on' : ''), title: `${g.name}: ${g.text}` }), g.x, g.z));
    if (player) { const me = at(el('i', { className: 'me' }), player.x, player.z); me.style.rotate = Math.PI - player.yaw + 'rad'; marks.push(me); }
    $('#marks').replaceChildren(...marks);
    $('#map-info').textContent = `${lights.length ? `${found.length} of ${lights.length} lights found. ` : ''}Red marks are enemies with their level, gold rings are quests${friends.length ? ', coloured circles are people who may join you' : ''}.`;
    $('#map-list').replaceChildren(...stones.map(w => { const on = open.includes(w.id); return el('button', { disabled: !on, onclick: () => travel(w) }, w.name, el('small', { textContent: on ? 'Travel here' : 'Touch this waystone first' })); }));
  }

  sail(title, text) { $('#sail h2').textContent = title; $('#sail p').textContent = text; }

  // ---------- Talking ----------

  talk(who, line) { $('#talk strong').textContent = who.name; $('#talk small').textContent = who.title || ''; $('#talk p').textContent = line; $('#choices').replaceChildren(); $('#talk-next').hidden = false; }
  choices(items) { this.list('#choices', items); $('#talk-next').hidden = true; $('#choices button').focus(); }
  get choosing() { return $('#talk-next').hidden; }

  // ---------- While playing ----------

  // Party list and skill buttons; act('Digit1'), act('KeyE') when they are tapped
  crewList(combat, act) {
    this.parts = combat.party.map((m, i) => {
      const face = el('span', { className: 'face' }, this.portrait(m.id)), bar = el('i'), b = el('button', { onclick: () => act('Digit' + (i + 1)), ariaLabel: CAST[m.id].name }, el('span', {}, el('strong', { textContent: CAST[m.id].name }), el('span', { className: 'bar' }, bar)), face, el('kbd', { textContent: i + 1 }));
      face.style.setProperty('--tone', COLORS[CAST[m.id].element]); return { b, face, bar };
    });
    $('#party').replaceChildren(...this.parts.map(p => p.b));
    this.talents = ['KeyE', 'KeyQ'].map(k => { const b = el('button', { onclick: () => act(k) }); b.append(el('b'), el('kbd', { textContent: k[3] })); return b; });
    $('#skills').replaceChildren(...this.talents); this.shown = '';
  }
  fight(combat, act) {
    const crew = combat.party.map(m => m.id).join(), me = combat.me, who = combat.who, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    if (crew !== this.crew) { this.crew = crew; this.crewList(combat, act); }
    combat.party.forEach((m, i) => { const { b, face, bar } = this.parts[i], full = m.energy >= CAST[m.id].energy; b.className = (i === combat.active ? 'on' : '') + (m.hp <= 0 ? ' down' : '') + (full ? ' full' : ''); bar.style.width = m.hp / m.max * 100 + '%'; face.style.setProperty('--fill', Math.round(m.energy / CAST[m.id].energy * 100)); });
    if (this.shown !== me.id) { this.shown = me.id; this.talents.forEach((b, i) => { $('svg', b)?.remove(); b.insertAdjacentHTML('afterbegin', svg(TALENTS[me.id][i])); b.style.setProperty('--tone', COLORS[who.element]); b.ariaLabel = [who.skill, who.burst][i].name; }); }
    this.talents.forEach((b, i) => { const wait = i ? me.burst : me.skill, fill = i ? me.energy / who.energy * 100 : 100; b.classList.toggle('ready', wait <= 0 && fill >= 100); b.style.setProperty('--fill', Math.round(fill)); set($('b', b), wait > 0 ? wait < 3 ? wait.toFixed(1) : String(Math.ceil(wait)) : ''); });
    const life = $('#life'), share = me.hp / me.max; $('i', life).style.width = share * 100 + '%'; life.classList.toggle('low', share < 0.3); $('#play').classList.toggle('hurt', share < 0.3 && me.hp > 0);
    set($('span', life), `${Math.ceil(me.hp)} / ${me.max}${combat.ward ? ` + ${Math.ceil(combat.ward.hp)}` : ''}`); life.classList.toggle('ward', !!combat.ward); set($('b', life), `Lv. ${combat.level}`);
    const boss = $('#boss'), foe = combat.boss, K = foe && KINDS[foe.kind]; boss.hidden = !foe; if (foe) { set($('strong', boss), K.name); set($('small', boss), K.title); $('span i', boss).style.width = foe.hp / foe.max * 100 + '%'; $('em', boss).hidden = !(foe.shield > 0); if (K.shield) $('em i', boss).style.width = Math.max(0, foe.shield) / K.shield * 100 + '%'; }
    const cross = $('#cross'); cross.hidden = combat.aim <= 0; cross.style.setProperty('--fill', Math.round(combat.aim * 100)); cross.classList.toggle('full', combat.aim >= 1);
  }

  hud(s) {
    const { player: p, hour, region, found, stones, lights, combat } = s, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
    set($('#place strong'), region); set($('#place span'), clock(hour));
    const st = $('#stamina'), low = p.stamina < 25;
    st.classList.toggle('on', p.stamina < 99.5); st.classList.toggle('low', low || p.tired);
    if (s.screenAt) st.style.transform = `translate(${s.screenAt[1]}px, ${-s.screenAt[0]}px)`; // the ring is turned by -90 degrees
    $('#stamina-arc').style.strokeDashoffset = 100 - p.stamina;
    const hint = p.mode !== 'ground' || combat.danger <= 0 ? p.mode : combat.who.weapon === 'Bow' ? 'bow' : 'fight';
    if (this.hint !== hint) { this.hint = hint; $('#hints').replaceChildren(...HINTS[hint].map(([k, t]) => el('span', {}, el('kbd', { textContent: k }), t))); }
    if (this.count !== found.length) { this.count = found.length; [...$('#pips').children].forEach((e, i) => e.classList.toggle('on', i < found.length)); }
    const quest = $('#quest'); quest.hidden = !s.quest; $('#pips').hidden = !s.quest?.pips; if (s.quest) { set($('h2', quest), s.quest.name); set($('p', quest), s.quest.text); set($('b', quest), s.quest.far); }
    const pr = $('#prompt'); pr.hidden = !s.prompt; if (s.prompt) set($('span', pr), s.prompt);
    this.fight(combat, s.act);

    const c = this.mini, W = 300, k = 2.1 * this.zoom, X = v => W / 2 + (v - p.x) * k, Z = v => W / 2 + (v - p.z) * k;
    c.fillStyle = '#3a7a8e'; c.fillRect(0, 0, W, W);
    c.imageSmoothingEnabled = true; c.drawImage(this.map, X(-HALF), Z(-HALF), N * k, N * k);
    for (const w of stones) { c.save(); c.translate(X(w.x), Z(w.z)); c.rotate(Math.PI / 4); c.fillStyle = s.open.includes(w.id) ? '#7ff0c6' : '#7b8a88'; c.strokeStyle = '#f7f0e0'; c.lineWidth = 3; c.fillRect(-8, -8, 16, 16); c.strokeRect(-8, -8, 16, 16); c.restore(); }
    // Things out of range are shown on the rim
    const dot = (x, z, r, fill, stroke, rim = true) => { x = X(x) - W / 2; z = Z(z) - W / 2; const d = Math.hypot(x, z), q = Math.min(1, 132 / d); if (q < 1 && !rim) return; c.globalAlpha = q < 1 ? 0.7 : 1; c.fillStyle = fill; c.strokeStyle = stroke; c.lineWidth = 2; c.beginPath(); c.arc(x * q + W / 2, z * q + W / 2, q < 1 ? r * 0.6 : r, 0, 7); c.fill(); c.stroke(); c.globalAlpha = 1; };
    for (const l of lights) if (!found.includes(l.id)) dot(l.x, l.z, 7, '#eafff6', '#1b7a62');
    for (const e of combat.enemies) if (e.state !== 'dead') dot(e.x, e.z, KINDS[e.kind].boss ? 13 : e.kind === 'cairn' ? 9 : 6, '#e5483a', '#5a120c', false);
    for (const f of s.friends) dot(f.x, f.z, 9, COLORS[f.element], '#ffffff');
    for (const f of s.folk) dot(f.x, f.z, 7, f.main ? '#ffd25a' : '#8fd0ff', '#20342f', false);
    if (s.goal) { dot(s.goal.x, s.goal.z, 10, 'rgba(255,210,90,.35)', '#ffd25a'); }
    // Direction of view
    c.save(); c.translate(W / 2, W / 2); c.rotate(-s.view); const g = c.createRadialGradient(0, 0, 0, 0, 0, 90); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 90, Math.PI / 2 - 0.5, Math.PI / 2 + 0.5); c.fill(); c.restore();
    $('#needle').style.transform = `rotate(${Math.PI - p.yaw}rad)`;
  }

  // Announcements wait for each other; the name of a burst does not
  banner(small, big, low = false) { if (!low && this.timer && !$('#banner').classList.contains('low')) { if (this.queue.length < 4) this.queue.push([small, big]); return; } this.announce(small, big, low); }
  announce(small, big, low) { const b = $('#banner'); b.classList.toggle('low', low); $('small', b).textContent = small; $('strong', b).textContent = big; b.classList.add('on'); clearTimeout(this.timer); this.timer = setTimeout(() => { b.classList.remove('on'); this.timer = setTimeout(() => { this.timer = 0; const next = this.queue.shift(); if (next) this.announce(...next, false); }, 350); }, low ? 2000 : 2900); }
  gain(id, n) { const row = [...$('#gains').children].find(e => e.dataset.id === id && !e.dataset.old), many = (row ? +row.dataset.n : 0) + n, e = el('p', {}, itemIcon(id), el('span', { textContent: id === 'coins' ? 'Glims' : ITEMS[id].name }), el('b', { textContent: `\u00d7 ${many}` })); e.dataset.id = id; e.dataset.n = many; if (row) row.replaceWith(e); else $('#gains').append(e); while ($('#gains').children.length > 6) $('#gains').firstChild.remove(); setTimeout(() => { e.dataset.old = 1; }, 1200); setTimeout(() => e.remove(), 3600); }
  toast(text) { const p = el('p', { textContent: text }); $('#toasts').append(p); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove(); setTimeout(() => p.remove(), 4300); }
}
