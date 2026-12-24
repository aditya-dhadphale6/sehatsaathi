// SehatSaathi data layer.
// Today: zero-dependency JSON store (hackathon deploy has no DB server).
// Tomorrow: swap this file for Postgres using database/schema.sql —
// callers only use addCheckin/listCheckins/addConversation, nothing else.
const fs = require('fs'), path = require('path');
const DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const FILE = path.join(DIR, 'sehatsaathi.json');
function load() { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); }
  catch { return { users: {}, checkins: [], conversations: [] }; } }
function save(db) { fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 1)); }
function addCheckin(userId, entry) { const db = load();
  const row = { id: Date.now(), userId, at: new Date().toISOString(), ...entry };
  db.checkins.push(row); save(db); return row; }
function listCheckins(userId, limit = 30) { return load().checkins
  .filter(c => c.userId === userId).slice(-limit).reverse(); }
function addConversation(userId, turns) { const db = load();
  const row = { id: Date.now(), userId, at: new Date().toISOString(), turns };
  db.conversations.push(row); save(db); return row; }
module.exports = { addCheckin, listCheckins, addConversation };
