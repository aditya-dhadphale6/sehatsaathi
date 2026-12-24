# 🌿 SehatSaathi — सेहत साथी

**Voice-first fitness & habit coach in Indian languages, built on Sarvam AI.**
Sarvam Year-End Hackathon (25–30 Dec 2026) · Fitness/Habit track · by Aditya Dhadphale, Pune

India's fitness apps speak English. SehatSaathi speaks *your* language — talk to your coach in Hindi, Marathi, Tamil, Telugu, Bengali, Kannada, Malayalam, Gujarati, Punjabi, Odia or English, by voice or text, and hear the reply spoken back.

## Features
- ✅ Daily habit tracker with streaks, best streak & 7-day report (localStorage, offline-first PWA)
- 🎤 Real voice input via **Sarvam Saaras** (MediaRecorder → `/api/stt`), browser-voice fallback
- 🔊 Spoken replies via **Bulbul** TTS, auto-listen toggle
- 🤖 **Sarvam-105B Conversations** coach that knows today's habits, streak & last 7 days — one small, winnable step, vegetarian-first meals, weekly report
- 💬 Conversation memory (last 6 turns) + one-tap check-in chips
- 📸 Downloadable streak share card (1080×1080 PNG)
- 🌐 11 Indian languages, native-script replies
- 🛟 Graceful **demo mode** without an API key (intent-aware Hindi/Marathi/English coach) — the demo never breaks

## Sarvam APIs used
| API | Endpoint | Model |
|---|---|---|
| Chat | `POST /v1/chat/completions` | `sarvam-105b-conversations` |
| Speech-to-Text | `POST /speech-to-text` | `saaras:v4` |
| Text-to-Speech | `POST /text-to-speech` | `bulbul:v3` |
| Translate | `POST /translate` | `mayura:v1` (colloquial) |

Auth: `api-subscription-key` header (docs.sarvam.ai). Key stays server-side, never in the browser.
Design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Live verified
Chat, Bulbul TTS and Mayura translate verified live against Sarvam APIs (25 Dec 2026). Demo mode fallback keeps the product working without a key.

## Run
```bash
cp .env.example .env   # paste SARVAM_API_KEY from https://indus.sarvam.ai/key-management
npm start              # http://localhost:4173  (no key = demo mode)
npm test               # 23-check test suite
```
Zero dependencies — Node 18+ only.

## Roadmap (hackathon days)
- 25 Dec: MVP + Saaras voice input, weekly report, PWA, share card ✅
- 26 Dec: Live Sarvam key verification, streaming voice polish
- 27 Dec: WhatsApp-style daily check-in flow
- 28 Dec: Deploy public demo link
- 29 Dec: Demo video, submission write-up
- 30 Dec: Submit

*Not medical advice. For pain or injury, see a doctor.*

## Deploy (one click)
- **Render:** New Web Service → this repo → `render.yaml` is auto-detected → set `SARVAM_API_KEY` env var → deploy. Health check `/api/health`.
- **Docker:** `docker build -t sehatsaathi . && docker run -p 4173:4173 -e SARVAM_API_KEY=... sehatsaathi`
- **Any Node host:** `SARVAM_API_KEY=... npm start` (zero dependencies, Node 18+).
Without a key the app runs in full demo mode — it never breaks in front of judges.

## Live verification log
- Chat sarvam-105b-conversations: 200 Hindi + Marathi
- TTS bulbul:v3: 200 WAV
- Translate mayura:v1: 200 (mode modern-colloquial)
- STT saaras:v4: 200 — TTS-generated Hindi audio transcribed back exactly:
  "आज मैंने 20 मिनट वॉक किया और 2 लीटर पानी पिया।"

## Structure
```
frontend/   ocean UI, voice loop, PWA — no buttons, only सेहत साथी
backend/    API server: Sarvam client, doctor coach, meals, security
database/   store API, Postgres schema + migrations, seed data
tests/      28-check smoke suite, CI on every push
deploy/     Dockerfile · render.yaml blueprint at root
docs/       requirements, architecture, demo script, submission checklist
```
Run: `npm start` · Test: `npm test` · Live Sarvam: set `SARVAM_API_KEY`.
