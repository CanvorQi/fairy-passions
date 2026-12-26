# Fairy Passions

**Version 0.3 (The Twelve Lights)** by Bihune Games

An open-world adventure for the browser. The wind has stopped on Aurel Isle, and Liora, Warden of the First Wind, goes out to bring back the twelve lights that kept it blowing.

No libraries and no build step. Rendering is plain WebGL2; the island, the characters, textures, sound and music are generated in code, and the studio logo is the only picture that is not. A service worker (`sw.js`) makes it installable and playable offline.

## What is in this version

- Weathervale, a town with a mill, an inn, a shop, a forge and eight people to talk to
- A story in four chapters, six side quests and a notice board with bounties
- 22 chests, herbs and ore to gather, wisps to follow, inscribed stones, and seals that answer to one element each
- Cooking, buying and selling, and six weapon grades
- One island with cliffs, a lake, ruins, a shrine and a day that turns to night (20 minutes)
- Walking, sprinting, jumping, climbing, swimming, and gliding on wings of light
- Four playable characters. Liora starts; the others wait on the island and join when you talk to them:

| Character | Element | Weapon | Where |
| --- | --- | --- | --- |
| Liora | Gale | Sword | From the start |
| Fenna | Bloom | Bow | Lighthouse Meadow |
| Seraphine | Ember | Spear | Vesper Ruins |
| Maren | Tide | Book | Mirror Lake |

- Combat with combos, heavy attacks, plunges, dodges, a skill and a burst for each character, energy, levels up to 20
- Reactions: Ember and Tide make Scald, Ember and Bloom Wildfire, Tide and Bloom Overgrowth, and Gale scatters any of them
- Four enemies in ten camps: Bramblekin, Hollow Guard (break its shield or strike from behind), Cindermoth and Cairn
- Twelve lights to find, four waystones that heal and let you travel, updrafts
- Quest log, bag, handbook, map, character screens, settings, three journeys that save by themselves

Saves from version 0.2 keep their lights, level and companions, and start the story from its first chapter.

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
| Quests / bag / follow the next quest | J / I / V | |
| Menu | Esc | Start |
| Music / all sound | B / N | |

Walk into a cliff to climb it. Touch controls appear on phones and tablets.

## Run locally

Double-click `play.bat`, or run `npx serve`. Opening `index.html` directly will not work, because modules and service workers need a web server.

## Where things are

- `js/world.js`: terrain, places, collisions; `js/scenery.js` builds the matching meshes and textures
- `js/player.js`: movement rules; `js/actor.js`: poses, leg and arm IK, springy hair and cloth
- `js/combat.js`: all rules of a fight, enemies and camps, without drawing; `js/moves.js`: timing and poses of attacks
- `js/cast.js`: numbers and texts of the characters; `js/liora.js`, `fenna.js`, `seraphine.js`, `maren.js`: how they look
- `js/sculpt.js`: modelling tools (distance shapes, fitted cloth, locks of hair); `js/body.js`: the body all characters share; `js/wardrobe.js`: hair and clothes to reuse; `js/face.js` paints the faces
- `js/weapons.js`, `js/creatures.js`: weapon and enemy models; `js/builder.js` makes all models in workers, `js/figures.js` keeps them
- `js/effects.js`: slashes, sparks, numbers and health bars
- `js/shaders.js`, `js/gl.js`: drawing; `js/daylight.js`: colours over the day
- `js/places.js`: where everything in town and on the island stands; `js/town.js`: its models; `js/things.js`: what one can touch, people and hens
- `js/quests.js`: quests, bag and trade, without drawing; `js/items.js`: items, recipes and prices; `js/folk.js`: what people say; `js/people.js`: how they look
- `js/screens.js`: quest log, bag, shop, cooking, forge, journeys and handbook
- `js/ui.js`, `index.html`, `style.css`: menus and display

When you add or remove files, update the list in `sw.js` and bump its cache version. The version shown on the title screen is `VERSION` in `js/main.js`. Finished models are cached under that version, so raise it when a model changes. Opening the game with `#debug` skips that cache.

## Tests

```
node --test
```
