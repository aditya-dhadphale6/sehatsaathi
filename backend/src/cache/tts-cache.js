// TTS cache: greetings and common replies are identical for thousands of
// users. Cache by (language,text) -> audio. Saves Sarvam credits + latency.
// At scale: Redis + CDN. Interface stays get/set.
const MAX = 200, map = new Map();
function get(key) { const v = map.get(key); if (v) { map.delete(key); map.set(key, v); } return v; }
function set(key, val) { if (map.size >= MAX) map.delete(map.keys().next().value); map.set(key, val); }
module.exports = { get, set, size: () => map.size };
