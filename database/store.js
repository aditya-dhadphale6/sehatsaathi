// SehatSaathi data layer.
// Today: zero-dependency JSON store (hackathon deploy has no DB server).
// Tomorrow: swap this file for Postgres using database/schema.sql —
// callers only use addCheckin/listCheckins/stats/addConversation.
const fs = require('fs'), path = require('path');
const DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILE = path.join(DIR, 'sehatsaathi.json');
function load() { try { const db = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    return { users: db.users || {}, checkins: db.checkins || [], conversations: db.conversations || [] }; }
  catch { return { users: {}, checkins: [], conversations: [] }; } }
function save(db) { fs.mkdirSync(DIR, { recursive: true });
  const tmp = FILE + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1)); fs.renameSync(tmp, FILE); } // atomic: a crash never halves the file
// Allowlisted fields only: a client entry can never override id/userId/at
// or stuff arbitrary blobs into the store.
// A spoken check-in is free text; pull the two numbers the weekly report
// speaks (sleep hours, mood) out of it in English/Hindi/Marathi, so memory
// is structured without ever asking the user to fill a form.
const NUM_WORDS = { 'एक':1,'दो':2,'तीन':3,'चार':4,'पाँच':5,'पाच':5,'छह':6,'सहा':6,'सात':7,'आठ':8,'नौ':9,'नऊ':9,'दस':10,'दहा':10,
  one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10 };
function extractCheckin(text) { const m = String(text || '').toLowerCase(), out = {};
  const sleep = m.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|घंटे|घंटा|तास)/)
    || m.match(new RegExp('(' + Object.keys(NUM_WORDS).join('|') + ')\\s*(?:घंटे|घंटा|तास|hours?)'));
  if (sleep) { const v = NUM_WORDS[sleep[1]] ?? parseFloat(sleep[1]);
    if (v > 0 && v <= 24) out.sleep_hours = v; }
  // Water: litres first (1 litre ≈ 4 glasses), then glasses, digits or words.
  const litre = m.match(/(\d+(?:\.\d+)?)\s*(?:litres?|liters?|लीटर|लिटर)/);
  const glass = m.match(/(\d+(?:\.\d+)?)\s*(?:glasses|glass|गिलास|ग्लास)/)
    || m.match(new RegExp('(' + Object.keys(NUM_WORDS).join('|') + ')\\s*(?:गिलास|ग्लास|glasses|glass)'));
  if (litre) out.water_glasses = Math.round(parseFloat(litre[1]) * 4);
  else if (glass) { const v = NUM_WORDS[glass[1]] ?? parseFloat(glass[1]);
    if (v > 0 && v <= 30) out.water_glasses = v; }
  // Activity: minutes mentioned (sleep is hours, so minutes = movement),
  // and steps. "Workout done" style phrases count as a moved day too.
  const mins = m.match(/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|मिनट|मिनिटं|मिनिट)/)
    || m.match(new RegExp('(' + Object.keys(NUM_WORDS).join('|') + ')\\s*(?:मिनट|मिनिटं|minutes?)'));
  if (mins) { const v = NUM_WORDS[mins[1]] ?? parseFloat(mins[1]);
    if (v > 0 && v <= 600) out.activity_minutes = v; }
  const steps = m.match(/([\d,]{3,7})\s*(?:steps|कदम|पावलं|पावले)/);
  if (steps) { const v = parseInt(steps[1].replace(/,/g, ''), 10);
    if (v > 0 && v <= 100000) out.steps = v; }
  if (/(workout|walk|gym|exercise|वर्कआउट|वॉक|व्यायाम|चालणं).{0,24}(done|complete|finished|किया|केला|झाला|झालं|हो गया|पूर्ण)/.test(m)
    || out.activity_minutes || (out.steps && out.steps >= 1000)) out.moved = true;
  if (/tired|exhaust|थक|थकलो|थकवा/.test(m)) out.mood = 'tired';
  else if (/stressed|anxious|तनाव|टेंशन|चिंता/.test(m)) out.mood = 'stressed';
  else if (/great|good|fresh|बढ़िया|अच्छा|छान|मस्त|ताज/.test(m)) out.mood = 'good';
  else if (/low|sad|उदास|वाईट|बेकार/.test(m)) out.mood = 'low';
  return out; }
