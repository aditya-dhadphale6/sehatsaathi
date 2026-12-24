-- SehatSaathi production schema (Postgres). The JSON store in store.js
-- mirrors these tables 1:1 so migration is a swap, not a rewrite.
CREATE TABLE users (
  id TEXT PRIMARY KEY, name TEXT, language TEXT DEFAULT 'hi-IN',
  goal TEXT DEFAULT 'balanced', created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE checkins (
  id BIGSERIAL PRIMARY KEY, user_id TEXT REFERENCES users(id),
  mood TEXT, sleep_hours REAL, water_glasses INT, activity TEXT,
  note TEXT, at TIMESTAMPTZ DEFAULT now());
CREATE TABLE conversations (
  id BIGSERIAL PRIMARY KEY, user_id TEXT REFERENCES users(id),
  turns JSONB NOT NULL, at TIMESTAMPTZ DEFAULT now());
CREATE TABLE habits (
  id BIGSERIAL PRIMARY KEY, user_id TEXT REFERENCES users(id),
  name TEXT NOT NULL, streak INT DEFAULT 0, last_done DATE);
