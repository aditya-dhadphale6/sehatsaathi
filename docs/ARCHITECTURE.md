# Architecture

Zero-dependency Node 18+. No build step. One server, one page, four Sarvam APIs.

```
frontend/   सेहत साथी + ocean (index, css, js/ocean, js/app, PWA shell)
backend/    server.js entry + src/{config,app,routes,sarvam,coach,meals,http}
database/   store.js data API · schema.sql · migrations/ · seed/meals.json
tests/      smoke suite, CI on every push
deploy/     Dockerfile (Render blueprint: ../render.yaml)
docs/       REQUIREMENTS · ARCHITECTURE · DEMO-SCRIPT · SUBMISSION · PROGRESS
```

Flow: phone voice → 16kHz WAV on device → POST /api/stt (Saaras v4,
language auto-detect + health keyterms) → /api/coach (sarvam-105b, doctor
prompt + check-in memory/streak) → /api/tts (Bulbul v3, cached) → spoken reply.
Mayura translate + vegetarian meals + check-ins sit behind the same API.
Red-flag symptoms bypass the LLM to fixed doctor/112 guidance.
Demo mode (no key): browser speech recognition + intent demo coach +
browser voice, so the loop converses end-to-end either way.
Key lives only in backend config from environment, never in frontend/repo.

## Why this shape
Each concern one file, so daily hackathon pushes stay small and reviewable.
Frontend split ocean/app so UI motion and voice logic never tangle.
Demo fallback is a feature: judges must never see a dead screen.
