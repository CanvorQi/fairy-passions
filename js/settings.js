// Player preferences, kept separately from the save.
const KEY = 'fairy-passions.settings';
const DEFAULTS = { music: 6, effects: 8, quality: -1, look: 5, invert: 0, body: 1 };
export const QUALITY = [
  { name: 'Low', scale: 0.7, samples: 0, tufts: 14000, range: 40, shadow: 1024 },
  { name: 'Medium', scale: 1, samples: 2, tufts: 32000, range: 54, shadow: 2048 },
  { name: 'High', scale: 1.5, samples: 4, tufts: 64000, range: 70, shadow: 3072 },
];

export function loadSettings() {
  const s = { ...DEFAULTS };
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k of Object.keys(DEFAULTS)) if (Number.isFinite(saved[k])) s[k] = Math.round(saved[k]);
  } catch { /* unreadable settings: use the defaults */ }
  const int = (v, a, b) => Math.max(a, Math.min(b, v));
  s.music = int(s.music, 0, 10); s.effects = int(s.effects, 0, 10); s.look = int(s.look, 1, 10); s.invert = int(s.invert, 0, 1); s.body = int(s.body, 0, 1); s.quality = int(s.quality, -1, QUALITY.length - 1);
  return s;
}
export function saveSettings(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage may be blocked */ } }

// Rows for the settings screen; adj(+1 / -1) changes the value
export function settingsRows(s, applied) {
  const range = (key, a, b) => d => { s[key] = (s[key] - a + d + b - a + 1) % (b - a + 1) + a; saveSettings(s); applied(); };
  const rows = [
    { label: 'Music', value: () => s.music || 'Off', adj: range('music', 0, 10) },
    { label: 'Sound effects', value: () => s.effects || 'Off', adj: range('effects', 0, 10) },
    { label: 'Graphics', value: () => QUALITY[s.quality]?.name || 'Automatic', adj: range('quality', -1, QUALITY.length - 1) },
    { label: 'Camera speed', value: () => s.look, adj: range('look', 1, 10) },
    { label: 'Invert camera', value: () => (s.invert ? 'On' : 'Off'), adj: range('invert', 0, 1) },
    { label: 'Body physics', value: () => (s.body ? 'On' : 'Off'), adj: range('body', 0, 1) },
  ];
  if (document.fullscreenEnabled) rows.push({ label: 'Full screen', value: () => (document.fullscreenElement ? 'On' : 'Off'), adj: () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); } });
  return rows;
}
