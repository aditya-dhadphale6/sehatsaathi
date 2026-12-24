// Structured logs + in-process metrics. At scale this exports to
// Prometheus/OpenTelemetry; the call sites never change.
const counters = new Map(), latencies = new Map();
function inc(name, by = 1) { counters.set(name, (counters.get(name) || 0) + by); }
function observe(name, ms) { const a = latencies.get(name) || []; a.push(ms);
  if (a.length > 500) a.shift(); latencies.set(name, a); }
function log(level, msg, fields = {}) {
  console.log(JSON.stringify({ ts: new Date().toISOString(), level, msg, ...fields })); }
function snapshot() { const out = { counters: Object.fromEntries(counters), latency_ms: {} };
  for (const [k, a] of latencies) { const s = [...a].sort((x, y) => x - y);
    out.latency_ms[k] = { n: a.length, p50: s[Math.floor(s.length * .5)] || 0,
      p95: s[Math.floor(s.length * .95)] || 0 }; }
  return out; }
module.exports = { inc, observe, log, snapshot };
