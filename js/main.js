import { add, clamp, cross, dot, ease, lerp, lookAt, mix, mul, norm, perspective, scale, smooth, sub, wrapAngle } from './math.js';
import { Renderer, SHADOW_REACH } from './gl.js';
import { N, SIZE, START, World } from './world.js';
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
import { QUALITY, loadSettings, saveSettings, settingsRows } from './settings.js';

const VERSION = '0.2', SAVE_KEY = 'fairy-passions.save', FOV = 44 * Math.PI / 180, HOURS_PER_SECOND = 24 / 1200, CHEST = 1.32;
const $ = s => document.querySelector(s);
const settings = loadSettings(), ui = new Ui(), audio = new Audio(), fx = new Effects();

let r, scene, world, player, combat, made, figures = {}, hero, shown = 'liora', talk = null, down = 0, cine = 0, beasts = new WeakMap();
let state = 'loading', from = 'title', tab = 0, intro = null, time = 0, hour = 9, fade = 0, auto = 2, slowness = 0;
let save = { found: [], open: [], done: false }, stored = 0, region = '', wings = 0, jump = false, drop = false, stepped = 0, prompt = null, looked = 0, snap = false, acting = {};
const cam = { yaw: START.yaw + 0.5, pitch: -0.12, aim: 0, fov: 1, dist: 4.4, want: 4.4, at: [0, 0, 0], eye: [0, 0, 0] }, studio = { yaw: 0.35, zoom: 0, want: 0 }, sparks = [];

// ---------- Saves and flow ----------

function read() {
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (!s || ![s.x, s.z, s.hour].every(Number.isFinite)) return null;
    return { ...s, found: (s.found || []).filter(i => world.lights[i]), open: (s.open || []).filter(i => world.waystones.some(w => w.id === i)), done: !!s.done };
  } catch { return null; }
}
function store() {
  stored = time;
  if (player.mode === 'ground') Object.assign(save, { x: player.x, z: player.z, yaw: player.yaw });
  save.hour = hour; save.fight = combat.saved();
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* storage may be blocked */ }
}

function show(next) {
  state = next; ui.screen(next); input.release();
  if (next !== 'play') { combat.holding = false; combat.aim = 0; if (next !== 'talk') input.free(); }
}
const friends = () => IDS.filter(id => CAST[id].meet && !combat.party.some(m => m.id === id)).map(id => ({ id, ...CAST[id].meet, name: CAST[id].name, element: CAST[id].element }));
function place(at) {
  player = new Player(at);
  world.push(player, 0.3); player.y = world.floor(player.x, player.z, 999);
  hero.actor.sim = null; fx.clear(); cam.yaw = player.yaw; cam.pitch = -0.16; snap = true;
}
function title() {
  const s = read(), items = [];
  if (s) items.push({ label: 'Continue', act: () => start(s) });
  items.push({ label: s ? 'New journey' : 'Begin the journey', act: () => (s ? ui.ask('Start a new journey?', 'The lights you found and the waystones you touched will be lost.', [{ label: 'Keep my journey', act: title }, { label: 'Start over', act: () => start(null) }]) || (state = 'confirm') : start(null)) });
  items.push({ label: 'Meet the cast', act: () => openCharacter('title') }, { label: 'Settings', act: () => openSettings('title') });
  ui.list('#title-menu', items);
  combat.restart(); hero = figures.liora; hour = 8.2; place(START); show('title');
}
function start(s) {
  save = s || { found: [], open: [], done: false, x: START.x, z: START.z, yaw: START.yaw, hour: 8.2 };
  combat.restart(save.fight); hero = figures[combat.me.id]; down = 0; talk = null; hour = save.hour; place(save); region = ''; fade = 0;
  show('play'); store(); input.capture();
  if (!s) ui.toast('Twelve lights have drifted from the shrine. Follow their glow, and mind the things that woke up.');
}
const resume = () => { show('play'); input.capture(); };
function openMenu() {
  store(); ui.menuPortrait(combat.me.id); $('#menu-status').textContent = `Level ${combat.level}. ${save.found.length} of ${world.lights.length} lights, ${save.open.length} of ${world.waystones.length} waystones`;
  ui.list('#menu-list', [{ label: 'Return to the world', icon: 'back', act: resume }, { label: 'Characters', icon: 'character', act: () => openCharacter('menu') }, { label: 'Map', icon: 'map', act: openMap }, { label: 'Settings', icon: 'settings', act: () => openSettings('menu') }, { label: 'Title screen', icon: 'title', act: () => { store(); title(); } }]);
  show('menu');
}
function openCharacter(back) {
  from = back; studio.yaw = 0.35; studio.want = 0; tab = 0; shown = back === 'title' ? 'liora' : combat.me.id;
  const pick = (id, i, quiet) => { if (id !== shown) { studio.yaw = 0.35; figures[id].actor.sim = null; } shown = id; tab = i; if (!quiet) audio.tick(); ui.character(id, i, combat, pick); };
  pick(shown, 0, true); figures[shown].actor.sim = null; show('character');
}
function openMap() { from = 'play'; ui.openMap({ player, found: save.found, stones: world.waystones, lights: world.lights, open: save.open, travel, friends: friends(), camps: combat.camps }); show('map'); }
function openSettings(back) { from = back; ui.settings(settingsRows(settings, apply)); show('settings'); }
function travel(w) { if (combat.danger > 0) { ui.toast('Not while enemies are near.'); audio.tick(); return resume(); } combat.heal(); place({ x: w.x + 1.9, z: w.z + 1.4, yaw: START.yaw }); fade = 0; audio.wings(); store(); resume(); }
function close() {
  audio.tick();
  if (state === 'confirm' || from === 'title') title(); else if (from === 'menu') openMenu(); else resume();
}

