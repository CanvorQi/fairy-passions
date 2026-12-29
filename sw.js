// Offline support. Online players always get the latest files; the cache is the fallback.
// Paths are relative so the game works from any GitHub Pages sub-folder.
const PREFIX = 'fairy-passions-';
const CACHE = PREFIX + '0.6.0';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'icon-512.png', 'img/emblem.webp', 'img/lettering.webp',
  'js/actor.js', 'js/audio.js', 'js/beasts.js', 'js/body.js', 'js/brisa.js', 'js/builder.js', 'js/cast.js', 'js/coast.js', 'js/coastpeople.js', 'js/coasttown.js', 'js/combat.js', 'js/creatures.js', 'js/daylight.js', 'js/effects.js', 'js/face.js', 'js/fenna.js', 'js/figures.js', 'js/folk.js', 'js/gl.js', 'js/input.js', 'js/intro.js', 'js/isolde.js', 'js/items.js', 'js/liora.js', 'js/main.js', 'js/mainland.js', 'js/maren.js', 'js/math.js', 'js/moves.js', 'js/music.js', 'js/nerys.js', 'js/odile.js', 'js/people.js', 'js/places.js', 'js/player.js', 'js/quests.js', 'js/raika.js', 'js/scenery.js', 'js/screens.js', 'js/sculpt.js', 'js/seraphine.js', 'js/settings.js', 'js/shaders.js', 'js/soft.js', 'js/things.js', 'js/town.js', 'js/ui.js', 'js/wardrobe.js', 'js/weapons.js', 'js/world.js', 'js/yselle.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  // Other projects on the same github.io origin share this storage: only touch our own caches
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request.url, { cache: 'no-cache' });
      if (fresh.ok) {
        e.waitUntil(cache.put(request.url, fresh.clone()));
        return fresh;
      }
      return (await cache.match(request, { ignoreSearch: true })) || fresh;
    } catch {
      return (await cache.match(request, { ignoreSearch: true })) || Response.error();
    }
  })());
});
