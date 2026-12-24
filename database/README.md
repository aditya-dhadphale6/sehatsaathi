# Database
- `store.js` — the only data API backend code may call.
- `schema.sql` / `migrations/` — production Postgres schema, mirrored by the JSON store.
- `seed/meals.json` — vegetarian meal data (content, not code).
- `data/` — runtime JSON, gitignored, never committed.
