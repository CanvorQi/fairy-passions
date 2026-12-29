import { add, clamp, cross, dot, ease, lerp, lookAt, mix, mul, norm, perspective, scale, smooth, sub, wrapAngle } from './math.js';
import { Renderer, SHADOW_REACH } from './gl.js';
import { N, SIZE, START, WAYSTONES, World } from './world.js';
import { Mainland, START as LANDING } from './mainland.js';
import { BRAZIERS, COAST_CHESTS, COAST_LAMPS, COAST_POT, COAST_WAYSTONES, DOOR, SPIRES } from './coast.js';
import { CHUNK, buildScenery, drawMap, leafTexture, noiseTexture } from './scenery.js';
import { CAST, GLOW, IDS } from './cast.js';
import { Combat, KINDS } from './combat.js';
import { Beast } from './creatures.js';
import { Effects } from './effects.js';
import { Figure, sculptAll } from './figures.js';
import { frame as bone } from './weapons.js';
import { Player } from './player.js';
import { daylight } from './daylight.js';
import { Ui } from './ui.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { Intro } from './intro.js';
import { FOLK } from './folk.js';
import { ITEMS } from './items.js';
import { FORGE, LAMPS, POT, TOWN, TOWN_LAMPS } from './places.js';
import { Journey, QUESTS } from './quests.js';
import { Screens } from './screens.js';
import { Things } from './things.js';
import { pieceFor } from './music.js';
import { QUALITY, loadSettings, saveSettings, settingsRows } from './settings.js';

const VERSION = '0.6', SAVE_KEY = 'fairy-passions.save', SLOT_KEY = 'fairy-passions.slot', FOV = 44 * Math.PI / 180, HOURS_PER_SECOND = 24 / 1200, CHEST = 1.32, LIGHTS = 12;
const $ = s => document.querySelector(s);
const settings = loadSettings(), ui = new Ui(), audio = new Audio(), fx = new Effects();

let r, scene, world, player, combat, made, figures = {}, hero, shown = 'liora', talk = null, down = 0, cine = 0, beasts = new WeakMap();
let seek = 0, marks = [];
const lands = {}, coming = {}, weather = { snow: 0, storm: 0, flash: 0, next: 5 }, KEPT = location.hash === '#debug' ? null : `fairy-passions-models-${VERSION}`;
let state = 'loading', from = 'title', tab = 0, intro = null, time = 0, hour = 9, fade = 0, auto = 2, slowness = 0;
let save = { found: [], open: [], done: false }, stored = 0, region = '', wings = 0, jump = false, drop = false, stepped = 0, prompt = null, looked = 0, snap = false, acting = {}, journey, things, goal = null, gesture = null, slot = 0, spin = 0, gust = 0, hummed = 0, lit = new Float32Array(32);
const cam = { yaw: START.yaw + 0.5, pitch: -0.12, aim: 0, fov: 1, dist: 4.4, want: 4.4, at: [0, 0, 0], eye: [0, 0, 0] }, studio = { yaw: 0.35, zoom: 0, want: 0 }, sparks = [];

// ---------- Saves and flow ----------

const keyOf = i => SAVE_KEY + (i ? `.${i + 1}` : ''); // the first one keeps the name it always had
function read(i = slot) {
  try {
    const s = JSON.parse(localStorage.getItem(keyOf(i)));
    if (!s || ![s.x, s.z, s.hour].every(Number.isFinite)) return null;
    return { ...s, land: s.land === 'main' ? 'main' : 'isle', found: (s.found || []).filter(i => i >= 0 && i < LIGHTS), open: (s.open || []).filter(i => [...WAYSTONES, ...COAST_WAYSTONES].some(w => w.id === i)), done: !!s.done };
  } catch { return null; }
}
function store() {
  stored = time;
  if (player.mode === 'ground') Object.assign(save, { x: player.x, z: player.z, yaw: player.yaw });
  save.land = world.id; save.hour = hour; save.fight = combat.saved(); save.journey = journey.saved(); save.at = Date.now();
  try { localStorage.setItem(keyOf(slot), JSON.stringify(save)); localStorage.setItem(SLOT_KEY, slot); } catch { /* storage may be blocked */ }
}

function show(next) {
  state = next; ui.screen(next); input.release();
  if (next !== 'play') { combat.holding = false; combat.aim = 0; if (next !== 'talk' && next !== 'sail') input.free(); audio.fight = audio.boss = 0; }
}
const friends = () => (world.id !== 'isle' ? [] : IDS).filter(id => CAST[id].meet && !combat.member(id)).map(id => ({ id, ...CAST[id].meet, name: CAST[id].name, element: CAST[id].element }));
function place(at) {
  player = new Player(at);
  world.push(player, 0.3); player.y = world.floor(player.x, player.z, 999);
  hero.actor.sim = null; fx.clear(); cam.yaw = player.yaw; cam.pitch = -0.16; snap = true;
}

// ---------- Two lands ----------

// The mainland is made while one plays on the island; whoever sails too early waits a little longer
const COAST_FOLK = Object.keys(FOLK).filter(id => FOLK[id].land === 'main'), COAST_FOES = ['wolf', 'kite', 'muffle', 'hart', 'warden', 'hush'];
const sculptCoast = () => coming.cast ||= sculptAll(r, [['land', 'main'], ...COAST_FOLK.map(id => ['folk', id]), ...COAST_FOES.map(id => ['creature', id])], KEPT, undefined, 2).then(async more => {
  for (const k in more) Object.assign(made[k] ||= {}, more[k]);
  for (const id of COAST_FOLK) { figures[id] = new Figure(r, id, made); await breathe(); }
}).catch(e => { coming.cast = null; throw e; });
const prepare = id => coming[id] ||= (async () => {
  if (id === 'main') await sculptCoast();
  const w = id === 'main' ? new Mainland(made.land.main) : new World(); await breathe();
  const s = buildScenery(r, w, QUALITY.at(-1).tufts, lands.isle?.scene); await breathe();
  s.height = r.texture(N, N, w.h, { type: 'height' }); s.ground = r.texture(N, N, w.ground);
  return lands[id] = { world: w, scene: s, map: drawMap(w) };
})().catch(e => { coming[id] = null; throw e; });
// Puts the finished land `id` around the player
function moor(id) {
  if (world?.id === id) return;
  ({ world, scene } = lands[id]); ui.setMap(lands[id].map); beasts = new WeakMap(); region = ''; around = []; marks = []; goal = null;
  if (combat) { combat.enter(world); things.enter(world); havens(); } fx.clear();
}
function havens() { combat.havens = world.id === 'isle' ? [TOWN, { ...FOLK.quill, r: 9 }] : [{ x: world.square[0], z: world.square[1], r: 27 }, { x: LANDING.x, z: LANDING.z, r: 12 }]; combat.marks = world.seals.filter(o => !journey.seals.includes(o.id)); }
const sails = () => journey.isDone('crossing') || (journey.isActive('crossing') && journey.quests.crossing.step > 0);
const WORDS = ['"Do not look back. It makes the boat sad."', '"If you feel ill, look at something that is not the sea. There is nothing. That is the difficulty."', '"I always know the way. It is only everything else."', '"Eleven gulls. That is one more than yesterday."'];
async function voyage(id, at = id === 'main' ? LANDING : { x: 5, z: 117.5, yaw: START.yaw }) {
  if (state === 'sail') return;
  const began = performance.now(), calm = lands[id];
  show('sail'); ui.sail(id === 'main' ? 'Across the strait to Caldmere' : 'Home to Aurel Isle', WORDS[Math.floor(Math.random() * WORDS.length)]); audio.splash();
  try { await prepare(id); } catch (e) { console.error(e); ui.toast('The sea is too rough. Try again in a while.'); return resume(); }
  await new Promise(f => setTimeout(f, Math.max(0, (calm ? 1800 : 2600) - performance.now() + began)));
  moor(id); place(at); fade = 0; store(); resume();
}
function title() {
  const s = read(), free = [0, 1, 2].find(i => !read(i)), any = [0, 1, 2].some(i => read(i)), items = [], shelf = () => screens.open('saves', { fromTitle: true, pick: slot, back: title });
  if (s) items.push({ label: 'Continue', act: () => start(s) });
  items.push({ label: any ? 'New journey' : 'Begin the journey', act: () => { if (free == null) { ui.toast('All three journeys are in use. Delete one to begin again.'); shelf(); } else { slot = free; start(null); } } });
  if (any) items.push({ label: 'Journeys', act: shelf });
  items.push({ label: 'Meet the cast', act: () => openCharacter('title') }, { label: 'Settings', act: () => openSettings('title') });
  ui.list('#title-menu', items);
  moor('isle'); save = { found: [], open: [], done: false }; combat.restart(); setOut(); hero = figures.liora; hour = 8.2; from = 'title'; place(START); show('title');
}
function setOut(s = {}) { journey = new Journey(s, () => ({ lights: save.found.length, friends: ['Ember', 'Tide', 'Bloom'].filter(k => combat.roster.some(m => CAST[m.id].element === k)).length, done: save.done })); things.restart(journey); combat.muster(); havens(); called(); goal = null; ui.queue.length = 0; for (const id in QUESTS) if (QUESTS[id].reward.join && journey.isDone(id)) combat.join(QUESTS[id].reward.join); }
const called = () => { FOLK.ferry.name = journey.isDone('name') || journey.quests.name?.step > 3 ? 'Aurel' : 'The Ferrywoman'; };
function start(s) {
  if (s?.land === 'main' && !lands.main) { show('sail'); ui.sail('Back to Caldmere', 'The ferry is still at sea\u2026'); prepare('main').then(() => start(s), e => { console.error(e); start({ ...s, land: 'isle', x: START.x, z: START.z, yaw: START.yaw }); }); return; }
  moor(s?.land || 'isle');
  save = s || { found: [], open: [], done: false, x: START.x, z: START.z, yaw: START.yaw, hour: 8.2 };
  if (!save.journey) save.done = false; // journeys from before the town keep their lights and friends, and meet the story from its start
  if (world.inside(save.x, world.height(save.x, save.z) + 0.9, save.z, 0.35)) Object.assign(save, { x: world.start.x, z: world.start.z }); // the town may stand where they stood
  combat.restart(save.fight); setOut(save.journey); hero = figures[combat.me.id]; down = 0; talk = null; hour = save.hour; from = 'play'; place(save); region = ''; fade = 0;
  show('play'); store(); input.capture();
}
const resume = () => { show('play'); input.capture(); };
function openMenu() {
  store(); ui.menuPortrait(combat.me.id); $('#menu-status').textContent = `Level ${combat.level}, ${journey.coins} glims. ${save.found.length} of ${LIGHTS} lights, ${journey.chests.length} of ${lands.isle.world.chests.length + COAST_CHESTS.length} chests`;
  ui.list('#menu-list', [{ label: 'Return to the world', icon: 'back', act: resume }, { label: 'Characters', icon: 'character', act: () => openCharacter('menu') }, { label: 'Party', icon: 'party', act: () => screens.open('party', { pick: combat.me.id, back: openMenu }) }, { label: 'Quests', icon: 'quests', act: () => screens.open('quests', { pick: journey.tracked, back: openMenu }) }, { label: 'Bag', icon: 'bag', act: () => screens.open('bag', { back: openMenu }) }, { label: 'Map', icon: 'map', act: () => openMap() }, { label: 'Handbook', icon: 'guide', act: () => screens.open('guide', { back: openMenu }) }, { label: 'Journeys', icon: 'saves', act: () => { store(); screens.open('saves', { pick: slot, back: openMenu }); } }, { label: 'Settings', icon: 'settings', act: () => openSettings('menu') }, { label: 'Title screen', icon: 'title', act: () => { store(); title(); } }]);
  show('menu');
}
function openCharacter(back) {
  from = back; studio.yaw = 0.35; studio.want = 0; tab = 0; shown = back === 'title' ? 'liora' : combat.me.id;
  const pick = (id, i, quiet) => { if (id !== shown) { studio.yaw = 0.35; figures[id].actor.sim = null; } shown = id; tab = i; if (!quiet) audio.tick(); ui.character(id, i, combat, pick); };
  pick(shown, 0, true); figures[shown].actor.sim = null; show('character');
}
function openMap(id = world.id) {
  if (!lands[id]) { show('sail'); ui.sail('Unrolling the chart', 'It has been folded by someone in a hurry.'); prepare(id).then(() => openMap(id), () => { ui.toast('That chart cannot be read right now.'); openMap(); }); return; }
  const L = lands[id], here = id === world.id; from = 'play';
  ui.openMap({ map: L.map, world: L.world, lands: sails() ? [['isle', 'Aurel Isle'], ['main', 'Caldmere']].map(([k, label]) => ({ label, on: k === id, act: () => { audio.tick(); openMap(k); } })) : [], player: here ? player : null, found: save.found, stones: L.world.waystones, lights: L.world.lights, open: save.open, travel: w => travel(w, id), friends: here ? friends() : [], camps: here ? combat.camps : [], folk: here ? signs() : [], goals: !here ? [] : journey.active().map(id => ({ ...things.goal(id, player, friends(), astray()), name: QUESTS[id].name, text: journey.step(id).text, on: id === journey.tracked })).filter(g => g.x != null) }); show('map'); }