function apply() {
  audio.setVolumes(settings.music / 10, settings.effects / 10);
  if (r) resize();
}
const quality = () => QUALITY[settings.quality < 0 ? auto : settings.quality];
function resize() {
  const q = quality(), k = Math.min(q.scale, q.scale < 1 ? q.scale : devicePixelRatio || 1), w = Math.max(1, Math.round(innerWidth * k)), h = Math.max(1, Math.round(innerHeight * k));
  r.resize(w, h, q.samples, q.shadow);
  const d = Math.min(2, devicePixelRatio || 1); for (const id of ['#intro', '#overlay']) { const c = $(id); c.width = Math.round(innerWidth * d); c.height = Math.round(innerHeight * d); }
}

// Returns true when the key was used
function key(code, pad = false) {
  if (code === 'KeyB') { settings.music = settings.music ? 0 : 6; saveSettings(settings); apply(); return true; }
  if (code === 'KeyN') { audio.setMuted(!audio.muted); return true; }
  if (state === 'gate') return false;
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
    return ['KeyC', 'KeyM', 'KeyF', 'KeyE', 'KeyQ'].includes(code);
  }
  if (state === 'talk') { if (['KeyF', 'Space', 'Enter', 'Attack', 'Escape', 'Back'].includes(code)) speak(); return true; }
  if (code === 'ArrowDown' || code === 'ArrowUp') { ui.focus(state, code === 'ArrowDown' ? 1 : -1); return true; }
  if (code === 'Space') { document.activeElement?.click?.(); return true; }
  if (code === 'Escape' || code === 'Back' || (state === 'map' && code === 'KeyM') || (state === 'character' && code === 'KeyC')) {
    if (state === 'menu') resume(); else if (state !== 'title') close();
    return true;
  }
  return false;
}
const input = new Input({ view: $('#view'), key, lift: code => { if (code === 'Attack' && state === 'play') combat.release(); }, gesture: () => audio.unlock(), playing: () => state === 'play' });
// Leaving pointer lock with Esc does not send a key press
document.addEventListener('pointerlockchange', () => { if (!input.captured() && state === 'play') openMenu(); else if (state !== 'play' && state !== 'talk') input.free(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play') openMenu(); audio.sleep(document.hidden); });
for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', close);
$('#talk-next').addEventListener('click', e => { e.stopPropagation(); if (state === 'talk') speak(); });
$('#view').addEventListener('click', () => { if (state === 'talk') speak(); });
$('#map-button').addEventListener('click', openMap);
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
  for (const f of friends()) if (Math.hypot(player.x - f.x, player.z - f.z) < 2.6 && combat.danger <= 0) prompt = { text: `Talk to ${f.name}`, act: () => { talk = { id: f.id, line: -1 }; player.yaw = Math.atan2(f.x - player.x, f.z - player.z); player.vx = player.vz = player.speed = 0; prompt = null; show('talk'); speak(); } };
  const s = world.shrine;
  if (!save.done && save.found.length === world.lights.length && Math.hypot(player.x - s.x, player.z - s.z) < 4.8) {
    prompt = { text: 'Give the lights back', act: () => { save.done = true; for (let k = 0; k < 4; k++) burst([s.x, s.y + k * 1.4, s.z], 50); audio.fanfare(); ui.banner('The Twelve Lights', 'The first wind wakes'); store(); } };
  }
}
function speak() {
  const who = CAST[talk.id], line = who.meet.lines[++talk.line];
  audio.tick();
  if (line) { ui.talk(who, line); return; }
  combat.join(talk.id); ui.banner('New companion', who.name); ui.toast(`Press ${combat.party.findIndex(m => m.id === talk.id) + 1} to play as ${who.name}.`); audio.fanfare();
  burst([who.meet.x, player.y + 1, who.meet.z], 40); talk = null; store(); resume();
}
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
  if (e.type === 'clear') { ui.toast('This place is quiet again.'); store(); }
  if (e.type === 'wiped') { down = 2.6; ui.banner('The wind goes still', 'Rest a while'); }
}
function wake() { // back on her feet at the nearest waystone
  const near = world.waystones.filter(w => save.open.includes(w.id)).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
  combat.heal(); combat.act = null; combat.shots = []; combat.zones = []; combat.danger = 0; place(near ? { x: near.x + 1.9, z: near.z + 1.4, yaw: START.yaw } : START); fade = 0; store();
}

function play(dt) {
  if (down > 0) { down -= dt; if (down <= 0) wake(); }
  if (fx.stop > 0) { fx.stop -= dt; dt *= 0.05; } // a blow that lands is felt
  const move = down > 0 ? { x: 0, z: 0 } : heading(), look3 = norm(sub(cam.look || cam.at, cam.eye)), from3 = [player.x, player.y + 1.4, player.z];
  const how = down > 0 ? { lock: true, act: { name: 'raise', t: 0.2 } } : combat.control(dt, player, move, norm(sub(add(cam.eye, look3, 30), from3)));
  how.act &&= { ...how.act, pitch: how.act.name === 'aim' ? Math.asin(look3[1]) : 0 };
  if (jump && combat.act) { if (combat.act.t < combat.act.open || combat.act.burst) jump = false; else combat.act = null; }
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
  if (combat.party.some(m => m.hp < m.max) && combat.danger <= 0 && world.waystones.some(w => save.open.includes(w.id) && Math.hypot(player.x - w.x, player.z - w.z) < 3.2)) { combat.heal(); audio.chime(3); burst([player.x, player.y + 1, player.z], 30); ui.toast('The waystone restores your party.'); }
  audio.fight = lerp(audio.fight, combat.danger > 0 ? 1 : 0, ease(1.5, dt));
  jump = drop = false;
  hour = (hour + dt * HOURS_PER_SECOND) % 24;

  for (const l of world.lights) if (!save.found.includes(l.id) && Math.hypot(l.x - player.x, l.y - player.y - 0.9, l.z - player.z) < 1.5) {
    save.found.push(l.id); burst([l.x, l.y, l.z], 36); audio.chime(save.found.length % 7);
    ui.toast(save.found.length < world.lights.length ? `Light found: ${save.found.length} of ${world.lights.length}` : 'All twelve lights are with you. Take them to the shrine on Windrest Heights.');
    store();
  }
  look();
  const here = world.region(player.x, player.z);
  if (here !== region) { if (here !== 'Aurel Isle' && here !== 'Amber Shore') ui.banner('Aurel Isle', here); region = here; }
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
  if (state === 'talk') { // both of them, seen from the side
    const f = CAST[talk.id].meet, a = [player.x, player.y + 1.35, player.z], b = [f.x, world.floor(f.x, f.z, player.y + 2) + 1.35, f.z], d = norm([b[0] - a[0], 0, b[2] - a[2]]), side = [d[2], 0, -d[0]], q = ease(4, dt);
    const at = add(mix(a, b, 0.72), side, 0.0), eye = add(add(at, d, -2.1), side, 1.35); eye[1] = Math.max(at[1] + 0.12, world.height(eye[0], eye[2]) + 0.3);
    cam.at = mix(cam.at, at, q); cam.eye = mix(cam.eye, eye, q); return;
  }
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
  const a = g.actor, c = GLOW[g.who.element], fire = g === hero && combat.infused > 0 && g.id === 'seraphine' && state !== 'character';
  r.use('actor', variant); r.set({ uBones: a.palette, uFace: g.face, uExpr: a.face, uCam: cam.eye, uLine: 1, uHeadUp: a.axes('head')[1], uGlow: [...c, g.glow * 0.8], uGone: 0 });
  r.draw(g.mesh);
  r.set({ uBones: a.weapon, uGlow: fire ? [2.2, 0.8, 0.2, 0.55 + 0.2 * Math.sin(time * 9)] : g.grow < 1 ? [...c, (1 - g.grow) * 0.9] : CLEAR });
  r.draw(g.weapon);
  if (a.nock && g.armed && a.pull > 0.4) { const [from, to] = a.nock, d = norm(sub(to, from)); r.set({ uBones: bone(new Float32Array(12), 0, add(from, d, 0.37), d, a.axes('chest')[0]), uGlow: combat.aim >= 1 ? [...GLOW.Bloom, 0.8] : CLEAR }); r.draw(made.weapon.Arrow.mesh); }
}
function beast(e) { let b = beasts.get(e); if (!b) beasts.set(e, b = new Beast(e.kind)); return b; }
// Enemies and what flies through the air
function drawFight(variant, near = 110) {
  const f = r.frame.uFwd || [0, 0, 1];
  r.use('actor', variant); r.set({ ...still, uCam: cam.eye, uFace: hero.face });
  for (const e of combat.enemies) {
    const b = beasts.get(e), d = sub([e.x, e.y + 1, e.z], cam.eye), l = Math.hypot(...d);
    if (!b?.pos || l > near || (e.state === 'dead' && e.t > 1.1) || (!variant && l > 6 && dot(d, f) < l * 0.3)) continue;
    r.set({ uBones: b.palette, uGlow: e.state === 'wind' && e.t > e.move.wind - 0.22 ? [2.4, 0.9, 0.5, 0.4] : [1.6, 1.5, 1.4, e.flash * 0.75], uGone: e.state === 'dead' ? clamp(e.t * 1.05, 0.001, 1.2) : 0 }); r.draw(made.creature[e.kind].mesh);
  }
  r.set({ uGone: 0 });
  for (const s of combat.shots) if (s.kind === 'arrow' || s.kind === 'rock') { const v = [s.vx, s.vy, s.vz], p = [s.x, s.y, s.z]; r.set({ uBones: s.kind === 'arrow' ? bone(new Float32Array(12), 0, p, v, [0.3, 1, 0.2]) : bone(new Float32Array(12), 0, p, [Math.sin(s.life * 7), Math.cos(s.life * 7), 0.3], [0, 0.2, 1], 1.15), uGlow: s.el === 'Bloom' ? [...GLOW.Bloom, 0.7] : CLEAR }); r.draw(made.weapon[s.kind === 'arrow' ? 'Arrow' : 'Rock'].mesh); }
}
const inWorld = () => [hero, ...friends().filter(f => Math.hypot(f.x - cam.eye[0], f.z - cam.eye[2]) < 70).map(f => figures[f.id]).filter(g => g.actor.weapon)];
function drawProps(variant) { r.use('prop', variant); for (const m of [...scene.trees, ...scene.rocks, scene.ruins, scene.crystals]) r.draw(m); if (!variant) for (const m of scene.flowers) r.draw(m); }

function crystals() {
  const out = [], put = (x, y, z, s, turn, c) => out.push(x, y, z, s, turn, ...c);
  for (const w of world.waystones) put(w.x, w.y + 2.45 + Math.sin(time * 1.4) * 0.06, w.z, 1, time * 0.8, save.open.includes(w.id) ? [0.35, 1, 0.75] : [0.42, 0.5, 0.55]);
  const s = world.shrine; put(s.x, s.y + Math.sin(time) * 0.12, s.z, 1.7, time * 0.4, save.done ? [0.95, 0.85, 0.5] : [0.5, 0.75, 0.8]);
  r.fill(scene.crystals, out);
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
  if (save.done) { const s = world.shrine; put([s.x, s.y + 20, s.z], 20, [0.3, 0.32, 0.18], 2); put([s.x, s.y, s.z], 3, [0.4, 0.4, 0.2]); }
  for (const u of world.updrafts) { const y0 = world.height(u.x, u.z); if (Math.hypot(u.x - cam.eye[0], u.z - cam.eye[2]) > 130) continue; for (let k = 0; k < 34; k++) { const h = (k * 0.618 + time * (0.13 + k % 5 * 0.02)) % 1, a = k * 2.4 + h * 5 + time * 0.3, q = u.r * (0.35 + 0.6 * ((k * 0.37) % 1)); put([u.x + Math.sin(a) * q, y0 + h * u.top, u.z + Math.cos(a) * q], 0.75, scale([0.22, 0.42, 0.36], Math.sin(h * Math.PI) * (0.6 + env.night * 0.3)), 2); } }
  // Pollen by day, fireflies by night, always around the camera
  for (let k = 0; k < 90; k++) {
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

function drawWorld(dt) {
  const env = daylight(hour), aspect = r.canvas.width / r.canvas.height, q = quality();
  if (state === 'title') env.dir = norm([0.62, 0.52, -0.6]); // sunlight on her face
  lightUniforms(env, 330);
  Object.assign(r.frame, { uPlayer: [player.x, player.y, player.z], uSize: SIZE, uHeight: scene.height, uGround: scene.ground, uLeaf: scene.leaf });
  crystals();
  const focus = norm(sub(cam.at, cam.eye)), centre = add(cam.at, [focus[0], 0, focus[2]], SHADOW_REACH * 0.42);
  r.shadows(centre, env.dir, () => {
    r.cull('back');
    r.use('terrainDepth'); for (const c of scene.chunks) if (Math.hypot(c.x - centre[0], c.z - centre[2]) < SHADOW_REACH + CHUNK * 1.4) r.draw(scene.terrain, c.first, c.count);
    r.cull(null); drawProps('DEPTH'); for (const g of inWorld()) drawFigure(g, 'DEPTH'); drawFight('DEPTH', SHADOW_REACH * 1.3);
  });

  const { f, right } = viewUniforms(FOV, aspect);
  r.begin(); r.cull('back');
  const cast = inWorld();
  for (const g of cast) drawFigure(g); drawFight('');
  r.cull('front'); r.recede(true); for (const g of cast) drawFigure(g, 'LINE'); drawFight('LINE', 40); r.recede(false);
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
  lightUniforms(STUDIO, 1e5); Object.assign(r.frame, { uStudio: 1, uPlayer: [0, 0, 0] });
  studio.zoom = portrait ? 1 : studio.zoom;
  const z = smooth(0, 1, studio.zoom), narrow = Math.max(1, 1.25 / aspect), h = lerp(0.88, portrait ? 1.58 : 1.5, z), d = lerp(3.15 * narrow, portrait ? 0.72 : 1.05, z);
  cam.at = [portrait ? 0 : aspect > 1.2 ? 0.04 : 0, h, 0]; cam.eye = [cam.at[0], h + lerp(0.1, 0.02, z), d];
  viewUniforms(FOV * 0.86, aspect);
  r.begin(); r.cull('back'); drawFigure(g); r.cull('front'); r.recede(true); drawFigure(g, 'LINE'); r.recede(false); r.cull(null); r.sky();
  if (!portrait) { r.blend('add'); r.use('wing'); r.set({ uModel: wingMatrix(g.actor, 0.62), uOpen: 0.42 * (1 - z) }); if (z < 0.9) r.draw(scene.wings); }
  r.finish(1);
}

// ---------- Main loop ----------

function endIntro() { intro = null; title(); }
let last = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const raw = (now - last) / 1000, dt = clamp(raw, 0, 0.05);
  last = now;
  step(dt, raw);
}
function step(dt, raw = dt) {
  time += dt; input.poll(dt);
  if (state === 'gate') return;
  if (state === 'intro') { if (intro.draw($('#intro'), dt)) endIntro(); return; }
  if (state === 'play') play(dt);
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
    const drag = state !== 'play' ? 1 : combat.act?.burst && !combat.act.done ? 0 : combat.slow > 0 ? 0.22 : slow;
    for (const e of combat.enemies) if (Math.hypot(e.x - player.x, e.z - player.z) < 100) beast(e).update(dt * drag, e);
    fx.update(dt * slow); fx.live(combat, state === 'play' ? dt * drag : 0);
    wings = lerp(wings, m === 'glide' ? 1 : 0, ease(m === 'glide' ? 9 : 14, dt));
    camera(dt);
  } else input.takeLook();
  drawWorld(moving ? dt : 0);
  if (state === 'play') {
    const over = $('#overlay'), W = over.width, H = over.height, v = r.frame.uView, see = p => { const w = v[3] * p[0] + v[7] * p[1] + v[11] * p[2] + v[15]; return w < 0.2 ? null : [((v[0] * p[0] + v[4] * p[1] + v[8] * p[2] + v[12]) / w * 0.5 + 0.5) * W, (0.5 - (v[1] * p[0] + v[5] * p[1] + v[9] * p[2] + v[13]) / w * 0.5) * H, w]; };
    fx.overlay(over.getContext('2d'), W, H, W / innerWidth * clamp(innerHeight / 900, 0.75, 1.4), combat, player, see);
    const at = (see(add([player.x, player.y + 1.45, player.z], norm(r.frame.uRight), 0.52)) || [0, 0]).slice(0, 2).map(q => q * innerWidth / W);
    const all = save.found.length === world.lights.length;
    const waiting = friends();
    ui.hud({ player, hour, combat, friends: waiting, act: key, region: region || 'Aurel Isle', found: save.found, total: world.lights.length, stones: world.waystones, lights: world.lights, open: save.open, prompt: prompt?.text, view: cam.yaw, screenAt: at.map(v => v - 27), goal: save.done ? 'The wind is back. The island is yours to explore.' : all ? 'Take the lights to the shrine on Windrest Heights.' : `Find the drifting lights: ${save.found.length} of ${world.lights.length}${waiting.length ? `. Someone is waiting at ${waiting[0].place}.` : ''}` });
    // Step the automatic quality down on slow machines
    slowness = clamp(slowness + (raw > 0.031 ? raw : -raw * 1.5), 0, 9);
    if (settings.quality < 0 && auto > 0 && slowness > 4) { auto--; slowness = 0; resize(); }
  }
}

const breathe = () => new Promise(f => setTimeout(f, 0));
async function load() {
  r = new Renderer($('#view'));
  const begin = $('#begin');
  await breathe();
  world = new World();
  const casting = sculptAll(r, [...['liora', 'fenna', 'maren', 'seraphine'].map(id => ['cast', id]), ...Object.keys(KINDS).map(id => ['creature', id]), ...['Book', 'Spear', 'Sword', 'Bow', 'Arrow', 'Rock'].map(id => ['weapon', id])], location.hash === '#debug' ? null : `fairy-passions-models-${VERSION}`, (n, all) => { begin.textContent = `Waking the island\u2026 ${Math.round(n / all * 100)}%`; });
  casting.catch(() => {}); // reported below
  begin.textContent = 'Planting trees\u2026'; await breathe();
  scene = buildScenery(r, world, QUALITY.at(-1).tufts);
  scene.height = r.texture(N, N, world.h, { type: 'height' }); scene.ground = r.texture(N, N, world.ground);
  scene.noise = r.texture(256, 256, noiseTexture(), { repeat: true, mips: true }); scene.leaf = r.texture(256, 256, leafTexture(), { mips: true });
  ui.setMap(drawMap(world));
  made = await casting; await breathe();
  for (const id of IDS) { figures[id] = new Figure(r, id, made); await breathe(); }
  hero = figures.liora; combat = new Combat(world);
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
  show('gate');
  if (location.hash === '#debug') window.game = { step, combat, fx, figures, key, friends, setShown(id, t) { shown = id; tab = t; ui.character(id, t, combat, () => {}); }, start, title, place, openCharacter, openMap, openMenu, openSettings, show, cam, studio, save: () => save, world, input, settings, resize, r, set hour(h) { hour = h; }, get player() { return player; }, get hero() { return hero; } };
  requestAnimationFrame(t => { last = t; frame(t); });
}
$('#intro').addEventListener('click', () => { if (state === 'intro' && intro?.t > 0.4) endIntro(); });
load().catch(e => { const p = $('#error'); p.hidden = false; p.textContent = /WebGL2/.test(e.message) ? 'Fairy Passions needs WebGL2. Please update your browser or turn on hardware acceleration.' : `The game could not start: ${e.message}`; console.error(e); });
