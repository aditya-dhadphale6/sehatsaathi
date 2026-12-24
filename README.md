# 🌿 SehatSaathi — सेहत साथी

**Voice-first fitness & habit coach in Indian languages, built on Sarvam AI.**
Sarvam Year-End Hackathon (25–30 Dec 2026) · Fitness/Habit track · by Aditya Dhadphale, Pune

India's fitness apps speak English. SehatSaathi speaks *your* language — talk to your coach in Hindi, Marathi, Tamil, Telugu, Bengali, Kannada, Malayalam, Gujarati, Punjabi, Odia or English, by voice or text, and hear the reply spoken back.

## Features
- ✅ Daily habit tracker with streaks (localStorage, works offline)
- 🎤 Voice input (Web Speech API) + 🔊 spoken replies
- 🤖 AI coach that knows today's habits/streak and gives one small, winnable step
- 🌐 11 Indian languages, native script replies
- 🛟 Graceful **demo mode** without an API key (built-in Hindi/Marathi/English coach)

## Sarvam APIs used
| API | Endpoint | Model |
|---|---|---|
| Chat | `POST /v1/chat/completions` | `sarvam-105b-conversations` |
| Text-to-Speech | `POST /text-to-speech` | `bulbul:v3` |
| Translate | `POST /translate` | `mayura:v1` (colloquial) |

Auth: `api-subscription-key` header (docs.sarvam.ai). Key stays server-side, never in the browser.

## Run
```bash
cp .env.example .env   # paste SARVAM_API_KEY from https://indus.sarvam.ai/key-management
npm start              # http://localhost:4173  (no key = demo mode)
npm test               # smoke test
```
Zero dependencies — Node 18+ only.

## Architecture
`public/index.html` (tracker + voice UI) → `server.js` (`/api/coach`, `/api/tts`, `/api/translate`, `/api/health`) → Sarvam APIs, with demo fallback on any failure so the demo never breaks.

## Roadmap (hackathon days)
- 25 Dec: MVP — tracker, coach, TTS, demo mode ✅
- 26 Dec: Saaras STT voice input via Sarvam (replace Web Speech), weekly report
- 27 Dec: WhatsApp-style daily check-in, meal suggestions (vegetarian-first)
- 28 Dec: Streak sharing card, PWA install
- 29 Dec: Polish, demo video, submission write-up
- 30 Dec: Submit

*Not medical advice. For pain or injury, see a doctor.*