const astray = () => world.lights.filter(l => !save.found.includes(l.id));
const company = () => friends().filter(f => f.quest).map(f => ({ id: f.id, x: f.x, y: world.floor(f.x, f.z, 999), z: f.z, f: CAST[f.id] }));
const signs = () => [...things.people, ...company()].map(o => { const m = things.mark(o.id); return m && { x: o.x, z: o.z, name: o.f.name, ...m }; }).filter(Boolean);
function openSettings(back) { from = back; ui.settings(settingsRows(settings, apply)); show('settings'); }
function travel(w, id = world.id) { if (combat.danger > 0) { ui.toast('Not while enemies are near.'); audio.tick(); return resume(); } combat.heal(); if (id !== world.id) return voyage(id, { x: w.x + 1.9, z: w.z + 1.4, yaw: START.yaw }); place({ x: w.x + 1.9, z: w.z + 1.4, yaw: START.yaw }); fade = 0; audio.wings(); store(); resume(); }
function close() {
  audio.tick();
  if (state === 'book') screens.now.back(); else if (state === 'confirm' || from === 'title') title(); else if (from === 'menu') openMenu(); else resume();
}

function apply() {
  audio.setVolumes(settings.music / 10, settings.effects / 10); for (const g of Object.values(figures)) g.actor.flex = g.actor.soft.length ? settings.body : 0;
  if (r) resize();
}
const quality = () => QUALITY[settings.quality < 0 ? auto : settings.quality];
function resize() {
  const q = quality(), k = Math.min(q.scale, q.scale < 1 ? q.scale : devicePixelRatio || 1), w = Math.max(1, Math.round(innerWidth * k)), h = Math.max(1, Math.round(innerHeight * k));
  r.resize(w, h, q.samples, q.shadow);
  const d = Math.min(2, devicePixelRatio || 1); for (const id of ['#intro', '#overlay']) { const c = $(id); c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d); }
}

const screens = new Screens({
  ui, show, tick: () => audio.tick(), refuse: text => { ui.toast(text); audio.tick(); }, get combat() { return combat; }, get journey() { return journey; },
  act: {
    map: () => openMap(), ate: () => audio.chime(3), gathered: () => { audio.swap(); for (const e of combat.events.splice(0)) if (e.type === 'swap') { hero = figures[combat.me.id]; hero.actor.sim = null; } }, paid: () => { audio.coin(); quiet(); }, cooked: (id, n) => { audio.chime(5); ui.toast(`${ITEMS[id].name} \u00d7 ${n}`); quiet(); }, forged: () => { audio.clang(0.8); audio.fanfare(); },
    peek: i => read(i ?? 0), slot: () => slot, load: i => { slot = i; start(read(i)); }, begin: i => { slot = i; start(null); },
    remove: i => { ui.ask(`Delete journey ${i + 1}?`, 'Everything found on this journey will be gone for good.', [{ label: 'Keep it', act: () => { from = 'title'; screens.open('saves', { fromTitle: true, pick: i, back: title }); } }, { label: 'Delete', act: () => { localStorage.removeItem(keyOf(i)); from = 'title'; screens.open('saves', { fromTitle: true, pick: i, back: title }); } }]); state = 'confirm'; },
    copy: i => { const put = () => { store(); try { localStorage.setItem(keyOf(i), JSON.stringify(save)); } catch { ui.toast('There is no room to save.'); } audio.chime(2); screens.open('saves', { pick: i, back: openMenu }); }; if (!read(i)) return put(); ui.ask(`Replace journey ${i + 1}?`, 'What was saved there will be gone for good.', [{ label: 'Keep it', act: () => screens.open('saves', { pick: i, back: openMenu }) }, { label: 'Replace', act: put }]); state = 'confirm'; },
  },
});
// Inside a screen the bag speaks for itself; everything else waits until one is back in the world
function quiet() { journey.events = journey.events.filter(e => e.type !== 'gain'); }