function cleanEntry(entry) { const e = entry && typeof entry === 'object' ? entry : {};
  const out = {};
  if (e.text != null) out.text = String(e.text).slice(0, 300);
  if (e.language != null) out.language = String(e.language).slice(0, 8);
  if (e.source != null) out.source = String(e.source).slice(0, 16);
  if (e.mood != null) out.mood = String(e.mood).slice(0, 32);
  if (Number.isFinite(e.sleep_hours)) out.sleep_hours = Math.max(0, Math.min(24, e.sleep_hours));
  for (const [k, max] of [['water_glasses', 30], ['activity_minutes', 600], ['steps', 100000]])
    if (Number.isFinite(e[k])) out[k] = Math.max(0, Math.min(max, e[k]));
  if (e.moved === true) out.moved = true;
  const found = extractCheckin(out.text);
  for (const k of ['sleep_hours', 'water_glasses', 'activity_minutes', 'steps'])
    if (out[k] == null && found[k] != null) out[k] = found[k];
  if (!out.moved && found.moved) out.moved = true;
  if (!out.mood && found.mood) out.mood = found.mood;
  return out; }
function addCheckin(userId, entry) { const db = load();
  const row = { ...cleanEntry(entry), id: Date.now(), userId, at: new Date().toISOString() };
  db.checkins.push(row);
  if (db.checkins.length > 5000) db.checkins = db.checkins.slice(-5000); // bounded store
  save(db); return row; }
function listCheckins(userId, limit = 30) { return load().checkins
  .filter(c => c.userId === userId).slice(-limit).reverse(); }
const istDay = d => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
// Real numbers for the weekly report + coach memory: last-7-days volume,
// active days, and the current streak (IST days, today or yesterday counts).
function stats(userId) { const mine = load().checkins.filter(c => c.userId === userId);
  const today = istDay(Date.now()), days = new Set(mine.map(c => istDay(c.at)));
  const weekAgo = Date.now() - 7 * 864e5;
  const last7 = mine.filter(c => new Date(c.at).getTime() >= weekAgo);
  let streak = 0; const cursor = new Date(today + 'T12:00:00+05:30');
  if (!days.has(istDay(cursor))) cursor.setDate(cursor.getDate() - 1); // streak survives until end of today
  while (days.has(istDay(cursor))) { streak++; cursor.setDate(cursor.getDate() - 1); }
  // One value per IST day: every spoken turn is stored, so repeating
  // "सात घंटे सोया" twice must not count as two nights. Sleep takes the
  // latest report of the day; water/activity are cumulative, so the day's
  // maximum is the truest total.
  const perDay = (key, pick) => { const byDay = {};
    for (const c of last7) if (Number.isFinite(c[key])) byDay[istDay(c.at)] = pick(byDay[istDay(c.at)], c[key]);
    return Object.values(byDay); };
  const sleeps = perDay('sleep_hours', (old, v) => v);
  const waters = perDay('water_glasses', (old, v) => Math.max(old || 0, v));
  const activity = perDay('activity_minutes', (old, v) => Math.max(old || 0, v));
  const avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  return { total: mine.length, last7: last7.length,
    activeDays7: new Set(last7.map(c => istDay(c.at))).size, streak,
    sleepAvg7: avg(sleeps), sleepNights7: sleeps.length,
    waterAvg7: avg(waters),
    workoutDays7: new Set(last7.filter(c => c.moved).map(c => istDay(c.at))).size,
    activityMin7: activity.reduce((a, b) => a + b, 0) }; }
function addConversation(userId, turns) { const db = load();
  const row = { id: Date.now(), userId, at: new Date().toISOString(), turns };
  db.conversations.push(row); save(db); return row; }
module.exports = { addCheckin, listCheckins, stats, addConversation, extractCheckin };
