# Fairy Passions

**Version 0.6 (The Name of the Wind)** by Bihune Games

An open-world adventure for the browser. The wind has stopped on Aurel Isle, and Liora, Warden of the First Wind, goes out to bring back the twelve lights that kept it blowing. The trail leads across the strait, to a coast where it snows in summer.

No libraries and no build step. Rendering is plain WebGL2; the island, the characters, textures, sound and music are generated in code, and the studio logo is the only picture that is not. A service worker (`sw.js`) makes it installable and playable offline.

## What is in this version

- Two lands: Aurel Isle and the coast of Caldmere, with a ferry between them
- Weathervale, a town with a mill, an inn, a shop, a forge and eight people to talk to
- Saltmere, a harbour town, the White Court, the Storm Gate and the Still Eye on the mainland, with seven more people, snow and thunder
- A story in eight chapters, ten side quests, six companion quests and two notice boards with bounties
- 40 chests, herbs and ore to gather, wisps to follow, inscribed stones, and seals that answer to one element each
- Cooking, buying and selling, and nine weapon grades
- Cliffs, lakes, ruins, a shrine and a day that turns to night (20 minutes)
- Walking, sprinting, jumping, climbing, swimming, and gliding on wings of light
- Ten playable characters, four of whom travel together (choose them with P). Liora starts; three join when you talk to them, six after a quest of their own:

| Character | Element | Weapon | Where |
| --- | --- | --- | --- |
| Liora | Gale | Sword | From the start |
| Fenna | Bloom | Bow | Lighthouse Meadow |
| Seraphine | Ember | Spear | Vesper Ruins |
| Maren | Tide | Book | Mirror Lake |
| Brisa | Ember | Greatsword | The road by the lighthouse, quest |
| Nerys | Tide | Bow | North shore of Mirror Lake, quest |
| Odile | Storm | Book | Western heights, quest |
| Yselle | Frost | Sword | Eastern shore, quest |
| Raika | Storm | Spear | Foot of the Lone Needle, quest |
| Isolde | Frost | Greatsword | Western cliffs, quest |

- Combat with combos, heavy attacks, plunges, dodges, a skill and a burst for each character, energy, levels up to 30
- Six elements with eleven reactions, from Scald to Livewire, and Shatter for heavy blows on ice. The handbook lists them
- Seven kinds of enemies in twenty camps: Bramblekin, Hollow Guard (break its shield or strike from behind), Cindermoth and Cairn; Rimefang, Stormkite and Muffled One on the mainland
- Three bosses with three phases each. They return a day after their chapter is over
- Twelve lights to find, nine waystones that heal and let you travel, updrafts
- Quest log, bag, handbook, map, character screens, settings, three journeys that save by themselves

Saves from versions 0.2 to 0.4 keep their progress and companions. Those from 0.2 start the story from its first chapter.

## Controls

| Action | Keyboard and mouse | Gamepad |
| --- | --- | --- |
| Move / look | WASD / mouse | Left / right stick |
| Attack; hold for a heavy attack or to aim the bow | Left button | RT |
| Skill / burst | E / Q | RB / LB |
| Dodge; hold to sprint | Shift or right button | X |
| Change character | 1 to 4 | D-pad |
| Jump; again in the air to glide; leap while climbing | Space | A |
| Plunge | Attack in the air | RT in the air |
| Walk slowly | Ctrl or Z | |
| Let go, fold wings | X | B |
| Interact, talk | F | Y |
| Characters / map | C / M | Right stick press / Back |
| Quests / bag / party / follow the next quest | J / I / P / V | |
| Menu | Esc | Start |
| Music / all sound | B / N | |

Walk into a cliff to climb it. Touch controls appear on phones and tablets.

## Run locally

Double-click `play.bat`, or run `npx serve`. Opening `index.html` directly will not work, because modules and service workers need a web server.

## Where things are

- `js/world.js`: terrain, places, collisions; `js/scenery.js` builds the matching meshes and textures
- `js/player.js`: movement rules; `js/actor.js`: poses, leg and arm IK, springy hair, cloth and body
- `js/combat.js`: all rules of a fight, enemies and camps, without drawing; `js/moves.js`: timing and poses of attacks
- `js/cast.js`: numbers and texts of the characters; one file for each of them, such as `js/liora.js`: how she looks
- `js/sculpt.js`: modelling tools (distance shapes, fitted cloth, locks of hair); `js/body.js`: the body all characters share; `js/wardrobe.js`: hair and clothes to reuse; `js/face.js` paints the faces; `js/soft.js`: the soft parts of the body that swing on springs
- `js/weapons.js`, `js/creatures.js`: weapon and enemy models; `js/builder.js` makes all models in workers, `js/figures.js` keeps them
- `js/music.js`: the five pieces of music as notes, and which one plays when; `js/audio.js` plays them and makes every other sound
- `js/effects.js`: slashes, sparks, numbers and health bars
- `js/shaders.js`, `js/gl.js`: drawing; `js/daylight.js`: colours over the day
- `js/places.js`: where everything in town and on the island stands; `js/town.js`: its models; `js/things.js`: what one can touch, people and hens
- `js/mainland.js`, `js/coast.js`, `js/coasttown.js`, `js/coastpeople.js`, `js/beasts.js`: terrain, places, buildings, people and enemies of the mainland. It is a second map, made in the background and entered in `voyage()` in `js/main.js`
- `js/quests.js`: quests, bag and trade, without drawing; `js/items.js`: items, recipes and prices; `js/folk.js`: what people say; `js/people.js`: how they look
- `js/screens.js`: quest log, bag, shop, cooking, forge, journeys and handbook
- `js/ui.js`, `index.html`, `style.css`: menus and display

When you add or remove files, update the list in `sw.js` and bump its cache version. The version shown on the title screen is `VERSION` in `js/main.js`. Finished models are cached under that version, so raise it when a model changes. Opening the game with `#debug` skips that cache.

## Tests

```
node --test
```

`tests/cast1` to `cast4` check the character models; they are separate files so that node runs them at the same time.