// Returns true when the key was used
function key(code, pad = false) {
  if (code === 'KeyB') { settings.music = settings.music ? 0 : 6; saveSettings(settings); apply(); return true; }
  if (code === 'KeyN') { audio.setMuted(!audio.muted); return true; }
  if (state === 'gate') return false; if (state === 'sail') return true;
  if (state === 'intro') { if (['Space', 'Enter', 'Escape'].includes(code)) endIntro(); return true; }
  if (state === 'play') {
    if (pad && code.startsWith('Arrow')) code = { ArrowUp: 'Digit1', ArrowRight: 'Digit2', ArrowDown: 'Digit3', ArrowLeft: 'Digit4' }[code];
    if (down > 0 && code !== 'Escape') return true;
    if (code === 'Space') jump = true;
    if (code === 'Attack') combat.press();
    if (code === 'KeyE' && !combat.skill(player) && combat.me.skill > 0) audio.tick();
    if (code === 'KeyQ' && !combat.burst(player) && combat.me.energy < combat.who.energy) audio.tick();
    if (code.startsWith('Shift')) { const m = heading(); combat.dodge(player, m.x, m.z); }
    if (/^Digit[1-4]$/.test(code)) combat.swap(code[5] - 1, player);
    if (code === 'KeyX' || code === 'Back') drop = true;
    if (code === 'KeyF') interact();
    if (code === 'Escape') openMenu();
    if (code === 'KeyC') openCharacter('play');
    if (code === 'KeyM') openMap();
    if (code === 'KeyJ') screens.open('quests', { pick: journey.tracked, back: resume });
    if (code === 'KeyI') screens.open('bag', { back: resume });
    if (code === 'KeyP') screens.open('party', { pick: combat.me.id, back: resume });
    if (code === 'KeyV') { const a = journey.active(); journey.tracked = a[(a.indexOf(journey.tracked) + 1) % a.length] || null; seek = 0; audio.tick(); }
    return ['KeyC', 'KeyM', 'KeyF', 'KeyE', 'KeyQ', 'KeyJ', 'KeyI', 'KeyP', 'KeyV'].includes(code);
  }
  if (state === 'talk') {
    if (ui.choosing) {
      const all = [...document.querySelectorAll('#choices button')];
      if (code === 'ArrowDown' || code === 'ArrowUp') ui.focus('choices', code === 'ArrowDown' ? 1 : -1); else if (/^Digit/.test(code)) all[code[5] - 1]?.click(); else if (code === 'Escape' || code === 'Back') all.at(-1).click(); else if (['KeyF', 'Space', 'Enter'].includes(code)) (all.find(b => b === document.activeElement) || all[0]).click();
    } else if (['KeyF', 'Space', 'Enter', 'Attack', 'Escape', 'Back'].includes(code)) speak();
    return true;
  }
  if (code === 'ArrowDown' || code === 'ArrowUp') { ui.focus(state, code === 'ArrowDown' ? 1 : -1); return true; }
  if (code === 'Space') { document.activeElement?.click?.(); return true; }
  if (code === 'Escape' || code === 'Back' || (state === 'map' && code === 'KeyM') || (state === 'character' && code === 'KeyC') || (state === 'book' && ((code === 'KeyJ' && screens.now.name === 'quests') || (code === 'KeyI' && screens.now.name === 'bag') || (code === 'KeyP' && screens.now.name === 'party')))) {
    if (state === 'menu') resume(); else if (state !== 'title') close();
    return true;
  }
  return false;
}
const input = new Input({ view: $('#view'), key, lift: code => { if (code === 'Attack' && state === 'play') combat.release(); }, gesture: () => audio.unlock(), playing: () => state === 'play' });
// Leaving pointer lock with Esc does not send a key press
document.addEventListener('pointerlockchange', () => { const freed = input.freed; input.freed = false; if (!input.captured() && state === 'play') { if (freed) input.capture(); else openMenu(); } else if (!['play', 'talk', 'sail'].includes(state)) input.free(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') openMenu(); audio.sleep(document.hidden); });
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', close);
$('#talk-next').addEventListener('click', e => { e.stopPropagation(); if (state === 'talk' && !ui.choosing) speak(); });
$('#view').addEventListener('click', () => { if (state === 'talk' && !ui.choosing) speak(); });
$('#map-button').addEventListener('click', () => openMap());
$('#character').addEventListener('pointermove', e => { if (e.buttons && !e.target.closest('article, button')) studio.yaw += e.movementX * 0.009; });
$('#character').addEventListener('wheel', e => { if (!e.target.closest('article')) studio.want = clamp(studio.want - Math.sign(e.deltaY) * 0.2); }, { passive: true });
addEventListener('resize', () => r && resize());

// ---------- Playing ----------

function interact() { if (prompt) prompt.act(); }
function look() {
  prompt = null;
  for (const w of world.waystones) if (!save.open.includes(w.id) && Math.hypot(player.x - w.x, player.z - w.z) < 2.6 && Math.abs(player.y - w.y) < 3) {
    prompt = { text: 'Touch the waystone', act: () => { save.open.push(w.id); burst([w.x, w.y + 2.4, w.z], 40); audio.chime(5); ui.banner('Waystone awakened', w.name); ui.toast('You can now travel here from the map.'); store(); } };
  }
  for (const f of friends()) if (Math.hypot(player.x - f.x, player.z - f.z) < 2.6 && combat.danger <= 0) prompt = { text: `Talk to ${f.name}`, act: () => meet(f) };
  const s = world.shrine;
  if (s && !save.done && journey.step('lights')?.shrine && Math.hypot(player.x - s.x, player.z - s.z) < 4.8) {
    prompt = { text: 'Give the lights back', act: () => { save.done = true; for (let k = 0; k < 4; k++) burst([s.x, s.y + k * 1.4, s.z], 50); audio.fanfare(); ui.banner('The Twelve Lights', 'The first wind wakes'); journey.check(); store(); } };
  }
  if (!prompt && combat.danger <= 0) { const t = things.within(player); if (t) prompt = { text: t.text, act: () => USE[t.kind](t.ref) }; }
}
// What happens to the things one can touch
const stoop = () => { gesture = { name: 'stoop', t: 0, dur: 0.75 }; };
const USE = {
  folk: o => greet(o),
  chest(c) { if (things.guarded(c)) { ui.toast('Someone is still guarding this.'); audio.tick(); return; } const r = journey.open(c); if (!r) return; stoop(); burst([c.x, c.y + 0.6, c.z], c.tier > 1 ? 60 : 30); audio.chime(c.tier > 1 ? 7 : 2); store(); },
  herb(h) { if (journey.pick(h)) { stoop(); burst([h.x, h.y + 0.3, h.z], 8); if (h.kind === 'ore') audio.clang(1.3); else audio.footstep(); } },
  lamp(l) { journey.find('lamps', l.id); burst([l.x, world.height(l.x, l.z) + 2.9, l.z], 24); audio.chime(journey.lamps.length); store(); },
  hen(h) { journey.find('hens', h.id); stoop(); things.pen(h); audio.cluck(); store(); },
  gear(g) { journey.find('gears', g.id); stoop(); burst([g.x, g.y + 0.5, g.z], 24); audio.clang(0.9); store(); },
  letter(l) { journey.find('letters', l.id); stoop(); burst([l.x, l.y, l.z], 20); audio.chime(4); store(); },
  stone(s) { converse({ who: { name: s.title }, at: s, tall: 1.2, lines: s.text, end: () => { if (journey.find('stones', s.id)) { audio.chime(1); ui.toast('Kept in your handbook.'); } } }); },
  tablet(s) { converse({ who: { name: s.title }, at: s, tall: 1.2, lines: s.text, end: () => { if (journey.find('tablets', s.id)) { audio.chime(1); ui.toast('Kept in your handbook.'); } } }); },
  brazier(b) { journey.find('braziers', b.id); burst([b.x, b.y + 1.6, b.z], 50); audio.cast('Ember'); audio.chime(journey.braziers.length * 2); store(); },
  spire(s) { journey.find('spires', s.id); stoop(); fx.spark([s.x, s.y + 5, s.z], 40, GLOW.Storm, 7); audio.clang(0.6); audio.zap(); store(); },
  shard(s) { journey.find('shards', s.id); stoop(); burst([s.x, s.y + 0.4, s.z], 24); audio.chime(5); store(); },
  door(d) {
    const say = (label, right) => ({ label, act: () => {
      if (!right) { audio.toll(); fx.jolt(0.12); ui.toast(`"${label}." The dark swallows it. That name belongs to somewhere else.`); return; }
      for (let k = 0; k < 5; k++) { burst([d.x, world.height(d.x, d.z) + 1 + k * 1.3, d.z], 50); fx.arc(1, [d.x, world.height(d.x, d.z) + 0.1, d.z], 6 + k * 4, 1 + k * 0.25, [1.5, 1.2, 0.6], { delay: k * 0.2 }); }
      audio.fanfare(); ui.banner('Aurel', 'A name comes home'); journey.find('words', 0); store();
    } });
    converse({ who: { name: 'The door in the north' }, at: d, tall: 2, lines: ['It stands open by the width of a hand. There is no wind in the gap, and no sound.', ['liora', 'She went out for one hour. You took her name for it.'], 'Something behind the door holds its breath. A word is missing. It has the shape of someone.'], choices: [say('Windrest'), say('Vesper'), say('Aurel', true), say('Weathervale')] });
  },
  bench() { converse({ who: { name: 'A bench' }, lines: ['The wood is warm. How long will you sit?'], choices: [['Until morning', 7], ['Until noon', 12], ['Until evening', 18.2], ['Until night', 22]].map(([label, h]) => ({ label, act: () => rest(h) })).concat({ label: 'Get up again', act: () => {} }) }); },
  pot() { screens.open('cook', { back: resume }); },
  board(b) {
    const by = world.id === 'isle' ? 'board' : 'coastboard', d = journey.business(by);
    if (d) converse({ who: { name: 'Notice board' }, at: b, tall: 1.4, lines: [`"${QUESTS[d.id].text}"`], choices: [{ label: 'Take the notice', act: () => journey.begin(d.id) }, { label: 'Leave it', act: () => {} }] });
    else converse({ who: { name: 'Notice board' }, at: b, tall: 1.4, lines: [journey.active().some(id => QUESTS[id].giver === by) ? 'The notice you took has left a paler square on the wood.' : world.id === 'isle' ? '"For sale: one kite. Reason: see sky." There is nothing here for you today.' : '"Lost: one season. Answers to autumn." There is nothing here for you today.'] });
  },
};
function rest(h) { const d = ((h - hour) % 24 + 24) % 24 || 24; hour = h; journey.clock += d; combat.heal(); fade = 0; ui.toast('You feel rested. The party is healthy again.'); store(); }
// at: who or what is spoken to; choices: { label, act } offered after the last line
function converse(t) {
  talk = { line: -1, tall: 1.35, since: time, ...t }; prompt = null;
  if (t.at) player.yaw = Math.atan2(t.at.x - player.x, t.at.z - player.z);
  player.vx = player.vz = player.speed = 0; show('talk'); speak();
}
function greet(o) {
  const { id, f } = o, b = journey.business(id), bye = { label: 'Goodbye', act: () => {} }, service = {
    shop: { label: 'Show me what you have', act: () => screens.open('shop', { title: { pell: "Pell's Provisions" }[id] || 'Rope, Lamps and Provisions', back: resume }) }, smith: (id === 'sela' || journey.isDone('forge')) && { label: 'Improve a weapon', act: () => screens.open('smith', { title: id === 'sela' ? "Sela's Workshop" : "Tamsin's Forge", back: resume }) }, ferry: sails() && { label: world.id === 'isle' ? 'Sail to Caldmere' : 'Sail home to Aurel Isle', act: () => voyage(world.id === 'isle' ? 'main' : 'isle') }, inn: { label: 'A room until morning', act: () => rest(7) },
  }[f.service];
  if (b?.id === 'crossing' && f.service === 'ferry') return converse({ who: f, id, at: o, lines: b.lines, choices: [{ label: 'Come aboard', act: () => { journey.heard(b.id); voyage('main'); } }, { label: 'Not yet', act: () => journey.heard(b.id) }] });
  if (b?.kind === 'step') return converse({ who: f, id, at: o, lines: b.lines, end: () => journey.heard(b.id) });
  if (b) return converse({ who: f, id, at: o, lines: b.lines, choices: [{ label: 'I will do it', act: () => { journey.begin(b.id); if (b.id === 'hens') things.loose(); store(); } }, ...(service ? [service] : []), { label: 'Not now', act: () => {} }] });
  const told = journey.isDone('name'), list = f.chat[f.land === 'main' ? +told : told && f.chat[2] ? 2 : +save.done]; o.said = (o.said ?? -1) + 1;
  converse({ who: f, id, at: o, lines: [list[o.said % list.length]], choices: service ? [service, bye] : null });
}
// Some join at once, others ask for something first
function meet(f) {
  const who = CAST[f.id], t = { who, id: f.id, at: f }; if (!f.quest) return converse({ ...t, lines: f.lines, end: () => welcome(f.id) });
  const b = journey.business(f.id);
  if (b?.kind === 'step') return converse({ ...t, lines: b.lines, end: () => journey.heard(b.id) });
  if (b) return converse({ ...t, lines: b.lines, choices: [{ label: 'I will do it', act: () => { journey.begin(b.id); store(); } }, { label: 'Not now', act: () => {} }] });
  converse({ ...t, lines: ['Not yet. ' + journey.step(f.quest).text + '.'] });
}
function welcome(id) {
  combat.join(id); const k = combat.party.findIndex(m => m.id === id) + 1; ui.banner('New companion', CAST[id].name); ui.toast(k ? `Press ${k} to play as ${CAST[id].name}.` : `Your party is full. Press P to choose who travels with you.`); audio.fanfare();
  burst([CAST[id].meet.x, player.y + 1, CAST[id].meet.z], 40); journey.check(); store();
}
function news() { // what changed in quests and bag
  for (const e of journey.events.splice(0)) {
    if (e.type === 'gain') { ui.gain(e.id, e.n); if (e.id === 'coins') audio.coin(); }
    if (e.type === 'xp') combat.gain(e.n);
    if (e.type === 'join') welcome(e.id);
    if (e.type === 'learn') ui.toast(`You can now cook: ${ITEMS[e.id].name}.`);
    if (e.type === 'quest') { seek = 0; things.gather(); called(); if (e.what === 'new') { ui.banner(QUESTS[e.id].main ? 'New chapter' : 'New quest', QUESTS[e.id].name); audio.chime(-3); } if (e.what === 'step') audio.chime(1); if (e.what === 'done') { ui.banner('Quest complete', QUESTS[e.id].name); audio.fanfare(); } }
  }
}
function speak() {
  const line = talk.lines[++talk.line], t = talk, last = talk.line >= talk.lines.length - 1;
  audio.tick(); talk.since = time;
  if (line) {
    talk.mine = Array.isArray(line); ui.talk(talk.mine ? CAST[line[0]] : talk.who, talk.mine ? line[1] : line);
    if (last && talk.choices) { ui.choices(talk.choices.map(c => ({ label: c.label, act: () => leave(t, c.act) }))); input.free(); }
    return;
  }
  leave(t, t.end);
}
function leave(t, act) { audio.tick(); if (talk !== t) return; talk = null; act?.(); news(); store(); if (state === 'talk') resume(); }
function burst(p, n) { for (let k = 0; k < n; k++) { const a = Math.random() * 6.28, u = Math.random() * 2 - 0.5, q = 0.8 + Math.random() * 2.4; sparks.push({ p: [...p], v: [Math.sin(a) * q, u * 2.2, Math.cos(a) * q], t: 0, life: 0.7 + Math.random() * 0.9 }); } }

// Where the stick or keys point, in the world
function heading() {
  const [mx, my] = input.move(), a = player.mode === 'climb' ? player.yaw : cam.yaw; // on a wall up is up, whatever way the camera looks
  return { x: Math.sin(a) * -my - Math.cos(a) * mx, z: Math.cos(a) * -my + Math.sin(a) * mx };
}
function told(e) { // something happened in the fight
  if (e.id && CAST[e.id]) e = { x: player.x, y: player.y, z: player.z, el: CAST[e.id].element, ...e };
  fx.on(e, audio);
  if (e.type === 'swap') { hero = figures[combat.me.id]; hero.actor.sim = null; hero.glow = 1; }
  if (e.type === 'burst') ui.banner(CAST[e.id].name, CAST[e.id].burst.name, true);
  if (e.type === 'refuse') ui.toast(e.text);
  if (e.type === 'fall') ui.toast(`${CAST[e.id].name} has fallen. A waystone will bring her back.`);
  if (e.type === 'level') { ui.banner('Level up', `Level ${e.level}`); audio.fanfare(); burst([player.x, player.y + 1, player.z], 60); store(); }
  if (e.type === 'die') { journey.slain(e.kind); if (KINDS[e.kind].boss) { ui.banner('Defeated', KINDS[e.kind].name); audio.fanfare(); store(); } }
  if (e.type === 'mark') wakeSeal(world.seals[e.id], e.el);
  if (e.type === 'clear') { ui.toast('This place is quiet again.'); store(); }
  if (e.type === 'wiped') { down = 2.6; ui.banner('The wind goes still', 'Rest a while'); }
}
function wakeSeal(s, el) {
  if (journey.seals.includes(s.id)) return;
  if (journey.step('voices')?.seals && s.el === el) { journey.find('seals', s.id); combat.marks = combat.marks.filter(m => m.id !== s.id); burst([s.x, s.y + 1.6, s.z], 50); audio.cast(el); audio.chime(s.id * 2); store(); return; }
  if (time - hummed < 2.5) return; hummed = time;
  ui.toast(!journey.step('voices')?.seals ? 'The stone hums. Someone who reads old stones may know more.' : `This stone wants ${s.el}. Use the skill of someone who carries it.`); audio.chime(-9);
}
function wake() { // back on her feet at the nearest waystone
  const near = world.waystones.filter(w => save.open.includes(w.id)).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
  combat.heal(); combat.act = null; combat.shots = []; combat.zones = []; combat.danger = 0; place(near ? { x: near.x + 1.9, z: near.z + 1.4, yaw: START.yaw } : world.start); fade = 0; store();
}

function play(dt) {
  if (down > 0) { down -= dt; if (down <= 0) wake(); }
  if (fx.stop > 0) { fx.stop -= dt; dt *= 0.05; } // a blow that lands is felt
  const move = down > 0 ? { x: 0, z: 0 } : heading(), look3 = norm(sub(cam.look || cam.at, cam.eye)), from3 = [player.x, player.y + 1.4, player.z];
  const how = down > 0 ? { lock: true, act: { name: 'raise', t: 0.2 } } : combat.control(dt, player, move, norm(sub(add(cam.eye, look3, 30), from3)));
  how.act &&= { ...how.act, pitch: how.act.name === 'aim' ? Math.asin(look3[1]) : 0 };
  if (jump && combat.act) { if (combat.act.t < combat.act.open || combat.act.burst) jump = false; else combat.act = null; }
  if (gesture) { gesture.t += dt; if (gesture.t > gesture.dur || how.act || player.mode !== 'ground') gesture = null; else { how.act = { name: gesture.name, t: gesture.t / gesture.dur }; how.lock = true; } }
  acting = how;
  const steps = Math.max(1, Math.ceil(dt * 90)), go = how.lock ? { x: 0, z: 0 } : move;
  for (let k = 0; k < steps; k++) {
    player.step(dt / steps, { ...go, jump: jump && !k, drop: drop && !k, sprint: input.sprint() && !how.walk, walk: how.walk || input.held('ControlLeft', 'KeyZ'), face: how.face }, world);
    for (const e of player.events) {
      if (e === 'glide') audio.wings(); if (e === 'jump' || e === 'leap' || e === 'fold') audio.whoosh(); if (e === 'splash') { audio.splash(); } if (e === 'land') audio.footstep(player.y < 0); if (e === 'grab') audio.footstep();
    }
  }
  combat.update(dt, player);
  for (const e of combat.events.splice(0)) told(e);
  for (const f of friends()) { const dx = player.x - f.x, dz = player.z - f.z, d = Math.hypot(dx, dz); if (d < 0.6 && d > 1e-3) { player.x += dx / d * (0.6 - d); player.z += dz / d * (0.6 - d); } }
  if (combat.roster.some(m => m.hp < m.max) && combat.danger <= 0 && world.waystones.some(w => save.open.includes(w.id) && Math.hypot(player.x - w.x, player.z - w.z) < 3.2)) { combat.heal(); audio.chime(3); burst([player.x, player.y + 1, player.z], 30); ui.toast('The waystone restores your party.'); }
  for (const e of things.update(dt, player)) { if (e.type === 'cluck') audio.cluck(); if (e.type === 'lead') { audio.chime(e.i * 2); burst([e.x, e.y, e.z], 14); } if (e.type === 'home') { audio.fanfare(); burst([e.x, e.y, e.z], 50); ui.toast('The wisp is home. It has left you something.'); store(); } }
  const letter = things.caught(player); if (letter) USE.letter(letter);
  journey.arrive(player.x, player.z, player.y, world.id); news();
  if ((seek -= dt) <= 0) { seek = 0.3; goal = journey.tracked && things.goal(journey.tracked, player, friends(), astray()); marks = signs(); }
  audio.fight = lerp(audio.fight, combat.danger > 0 ? 1 : 0, ease(1.5, dt)); audio.boss = lerp(audio.boss, combat.boss && combat.danger > 0 ? 1 : 0, ease(1.2, dt));
  jump = drop = false;
  hour = (hour + dt * HOURS_PER_SECOND) % 24; journey.clock += dt * HOURS_PER_SECOND;

  for (const l of world.lights) if (!save.found.includes(l.id) && Math.hypot(l.x - player.x, l.y - player.y - 0.9, l.z - player.z) < 1.5) {
    save.found.push(l.id); burst([l.x, l.y, l.z], 36); audio.chime(save.found.length % 7);
    ui.toast(save.found.length < LIGHTS ? `Light found: ${save.found.length} of ${LIGHTS}` : 'All twelve lights are with you.');
    journey.check(); store();
  }
  look();
  const here = world.region(player.x, player.z);
  if (here !== region) { if (here !== world.name && here !== world.shoreName) ui.banner(world.name, here); region = here; }
  if (combat.ward && Math.random() < dt * 20) fx.spark([player.x, player.y + 0.9, player.z], 1, GLOW.Ember, 1.6, { life: 0.5, size: 0.08 });
  if (time - stored > 12) store();

  const half = Math.floor(hero.actor.phase * 2);
  if (player.mode === 'ground' && player.speed > 0.6 && half !== stepped && !acting.act) audio.footstep(player.y < 0.02);
  stepped = half;
}

function camera(dt) {
  const [lx, ly] = input.takeLook(), z = input.takeZoom(), k = settings.look * 0.00048 * (cam.aim > 0.5 ? 0.55 : 1);
  if (state === 'play') {
    cam.yaw = wrapAngle(cam.yaw - lx * k); cam.pitch = clamp(cam.pitch - ly * k * (settings.invert ? -1 : 1), -1.25, 0.85);
    if (lx || ly) looked = time;
    cam.want = clamp(cam.want + z * 0.45, 1.5, 8.5);
    // Drifts in behind her when nobody touches the camera
    if (time - looked > 2.2 && combat.danger <= 0 && player.speed > 3 && player.mode !== 'climb') cam.yaw = wrapAngle(cam.yaw + wrapAngle(player.yaw - cam.yaw) * dt * 0.55);
  }
  if (state === 'talk' && talk.at) { // both of them, seen from the side; the camera favours whoever speaks
    const f = talk.at, h = talk.id && FOLK[talk.id]?.height ? 1.42 * (FOLK[talk.id].height < 0.8 ? 0.8 : FOLK[talk.id].height) - 0.05 : talk.tall, a = [player.x, player.y + 1.35, player.z], b = [f.x, (f.y ?? world.height(f.x, f.z)) + h, f.z], d = norm([b[0] - a[0], 0, b[2] - a[2]]), side = [d[2], 0, -d[0]], q = ease(4, dt);
    const k = talk.mine ? -1 : 1, at = mix(a, b, talk.mine ? 0.12 : 0.88);
    const spots = [1.05, -1.05, 0.7, -0.7].flatMap(s => [1.75, 1.25].map(far => { const e = add(add(at, d, -far * k), side, s); e[1] = Math.max(at[1] + 0.12, world.height(e[0], e[2]) + 0.3); return e; }));
    const eye = spots.find(e => { for (let i = 1; i <= 8; i++) if (world.inside(...mix(at, e, i / 8), i > 1 ? 0.18 : 0.02)) return false; return true; }) || spots[0];
    cam.at = mix(cam.at, at, q); cam.eye = mix(cam.eye, eye, q); return;
  }
  if (state === 'talk') return;
  if (state === 'title' || (from === 'title' && state !== 'play' && state !== 'menu')) {
    const a = START.yaw + 0.42 + Math.sin(time * 0.09) * 0.16, d = [Math.sin(a), 0, Math.cos(a)], side = [d[2], 0, -d[0]];
    cam.at = add([player.x, player.y + 1.18, player.z], side, -0.62); cam.eye = add(add(cam.at, d, 2.15), [0, 1, 0], 0.02 + Math.sin(time * 0.13) * 0.06);
    return;
  }
  const base = [player.x, player.y + (player.mode === 'swim' ? 1.5 : CHEST), player.z], k2 = snap ? 1 : ease(player.mode === 'ground' ? 16 : 12, dt);
  cam.at = [lerp(cam.at[0], base[0], snap ? 1 : ease(24, dt)), lerp(cam.at[1], base[1], k2), lerp(cam.at[2], base[2], snap ? 1 : ease(24, dt))];
  const want = cam.want + (player.mode === 'glide' ? 1.6 : 0) + smooth(5, 7.6, player.speed) * 0.5, c = Math.cos(cam.pitch), back = [-Math.sin(cam.yaw) * c, -Math.sin(cam.pitch), -Math.cos(cam.yaw) * c];
  // Over the shoulder while aiming
  cam.aim = lerp(cam.aim, combat.aim > 0 ? 1 : 0, ease(12, dt));
  const right = [-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)], pivot = add(add(cam.at, right, 0.62 * cam.aim), [0, 1, 0], 0.22 * cam.aim), wide = lerp(want, 1.9, cam.aim);
  let free = wide;
  for (let d = 0.3; d <= wide; d += 0.15) { const p = add(pivot, back, d); if (Math.max(0, world.height(p[0], p[2])) + 0.22 > p[1] || world.inside(...p, 0.12)) { free = Math.max(0.55, d - 0.15); break; } }
  cam.dist = free < cam.dist ? lerp(cam.dist, free, snap ? 1 : ease(26, dt)) : lerp(cam.dist, free, snap ? 1 : ease(5, dt));
  cam.eye = add(pivot, back, cam.dist); cam.eye[1] = Math.max(cam.eye[1], Math.max(0, world.height(cam.eye[0], cam.eye[2])) + 0.16);
  cam.look = add(cam.eye, back, -5);
  // A burst is watched from the front
  cine = lerp(cine, combat.act?.burst && !combat.act.done ? 1 : 0, ease(combat.act?.burst ? 9 : 6, dt));
  if (cine > 0.01) {
    const q = smooth(0, 1, cine), d = [Math.sin(player.yaw), 0, Math.cos(player.yaw)], face = add(hero.actor.pos[0], [0, 1, 0], 0.42), eye = add(add(face, d, 2.3), [d[2], 0, -d[0]], 0.85); eye[1] = Math.max(face[1] - 0.25, world.height(eye[0], eye[2]) + 0.25);
    cam.eye = mix(cam.eye, eye, q); cam.look = mix(cam.look, face, q);
  }
  if (fx.shake > 0) cam.eye = add(cam.eye, [Math.sin(time * 71), Math.sin(time * 83 + 1), Math.sin(time * 67 + 2)], fx.shake * 0.55);
  snap = false;
}

// ---------- Drawing ----------

const CLEAR = [0, 0, 0, 0], still = { uExpr: 0, uLine: 1, uHeadUp: [0, 1, 0] };
function drawFigure(g, variant = '') {
  const a = g.actor, c = GLOW[g.who.element] || GLOW.Physical, fire = g === hero && combat.infused > 0 && g.id === combat.infusedBy && state !== 'character';
  r.use('actor', variant); r.set({ uBones: a.palette, uFace: g.face, uExpr: a.face, uCam: cam.eye, uLine: 1, uHeadUp: a.axes('head')[1], uGlow: [...c, g.glow * 0.8], uGone: 0 });
  r.draw(g.mesh);
  if (!g.weapon) return;
  r.set({ uBones: a.weapon, uGlow: fire ? [...GLOW[combat.infusedEl], 0.55 + 0.2 * Math.sin(time * 9)] : g.grow < 1 ? [...c, (1 - g.grow) * 0.9] : CLEAR });
  r.draw(g.weapon);
  if (a.nock && g.armed && a.pull > 0.4) { const [from, to] = a.nock, d = norm(sub(to, from)); r.set({ uBones: bone(new Float32Array(12), 0, add(from, d, 0.37), d, a.axes('chest')[0]), uGlow: combat.aim >= 1 ? [...c, 0.8] : CLEAR }); r.draw(made.weapon.Arrow.mesh); }
}
function beast(e) { let b = beasts.get(e); if (!b) beasts.set(e, b = new Beast(e.kind)); return b; }
// Enemies and what flies through the air
function drawFight(variant, near = 110) {
  const f = r.frame.uFwd || [0, 0, 1];
  r.use('actor', variant); r.set({ ...still, uCam: cam.eye, uFace: hero.face });
  for (const e of combat.enemies) {
    const b = beasts.get(e), d = sub([e.x, e.y + 1, e.z], cam.eye), l = Math.hypot(...d);
    if (!b?.pos || l > near || (e.state === 'dead' && e.t > 1.1) || (!variant && l > 6 && dot(d, f) < l * 0.3)) continue;
    r.set({ uBones: b.palette, uGlow: e.state === 'wind' && e.t > e.move.wind - 0.22 ? [2.4, 0.9, 0.5, 0.4] : e.frozen > 0 && e.flash < 0.5 ? [0.5, 1.05, 1.6, 0.6] : [1.6, 1.5, 1.4, e.flash * 0.75], uGone: e.state === 'dead' ? clamp(e.t * 1.05, 0.001, 1.2) : 0 }); r.draw(made.creature[e.kind].mesh);
  }
  r.set({ uGone: 0 });
  for (const s of combat.shots) if (s.kind === 'arrow' || s.kind === 'rock') { const v = [s.vx, s.vy, s.vz], p = [s.x, s.y, s.z]; r.set({ uBones: s.kind === 'arrow' ? bone(new Float32Array(12), 0, p, v, [0.3, 1, 0.2]) : bone(new Float32Array(12), 0, p, [Math.sin(s.life * 7), Math.cos(s.life * 7), 0.3], [0, 0.2, 1], 1.15), uGlow: s.kind === 'arrow' && s.el !== 'Physical' ? [...GLOW[s.el], 0.7] : CLEAR }); r.draw(made.weapon[s.kind === 'arrow' ? 'Arrow' : 'Rock'].mesh); }
}
const inWorld = () => [hero, ...friends().filter(f => Math.hypot(f.x - cam.eye[0], f.z - cam.eye[2]) < 70).map(f => figures[f.id]).filter(g => g.actor.weapon), ...around];
let around = []; // townspeople in view, with their distance in g.away
function drawProps(variant) { r.use('prop', variant); for (const m of [...scene.trees, ...scene.rocks, scene.ruins, scene.town, scene.sails, scene.crystals, ...Object.values(scene.pieces)]) if (m) r.draw(m); if (!variant) for (const m of scene.flowers) r.draw(m); }

function crystals() {
  const out = [], put = (x, y, z, s, turn, c) => out.push(x, y, z, s, turn, ...c);
  for (const w of world.waystones) put(w.x, w.y + 2.45 + Math.sin(time * 1.4) * 0.06, w.z, 1, time * 0.8, save.open.includes(w.id) ? [0.35, 1, 0.75] : [0.42, 0.5, 0.55]);
  const s = world.shrine; if (s) put(s.x, s.y + Math.sin(time) * 0.12, s.z, 1.7, time * 0.4, save.done ? [0.95, 0.85, 0.5] : [0.5, 0.75, 0.8]);
  for (const o of world.seals) { const on = journey.seals.includes(o.id), c = GLOW[o.el].map(v => v * 0.62); put(o.x, o.y + 1.75 + (on ? Math.sin(time * 1.6 + o.id) * 0.07 : -0.05), o.z, 0.85, on ? time * 0.9 : 0.4, on ? c : c.map(v => v * 0.16 + 0.12)); }
  r.fill(scene.crystals, out);
}
function litter() { // chests, plants, hens and lost things near the camera
  const out = {}, W = [1, 1, 1], put = (kind, x, y, z, s, turn, c = W) => { if (Math.hypot(x - cam.eye[0], z - cam.eye[2]) < 95) (out[kind] ||= []).push(x, y, z, s, turn, ...c); };
  for (const c of world.chests) if (things.visible(c)) { const tone = c.tier > 1 ? [1.0, 0.76, 0.3] : [0.72, 0.62, 0.5]; put('chest', c.x, c.y, c.z, 1, c.turn, tone); put(journey.chests.includes(c.id) ? 'open' : 'lid', c.x, c.y + 0.46, c.z, 1, c.turn, tone); }
  for (const h of world.herbs) if (journey.grown(h)) put(h.kind, h.x, h.y, h.z, h.scale, h.turn);
  for (const h of things.hens) { const walk = h.speed > 0.1; put('hen', h.x, h.y + (walk ? Math.abs(Math.sin(h.t * h.speed * 5)) * 0.03 : 0), h.z, 1.05, h.yaw + (walk ? Math.sin(h.t * h.speed * 5) * 0.12 : 0), [[0.98, 0.95, 0.88], [0.78, 0.45, 0.26], [0.95, 0.9, 0.82], [0.5, 0.38, 0.32], [0.86, 0.6, 0.36]][h.id]); }
  if (journey.step('mill')?.gears) for (const g of things.gears) if (!journey.gears.includes(g.id)) put('gear', g.x, g.y + 0.5 + Math.sin(time * 1.7 + g.id) * 0.06, g.z, 1, time + g.id);
  if (journey.step('glass')?.shards) for (const s of things.shards) if (!journey.shards.includes(s.id)) put('shard', s.x, s.y, s.z, 1.25, s.id * 2);
  if (journey.step('letters')?.letters) for (const l of things.letters) if (!journey.letters.includes(l.id)) put('letter', l.x, l.y + Math.sin(time * 1.4 + l.id) * 0.1, l.z, 1.3, time * 0.8 + l.id);
  for (const k in scene.pieces) r.fill(scene.pieces[k], out[k] || []);
}
// The eight nearest lamps shine on what is around them
function shine() {
  const isle = world.id === 'isle', pot = isle ? POT : COAST_POT, all = (isle ? TOWN_LAMPS : COAST_LAMPS).map(l => [l.x, 2.85, l.z, 1]);
  if (!isle) for (const id of journey.braziers) all.push([BRAZIERS[id].x, 2, BRAZIERS[id].z, 1.8 + Math.sin(time * 8 + id) * 0.15]);
  if (isle) for (const id of journey.lamps) all.push([LAMPS[id].x, 2.85, LAMPS[id].z, 1.2]);
  all.push([pot.x, 0.5, pot.z, 0.8 + Math.sin(time * 9) * 0.07]); if (isle && journey.isDone('forge')) all.push([FORGE.x, 1.3, FORGE.z, 1.1 + Math.sin(time * 11) * 0.1]);
  const near = all.map(l => [Math.hypot(l[0] - player.x, l[2] - player.z), l]).sort((a, b) => a[0] - b[0]).slice(0, 8);
  near.forEach(([d, [x, y, z, w]], i) => lit.set([x, world.height(x, z) + y, z, w * (1 - smooth(60, 80, d))], i * 4)); r.frame.uLamps = lit;
}
function glows(env, dt) {
  const out = [], put = (p, s, c, kind = 0) => out.push(...p, s, ...c, kind), pulse = Math.sin(time * 2.2) * 0.1 + 1;
  for (const l of world.lights) if (!save.found.includes(l.id)) {
    const p = [l.x + Math.sin(time * 0.9 + l.id) * 0.12, l.y + Math.sin(time * 1.6 + l.id) * 0.14, l.z], d = Math.hypot(...sub(p, cam.eye)), far = 1 + d * 0.012;
    put(p, 0.62 * pulse * far, [0.55, 1.5, 1.1]); put(p, 0.26 * far, [1.6, 1.7, 1.4]); put(p, 0.42 * ((time * 0.6 + l.id * 0.3) % 1) * far, [0.12, 0.3, 0.22], 1);
    put([p[0], p[1] + 9, p[2]], 9, scale([0.05, 0.17, 0.13], smooth(14, 60, d)), 2); // a faint beam to find it by
    for (let k = 0; k < 4; k++) { const a = time * 1.5 + k * 1.57; put(add(p, [Math.sin(a) * 0.42, Math.sin(a * 1.7 + k) * 0.2, Math.cos(a) * 0.42]), 0.07, [0.8, 1.3, 0.9]); }
  }
  for (const w of world.waystones) if (save.open.includes(w.id)) put([w.x, w.y + 2.45, w.z], 1.3, [0.08, 0.28, 0.2]);
  if (save.done && world.shrine) { const s = world.shrine; put([s.x, s.y + 20, s.z], 20, [0.3, 0.32, 0.18], 2); put([s.x, s.y, s.z], 3, [0.4, 0.4, 0.2]); }
  for (const u of world.updrafts) { const y0 = world.height(u.x, u.z); if (Math.hypot(u.x - cam.eye[0], u.z - cam.eye[2]) > 130) continue; for (let k = 0; k < 34; k++) { const h = (k * 0.618 + time * (0.13 + k % 5 * 0.02)) % 1, a = k * 2.4 + h * 5 + time * 0.3, q = u.r * (0.35 + 0.6 * ((k * 0.37) % 1)); put([u.x + Math.sin(a) * q, y0 + h * u.top, u.z + Math.cos(a) * q], 0.75, scale([0.22, 0.42, 0.36], Math.sin(h * Math.PI) * (0.6 + env.night * 0.3)), 2); } }
  for (const c of world.chests) if (!journey.chests.includes(c.id) && things.visible(c) && Math.hypot(c.x - cam.eye[0], c.z - cam.eye[2]) < 70) { const t = c.tier > 1 ? [0.5, 0.36, 0.12] : [0.16, 0.32, 0.26]; put([c.x, c.y + 0.5, c.z], 0.9, scale(t, 0.5 * pulse)); for (let k = 0; k < 3; k++) { const h = (time * 0.35 + k / 3 + c.id * 0.2) % 1; put([c.x + Math.sin(k * 2.1 + time) * 0.4, c.y + 0.2 + h * 1.2, c.z + Math.cos(k * 2.1 + time) * 0.4], 0.05, scale(t, 3 * (1 - h))); } }
  for (const h of world.herbs) if (journey.grown(h) && Math.hypot(h.x - cam.at[0], h.z - cam.at[2]) < 22) put([h.x + 0.1, h.y + 0.38 + 0.06 * Math.sin(time * 2 + h.turn), h.z], 0.1 * (0.6 + 0.4 * Math.sin(time * 2.4 + h.turn * 5)), [1.0, 1.1, 0.9]);
  for (const s of things.wisps) if (!s.done && Math.hypot(s.x - cam.eye[0], s.z - cam.eye[2]) < 80) { const q = [s.x + Math.sin(time * 2.1 + s.id) * 0.16, s.y + Math.sin(time * 3 + s.id) * 0.12, s.z]; put(q, 0.62, [0.3, 0.5, 1.1]); put(q, 0.24, [1.3, 1.5, 1.8]); for (let k = 0; k < 5; k++) { const a = time * 3 + k * 1.26; put(add(q, [Math.sin(a) * 0.28, Math.cos(a * 1.3) * 0.14 - 0.05 * k, Math.cos(a) * 0.28]), 0.07, [0.5, 0.8, 1.5]); } }
  if (journey.step('mill')?.gears) for (const g of things.gears) if (!journey.gears.includes(g.id)) { put([g.x, g.y + 0.5, g.z], 0.8, [0.42, 0.3, 0.1]); put([g.x, g.y + 5, g.z], 5, scale([0.16, 0.12, 0.05], smooth(8, 30, Math.hypot(g.x - cam.eye[0], g.z - cam.eye[2]))), 2); }
  if (journey.step('letters')?.letters) for (const l of things.letters) if (!journey.letters.includes(l.id)) { put([l.x, l.y, l.z], 0.8 * pulse, [0.4, 0.36, 0.26]); put([l.x, l.y + 5, l.z], 5, scale([0.14, 0.13, 0.1], smooth(10, 40, Math.hypot(l.x - cam.eye[0], l.z - cam.eye[2]))), 2); }
  for (const o of world.seals) if (journey.seals.includes(o.id)) put([o.x, o.y + 1.75, o.z], 1.1, scale(GLOW[o.el], 0.16));
  // Flames
  const flame = (x, y, z, n, s) => { if (Math.hypot(x - cam.eye[0], z - cam.eye[2]) < 60) { put([x, y + 0.1, z], 0.75 * s, [0.42, 0.17, 0.04]); for (let k = 0; k < n; k++) { const h = (time * (0.9 + k % 3 * 0.2) + k * 0.37) % 1; put([x + Math.sin(k * 2.4) * 0.24 * s * (1 - h * 0.6), y + h * 0.6 * s, z + Math.cos(k * 2.4) * 0.24 * s * (1 - h * 0.6)], 0.17 * s * (1 - h), [1.7, 0.75 * (1 - h * 0.6), 0.16]); } } };
  const isle = world.id === 'isle', pot = isle ? POT : COAST_POT; flame(pot.x, world.height(pot.x, pot.z) + 0.1, pot.z, 12, 0.8); if (!isle) coastGlows(put, flame); if (isle && journey.isDone('forge')) flame(FORGE.x, world.height(FORGE.x, FORGE.z) + 0.85, FORGE.z, 16, 1.1);
  if (isle) for (const id of journey.lamps) { const l = LAMPS[id]; put([l.x, world.height(l.x, l.z) + 2.85, l.z], 0.42, [1.5, 0.85, 0.32]); put([l.x, world.height(l.x, l.z) + 2.85, l.z], 1.5, scale([0.4, 0.22, 0.08], 0.35 + env.night)); }
  if (env.night > 0.05) for (const l of isle ? TOWN_LAMPS : COAST_LAMPS) put([l.x, world.height(l.x, l.z) + 2.85, l.z], 1.6, scale([0.42, 0.23, 0.08], env.night));
  // Pollen by day, fireflies by night, always around the camera
  snowfall(put, env);
  for (let k = 0; k < 90 * (1 - weather.snow); k++) {
    const R = 26, wrap = (v, c) => v + Math.round((c - v) / R) * R, x = wrap((k * 7.31) % R + Math.sin(time * 0.3 + k) * 1.4 + time * 0.25, cam.at[0]), z = wrap((k * 11.7) % R + Math.cos(time * 0.27 + k * 2) * 1.4, cam.at[2]), g = Math.max(0, world.height(x, z));
    const near = 1 - smooth(R * 0.35, R * 0.5, Math.max(Math.abs(x - cam.at[0]), Math.abs(z - cam.at[2]))), blink = 0.5 + 0.5 * Math.sin(time * 2 + k * 1.9);
    put([x, g + 0.4 + (k * 0.37 % 1) * 2.4 + Math.sin(time * 0.6 + k) * 0.3, z], lerp(0.022, 0.09, env.night), scale(env.night > 0.5 ? [0.9, 1.25, 0.4] : [0.9, 0.85, 0.6], near * lerp(0.7, blink * blink, env.night)));
  }
  for (const s of sparks) { s.t += dt; s.v = scale(s.v, 1 - dt * 1.6); s.v[1] += dt * 0.6; s.p = add(s.p, s.v, dt); put(s.p, 0.1 * (1 - s.t / s.life), [0.8, 1.7, 1.2]); }
  for (let i = sparks.length - 1; i >= 0; i--) if (sparks[i].t > sparks[i].life) sparks.splice(i, 1);
  if (wings > 0.05) for (let k = 0; k < 14; k++) { const h = (time * 0.9 + k * 0.071 * 5) % 1, a = k * 2.4; put([player.x - player.vx * h * 0.28 + Math.sin(a) * 0.8, player.y + 1.35 - player.vy * h * 0.3 + Math.cos(a * 1.7) * 0.35, player.z - player.vz * h * 0.28 + Math.cos(a) * 0.8], 0.06 * (1 - h), scale([0.6, 1.4, 1.0], wings)); }
  fx.sprites(put, combat, time);
  r.fill(scene.sprites, out);
}

// Beacons, lightning rods, storm glass and the door in the north
function coastGlows(put, flame) {
  for (const id of journey.braziers) { const b = BRAZIERS[id], y = world.height(b.x, b.z); flame(b.x, y + 1.3, b.z, 22, 1.7); put([b.x, y + 12, b.z], 11, [0.16, 0.08, 0.03], 2); }
  if (!journey.isDone('gate')) for (const s of SPIRES) if (!journey.spires.includes(s.id)) { const y = world.height(s.x, s.z) + 6; put([s.x, y, s.z], 1.4 + Math.sin(time * 23 + s.id) * 0.2, [0.3, 0.16, 0.55]); for (let k = 0; k < 6; k++) { const h = (time * 1.9 + k * 0.17 + s.id * 0.3) % 1; put([s.x + Math.sin(k * 2.1 + time * 9) * 0.5, y - h * 5.4, s.z + Math.cos(k * 3.7 + time * 8) * 0.5], 0.13, [1.1, 0.7, 2]); } }
  if (journey.step('glass')?.shards) for (const s of things.shards) if (!journey.shards.includes(s.id)) { put([s.x, s.y + 0.4, s.z], 0.9, [0.24, 0.24, 0.6]); put([s.x, s.y + 5, s.z], 5, scale([0.08, 0.08, 0.2], smooth(8, 30, Math.hypot(s.x - cam.eye[0], s.z - cam.eye[2]))), 2); }
  const y = world.height(DOOR.x, DOOR.z), shut = journey.words.length > 0, c = shut ? [0.42, 0.32, 0.14] : [0.1, 0.13, 0.22]; if (Math.hypot(DOOR.x - cam.eye[0], DOOR.z - cam.eye[2]) < 130) { put([DOOR.x, y + 3, DOOR.z], 3.4, c); put([DOOR.x, y + 3.4, DOOR.z], shut ? 6 : 3.4, scale(c, 0.8), 2); for (let k = 0; k < 14; k++) { const h = (time * 0.16 + k * 0.071) % 1, a = k * 2.4 + time * 0.3; put([DOOR.x + Math.sin(a) * 1.5, y + h * 6, DOOR.z + Math.cos(a) * 0.5], 0.09, scale(c, 4 * Math.sin(h * Math.PI))); } }
}
function snowfall(put, env) {
  const n = Math.round(230 * weather.snow), R = 24, wrap = (v, c) => v + Math.round((c - v) / R) * R, day = lerp(0.95, 0.4, env.night);
  for (let k = 0; k < n; k++) { const h = 8 - (time * (0.9 + k % 7 * 0.12) + k * 0.618 * 8) % 8, x = wrap(k * 7.31 + time * 1.1 + Math.sin(time * 0.7 + k) * 0.5, cam.at[0]), z = wrap(k * 11.7 + time * 0.5, cam.at[2]); put([x, cam.at[1] - 2.6 + h, z], 0.026 + k % 5 * 0.006, [day, day, day * 1.06]); }
}
// Snow, thunder and their light, wherever the player is
function skies(env, dt) {
  const c = world.climate(player.x, player.z), q = snap || state === 'sail' ? 1 : ease(0.9, dt), w = weather, blend = (k, to, t) => { env[k] = env[k].map((v, i) => lerp(v, to[i], t)); };
  w.snow = lerp(w.snow, c.snow, q); w.storm = lerp(w.storm, c.storm * (journey.isDone('gate') ? 0.35 : 1), q);
  if (w.storm > 0.25 && (w.next -= dt) < 0) { w.flash = 1; w.next = 2.5 + Math.random() * 9; if (state === 'play') audio.thunder(w.storm); }
  w.flash = Math.max(0, w.flash - dt * 2.4);
  const dark = lerp(1, 0.16, env.night), s = w.storm;
  env.sun = env.sun.map(v => v * (1 - 0.25 * w.snow) * (1 - 0.55 * s)); blend('fog', [0.74 * dark, 0.82 * dark, 0.9 * dark], w.snow * 0.75); blend('top', [0.36 * dark, 0.48 * dark, 0.64 * dark], w.snow * 0.5);
  blend('sky', [0.24 * dark, 0.22 * dark, 0.36 * dark], s * 0.6); blend('fog', [0.3 * dark, 0.25 * dark, 0.42 * dark], s * 0.8); blend('top', [0.07 * dark, 0.05 * dark, 0.16 * dark], s * 0.85);
  const f = w.flash ** 2 * s * (0.6 + 0.4 * Math.sin(time * 60)); for (const k of ['sky', 'fog', 'top']) env[k] = env[k].map((v, i) => v + f * [0.5, 0.42, 0.85][i]);
  return lerp(lerp(330, 210, w.snow), 230, s);
}

function wingMatrix(actor, open) {
  const [x, y, z] = actor.axes('chest'), p = actor.bone('chest', [0, 1.3, -0.1]), k = open * (1 + Math.sin(time * 3.2) * 0.02), flap = Math.sin(time * 2.1) * 0.06, zz = norm(add(z, y, flap)), yy = cross(zz, x);
  return new Float32Array([...scale(x, k), 0, ...scale(yy, lerp(0.5, 1, open) * k), 0, ...scale(zz, k), 0, ...p, 1]);
}

function viewUniforms(fov, aspect) {
  const look = state === 'play' && cam.look ? cam.look : cam.at, view = lookAt(cam.eye, look), f = norm(sub(look, cam.eye)), t = Math.tan(fov / 2), right = norm(cross(f, [0, 1, 0])), up = cross(right, f);
  Object.assign(r.frame, { uView: mul(perspective(fov, aspect, 0.08, 1500), view), uEye: cam.eye, uRight: scale(right, t * aspect), uUp: scale(up, t), uFwd: f });
  return { f, right };
}
function lightUniforms(env, far) { Object.assign(r.frame, { uSun: env.dir, uSunCol: env.sun, uSkyCol: env.sky, uGndCol: env.ground, uFogCol: env.fog, uTopCol: env.top, uNight: env.night, uFar: far, uTime: time, uNoise: scene.noise, uStudio: 0 }); }

const seen = (g, f) => g.away == null || g.away < 4 || dot(sub(g.actor.pos[0], cam.eye), f) > g.away * 0.35;
function drawWorld(dt) {
  const env = daylight(hour), aspect = r.canvas.width / r.canvas.height, q = quality();
  if (state === 'title') env.dir = norm([0.62, 0.52, -0.6]); // sunlight on her face
  lightUniforms(env, skies(env, dt));
  Object.assign(r.frame, { uPlayer: [player.x, player.y, player.z], uSize: SIZE, uHeight: scene.height, uGround: scene.ground, uLeaf: scene.leaf, uSquare: world.square, uWhite: world.white });
  gust = lerp(gust, save.done ? 1 : 0, ease(0.4, dt)); spin += dt * gust * 1.1; Object.assign(r.frame, { uSpin: spin, uBreeze: lerp(0.4, 1.15, gust) });
  crystals(); litter(); shine();
  const focus = norm(sub(cam.at, cam.eye)), centre = add(cam.at, [focus[0], 0, focus[2]], SHADOW_REACH * 0.42);
  r.shadows(centre, env.dir, () => {
    r.cull('back');
    r.use('terrainDepth'); for (const c of scene.chunks) if (Math.hypot(c.x - centre[0], c.z - centre[2]) < SHADOW_REACH + CHUNK * 1.4) r.draw(scene.terrain, c.first, c.count);
    r.cull(null); drawProps('DEPTH'); for (const g of inWorld()) if (!(g.away > 26)) drawFigure(g, 'DEPTH'); drawFight('DEPTH', SHADOW_REACH * 1.3);
  });

  const { f, right } = viewUniforms(FOV, aspect);
  r.begin(); r.cull('back');
  const cast = inWorld();
  const aside = state === 'talk' && talk.at && !talk.mine; // the camera looks past her shoulder
  for (const g of cast) if (seen(g, f) && !(aside && g === hero)) drawFigure(g); drawFight('');
  r.cull('front'); r.recede(true); for (const g of cast) if (!(g.away > 24) && seen(g, f) && !(aside && g === hero)) drawFigure(g, 'LINE'); drawFight('LINE', 40); r.recede(false);
  r.cull(null); drawProps('');
  const range = q.range, ahead = add(cam.eye, [f[0], 0, f[2]], range * 0.36);
  r.use('grass'); r.set({ uCentre: ahead, uRange: range }); r.draw(scene.grass, 0, scene.grass.count, q.tufts);
  r.cull('back'); r.use('terrain');
  const spread = Math.tan(FOV / 2) * aspect;
  for (const c of scene.chunks) { // skip what is behind or beside the camera
    const d = [c.x - cam.eye[0], 0, c.z - cam.eye[2]], a = d[0] * f[0] + d[2] * f[2], s = Math.abs(d[0] * right[0] + d[2] * right[2]);
    if (a < -CHUNK * 1.1 || s > Math.max(0, a) * spread * 1.25 + CHUNK * 1.5) continue;
    r.draw(scene.terrain, c.first, c.count);
  }
  r.sky();
  r.blend('alpha'); r.cull(null); r.use('water'); r.set({ uCentre: cam.eye, uSwim: player.mode === 'swim' ? 1 : 0 }); r.draw(scene.water);
  r.blend('add');
  if (wings > 0.02) { r.use('wing'); r.set({ uModel: wingMatrix(hero.actor, wings), uOpen: wings }); r.draw(scene.wings); }
  r.cull(null); r.fill(scene.arcs, fx.instances(combat, time)); r.use('arc'); r.draw(scene.arcs);
  glows(env, dt); r.use('sprite'); r.draw(scene.sprites);
  r.finish(fade);
}

const STAND = { x: 0, y: 0, z: 0, yaw: 0, mode: 'ground', speed: 0, vy: 0, ground: () => 0 };
const STUDIO = { dir: norm([0.5, 0.55, 0.72]), sun: [1.35, 1.24, 1.08], sky: [0.42, 0.5, 0.58], ground: [0.25, 0.32, 0.32], fog: [0.1, 0.3, 0.3], top: [0.02, 0.1, 0.13], night: 0 };
function drawStudio(aspect, g, portrait = false) {
  const { at, eye } = cam; // the world keeps its own view
  lightUniforms(STUDIO, 1e5); Object.assign(r.frame, { uStudio: 1, uPlayer: [0, 0, 0] });
  studio.zoom = portrait ? 1 : studio.zoom;
  const z = smooth(0, 1, studio.zoom), narrow = Math.max(1, 1.25 / aspect), h = lerp(0.88, portrait ? 1.58 : 1.5, z), d = lerp(3.15 * narrow, portrait ? 0.72 : 1.05, z);
  cam.at = [portrait ? 0 : aspect > 1.2 ? 0.04 : 0, h, 0]; cam.eye = [cam.at[0], h + lerp(0.1, 0.02, z), d];
  viewUniforms(FOV * 0.86, aspect);
  r.begin(); r.cull('back'); drawFigure(g); r.cull('front'); r.recede(true); drawFigure(g, 'LINE'); r.recede(false); r.cull(null); r.sky();
  if (!portrait && g.weapon) { r.blend('add'); r.use('wing'); r.set({ uModel: wingMatrix(g.actor, 0.62), uOpen: 0.42 * (1 - z) }); if (z < 0.9) r.draw(scene.wings); }
  r.finish(1); Object.assign(cam, { at, eye });
}

// ---------- Main loop ----------

function endIntro() { intro = null; title(); }
let last = 0, inTown = false;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = clamp(raw, 0, 0.05);
  last = now;
  step(dt, raw);
}
function step(dt, raw = dt) {
  time += dt; input.poll(dt);
  if (state === 'gate' || state === 'sail') return;
  if (state === 'intro') { if (intro.draw($('#intro'), dt)) endIntro(); return; }
  if (state === 'play') play(dt);
  if (state === 'play') { // in town the waltz lasts until she is well past the last house
    const [sx, sz] = world.square, night = hour > 19.4 || hour < 5.4; inTown = Math.hypot(player.x - sx, player.z - sz) < (inTown ? 46 : 36);
    audio.suit(pieceFor({ fight: combat.danger > 0, town: inTown, isle: world.id === 'isle', night }));
  } else if (state === 'title') audio.suit('island');
  audio.update(state !== 'gate', state === 'play' ? smooth(4, 9, Math.hypot(player.speed, player.vy)) * (player.mode === 'ground' ? 0.35 : 1) : 0, 1 - smooth(1.5, 5, world.height(player.x, player.z)), time);
  fade = Math.min(1, fade + dt * 1.4);
  if (state === 'character') {
    if (input.pad) studio.yaw += input.takeLook()[0] * 0.004;
    studio.zoom = lerp(studio.zoom, studio.want, ease(7, dt));
    figures[shown].update(dt, { ...STAND, yaw: studio.yaw }, tab === 2, time);
    drawStudio(r.canvas.width / r.canvas.height, figures[shown]);
    return;
  }
  const moving = ['play', 'title', 'talk'].includes(state) || from === 'title';
  if (moving) {
    const m = player.mode, out = m === 'climb' ? 0.3 : 0, yaw = player.yaw;
    const slow = fx.stop > 0 ? 0.05 : 1, act = state === 'play' ? acting.act : null, armed = state === 'play' && ['ground', 'air'].includes(m) && (combat.armed > 0 || !!act);
    hero.update(dt * slow, { x: player.x - Math.sin(yaw) * out, y: player.y - (m === 'climb' ? 0.35 : 0), z: player.z - Math.cos(yaw) * out, yaw, mode: m, speed: act && act.name !== 'aim' ? 0 : player.speed, vy: player.vy, climbing: player.climbing, slope: player.slope, act, ground: (x, z) => world.floor(x, z, player.y) }, armed, time);
    for (const f of friends()) if (Math.hypot(f.x - player.x, f.z - player.z) < 75) { // those who wait turn to whoever comes close
      const near = Math.hypot(f.x - player.x, f.z - player.z) < 7, g = figures[f.id], y = world.floor(f.x, f.z, 999), to = near ? Math.atan2(player.x - f.x, player.z - f.z) : f.yaw;
      g.turn = wrapAngle((g.turn ?? f.yaw) + wrapAngle(to - (g.turn ?? f.yaw)) * ease(4, dt)); g.update(dt, { ...STAND, x: f.x, y, z: f.z, yaw: g.turn, ground: (x, z) => world.floor(x, z, y + 0.3) }, false, time);
    }
    if (state === 'talk') things.update(dt, player, talk.id);
    around = [];
    for (const o of things.people) {
      const g = figures[o.id], d = Math.hypot(o.x - cam.eye[0], o.z - cam.eye[2]); if (d > 85) continue;
      const speaks = talk?.id === o.id && !talk.mine && time - talk.since < 2.2, act = speaks ? { name: 'explain', t: (time - talk.since) / 2.2 } : o.f.pose && o.speed < 0.1 ? { name: o.f.pose, t: 0.5 + 0.5 * Math.sin(time * 1.4 + o.x) } : null;
      g.away = d; around.push(g); if (d < 45 || !g.set || Math.floor(time * 60) % 3 === 0) { g.set = true; g.update(d < 45 ? dt : dt * 3, { ...STAND, x: o.x, y: o.y, z: o.z, yaw: o.yaw, speed: o.speed / (o.f.height || 1), act, calm: true, ground: (x, z) => world.floor(x, z, o.y + 0.3) }, false, time); }
    }
    const drag = state !== 'play' ? 1 : combat.act?.burst && !combat.act.done ? 0 : combat.slow > 0 ? 0.22 : slow;
    for (const e of combat.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 100) beast(e).update(e.frozen > 0 && e.state !== 'dead' ? 0 : dt * drag, e);
    fx.update(dt * slow); fx.live(combat, state === 'play' ? dt * drag : 0);
    wings = lerp(wings, m === 'glide' ? 1 : 0, ease(m === 'glide' ? 9 : 14, dt));
    camera(dt);
  } else input.takeLook();
  drawWorld(moving ? dt : 0);
  if (state === 'play') {
    const over = $('#overlay'), W = over.width, H = over.height, v = r.frame.uView, see = p => { const w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return w < 0.2 ? null : [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w * 0.5 + 0.5) * W, (0.5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w * 0.5) * H, w]; };
    fx.overlay(over.getContext('2d'), W, H, W / innerWidth * clamp(innerHeight / 900, 0.75, 1.4), combat, player, see);
    labels(over.getContext('2d'), W, H, W / innerWidth * clamp(innerHeight / 900, 0.75, 1.4), see);
    const at = (see(add([player.x, player.y + 1.45, player.z], norm(r.frame.uRight), 0.52)) || [0, 0]).slice(0, 2).map(q => q * innerWidth / W);
    const waiting = friends(), id = journey.tracked, step3 = id && journey.step(id), n = step3 && journey.progress(id);
    ui.hud({ goal, folk: marks, player, hour, combat, friends: waiting, act: key, region: region || world.name, found: save.found, total: LIGHTS, stones: world.waystones, lights: world.lights, open: save.open, prompt: prompt?.text, view: cam.yaw, screenAt: at.map(v => v - 27), quest: step3 && { name: QUESTS[id].name, text: step3.text + (n ? ` (${n[0]} of ${n[1]})` : step3.give && !journey.has(step3.give) ? '. Something you promised is missing' : ''), pips: !!step3.lights, far: goal ? `${Math.round(Math.hypot(goal.x - player.x, goal.z - player.z))} m` : '' } });
    // Step the automatic quality down on slow machines
    slowness = clamp(slowness + (raw > 0.031 ? raw : -raw * 1.5), 0, 9);
    if (settings.quality < 0 && auto > 0 && slowness > 4) { auto--; slowness = 0; resize(); }
  }
}

