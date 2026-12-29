// Runs in a worker: sculpts one model per message, so that several can be made at the same time.
// Finished models are kept in the browser's cache, which makes the next start much shorter.
import { CAST } from './cast.js';
import { PEOPLE as TOWN } from './people.js';
import { COASTPEOPLE } from './coastpeople.js';
import { buildWeapon } from './weapons.js';
import { buildCreature } from './creatures.js';
import { Mainland } from './mainland.js';

const PEOPLE = { ...TOWN, ...COASTPEOPLE };

onmessage = async ({ data: { type, id, store } }) => {
  const key = new URL(`model-${type}-${id}`, location.href).href;
  let cache = null, data, index;
  try {
    cache = store && await caches.open(store);
    const kept = cache && await cache.match(key);
    if (kept) { const b = await kept.arrayBuffer(), n = new Uint32Array(b, 0, 1)[0]; data = new Float32Array(b.slice(4, 4 + n * 4)); index = new Uint32Array(b.slice(4 + n * 4)); }
  } catch { cache = null; }
  if (!data && type === 'land') { const w = new Mainland(); data = w.h; index = new Uint32Array(w.ground.buffer); try { await cache?.put(key, new Response(new Blob([new Uint32Array([data.length]), data, index]))); } catch { /* as below */ } }
  if (!data) {
    ({ data, index } = type === 'cast' ? CAST[id].build() : type === 'folk' ? PEOPLE[id].build() : type === 'weapon' ? buildWeapon(id) : buildCreature(id));
    try { await cache?.put(key, new Response(new Blob([new Uint32Array([data.length]), data, index]))); } catch { /* no room: build it again next time */ }
  }
  const from = { cast: CAST, folk: PEOPLE }[type]?.[id].rig, rig = from ? { chains: from.chains, count: from.count, soft: from.soft } : null;
  postMessage({ type, id, data, index, rig }, [data.buffer, index.buffer]);
};