// Names, quest signs and the way to the next goal, over the 3D view
function labels(c, W, H, k, see) {
  c.textAlign = 'center'; c.lineJoin = 'round';
  const write = (text, x, y, size, color) => { c.font = `600 ${size * k}px "Palatino Linotype", Palatino, Georgia, serif`; c.lineWidth = size * k * 0.22; c.strokeStyle = 'rgba(10,28,30,.8)'; c.strokeText(text, x, y); c.fillStyle = color; c.fillText(text, x, y); };
  for (const o of [...things.people, ...company()]) {
    const d = Math.hypot(o.x - player.x, o.z - player.z), m = marks.find(q => q.name === o.f.name); if (d > (m ? 34 : 9) || combat.danger > 0) continue;
    const s = see([o.x, o.y + 1.86 * (o.f.height || 1) + (o.f.bigHead ? 0.12 : 0), o.z]); if (!s) continue;
    if (d < 9) { c.globalAlpha = 1 - smooth(6.5, 9, d); write(o.f.name, s[0], s[1], 17, '#f7f0e0'); }
    if (m) { c.globalAlpha = 1 - smooth(28, 34, d); write(m.sign, s[0], s[1] - (d < 9 ? 22 : 4) * k + Math.sin(time * 3) * 2 * k, 32, m.main ? '#ffd25a' : '#9fdcff'); }
  }
  c.globalAlpha = 1;
  if (!goal || combat.danger > 0) return;
  const far = Math.hypot(goal.x - player.x, goal.z - player.z); if (far < 3.5) return;
  const p = [goal.x, goal.y + goal.high, goal.z], s = see(p), v = r.frame.uView, sx = v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12], sy = v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13];
  let x, y, off = false; const mx = W * 0.4, my = H * 0.36;
  if (s && Math.abs(s[0] - W / 2) < mx && Math.abs(s[1] - H / 2) < my) [x, y] = s; else { const a = Math.atan2(s ? s[1] - H / 2 : Math.max(H * 0.2, -sy), s ? s[0] - W / 2 : sx), q = Math.min(mx / Math.abs(Math.cos(a) || 1e-6), my / Math.abs(Math.sin(a) || 1e-6)); x = W / 2 + Math.cos(a) * q; y = H / 2 + Math.sin(a) * q; off = true; }
  c.globalAlpha = smooth(3.5, 7, far) * (off ? 0.75 : 0.95); c.save(); c.translate(x, y); c.rotate(Math.PI / 4); const z = 8 * k; c.fillStyle = '#ffd25a'; c.strokeStyle = 'rgba(10,28,30,.85)'; c.lineWidth = 2.5 * k; c.strokeRect(-z, -z, z * 2, z * 2); c.fillRect(-z, -z, z * 2, z * 2); c.fillStyle = '#5a3c08'; c.fillRect(-z * 0.35, -z * 0.35, z * 0.7, z * 0.7); c.restore();
  c.font = `700 ${13 * k}px "Segoe UI", system-ui, sans-serif`; c.lineWidth = 3 * k; c.strokeStyle = 'rgba(10,28,30,.85)'; c.strokeText(`${Math.round(far)} m`, x, y + 27 * k); c.fillStyle = '#fff3d0'; c.fillText(`${Math.round(far)} m`, x, y + 27 * k); c.globalAlpha = 1;
}

const breathe = () => new Promise(f => setTimeout(f, 0));
async function load() {
  r = new Renderer($('#view'));
  const begin = $('#begin');
  await breathe();
  const isle = new World();
  const casting = sculptAll(r, [...IDS.map(id => ['cast', id]), ...Object.keys(FOLK).filter(id => !COAST_FOLK.includes(id)).map(id => ['folk', id]), ...Object.keys(KINDS).filter(id => !COAST_FOES.includes(id)).map(id => ['creature', id]), ...[...new Set([...IDS.map(id => CAST[id].model || CAST[id].weapon), 'Arrow', 'Rock'])].map(id => ['weapon', id])], KEPT, (n, all) => { begin.textContent = `Waking the island\u2026 ${Math.round(n / all * 100)}%`; });
  casting.catch(() => {}); // reported below
  begin.textContent = 'Planting trees\u2026'; await breathe();
  const planted = buildScenery(r, isle, QUALITY.at(-1).tufts);
  planted.height = r.texture(N, N, isle.h, { type: 'height' }); planted.ground = r.texture(N, N, isle.ground);
  planted.noise = r.texture(256, 256, noiseTexture(), { repeat: true, mips: true }); planted.leaf = r.texture(256, 256, leafTexture(), { mips: true });
  lands.isle = { world: isle, scene: planted, map: drawMap(isle) }; moor('isle');
  made = await casting; await breathe();
  for (const id of [...IDS, ...Object.keys(FOLK).filter(id => !COAST_FOLK.includes(id))]) { figures[id] = new Figure(r, id, made); await breathe(); }
  hero = figures.liora; combat = new Combat(world); combat.gate = c => !!journey?.dares(c); things = new Things(world, combat); setOut();
  try { slot = clamp(Math.floor(+localStorage.getItem(SLOT_KEY)) || 0, 0, 2); if (!read()) slot = [0, 1, 2].find(i => read(i)) ?? 0; } catch { /* storage may be blocked */ }
  place(START);
  $('#version').textContent = `Version ${VERSION}`;
  // Portraits are snapshots of the models
  r.resize(288, 288, 4, 1024);
  r.frame.uShadow = r.shadowTex; r.frame.uShadowM = new Float32Array(16);
  for (const id of IDS) { const g = figures[id]; for (let k = 0; k < 60; k++) g.update(1 / 60, { ...STAND, yaw: 0.32 }, false, 0); g.actor.face = 0; drawStudio(1, g, true); ui.keepPortrait(id, r.canvas); studio.zoom = 0; }
  for (const [n, v] of [['arc'], ['sprite'], ['wing'], ['actor', 'DEPTH']]) r.use(n, v); // compiled now rather than in the first fight
  apply();
  begin.disabled = false; begin.textContent = 'Click to begin';
  begin.onclick = () => { audio.unlock(); intro = new Intro(audio); show('intro'); };
  show('gate'); sculptCoast().catch(e => console.warn('The mainland is late:', e.message));
  if (location.hash === '#debug') window.game = { audio, get journey() { return journey; }, things, screens, news, labels, get talk() { return talk; }, step, combat, fx, figures, key, friends, setShown(id, t) { shown = id; tab = t; ui.character(id, t, combat, () => {}); }, start, title, place, openCharacter, openMap, openMenu, openSettings, show, cam, studio, save: () => save, get world() { return world; }, lands, prepare, voyage, moor, weather, USE, greet, told, input, settings, resize, r, set hour(h) { hour = h; }, get player() { return player; }, get hero() { return hero; } };
  requestAnimationFrame(t => { last = t; frame(t); });
}
$('#intro').addEventListener('click', () => { if (state === 'intro' && intro?.t > 0.4) endIntro(); });
load().catch(e => { const p = $('#error'); p.hidden = false; p.textContent = /WebGL2/.test(e.message) ? 'Fairy Passions needs WebGL2. Please update your browser or turn on hardware acceleration.' : `The game could not start: ${e.message}`; console.error(e); });
