# 🌿 SehatSaathi — सेहत साथी

**A voice-only health companion in Indian languages, built on Sarvam AI.**
Sarvam Year-End Hackathon (25–30 Dec 2026) · Fitness/Habit track · by Aditya Dhadphale, Pune

**Live:** https://sehatsaathi-1mnl.onrender.com — touch anywhere, he speaks first.
(First load can take ~30s while the free instance wakes.)

India's fitness apps speak English and expect typing. SehatSaathi is for
parents and non-English users who will *talk* but never type: no buttons, no
visible text except सेहत साथी, just a white sky and a blue ocean. पानी ही
जीवन है — water is life, good life is good sehat — so the waves rise when
you speak, swell while he thinks, roll while he answers, like a doctor
taking a history: one acknowledgement, one small step, one gentle question.

## Features
- 🎤 **Voice-only loop** — tap anywhere; he greets first, listens (silence
  auto-stop, tap = "I'm done"), replies in voice, asks the next question
- 🗣️ **Saaras `saaras:v4`** listening with language auto-detection
  (`language_code: unknown` + health keyterms): speak Marathi, he answers
  Marathi — across 11 Indian languages, native script
- 🤖 **Sarvam-105B Conversations** doctor brain: ≤38 spoken words,
  vegetarian-first, never diagnoses; conversation memory (last turns)
- 🔊 **Bulbul `bulbul:v3`** voice (`shubh`), greeting pre-loaded for iOS,
  TTS cache for repeated lines, sentence-by-sentence pipeline so the
  first sentence speaks while the rest is still being synthesised
- 🌐 **Mayura `mayura:v1`** colloquial translation behind the same API
- 👋 **He greets you back**: a returning device hears its real streak in
  his first line, like a doctor who knows you
- 📅 **He remembers**: every voice check-in is stored per device, with sleep
  hours, mood, water glasses, activity minutes and steps pulled from what
  you said (English/Hindi/Marathi, digits or number words, one value per
  day — repeating yourself never double-counts); the coach sees your real
  last-7-days, streak, average sleep, moved days and water, and the weekly
  report speaks your actual numbers
- 🍽️ **Today's plate**: food questions get a real vegetarian plate from the
  meal engine with its protein grams, in your language — fitted to the IST
  clock (breakfast in the morning, dinner at night) and to what you asked
  (protein talk gets the protein ranking, weight-loss talk protein-per-kcal)
- 🩺 **Safety first**: red-flag symptoms (chest pain, breathing trouble,
  fainting, self-harm…) bypass the LLM to fixed doctor/112 guidance
- 🛟 **Demo mode that still converses**: without a Sarvam key the loop runs
  on browser speech recognition + an intent-aware demo coach (full
  Hindi/Marathi/English, native-script lines for all 11) + browser voice —
  the ocean never dead-ends in front of judges
- 📤 **Share + install by voice**: say "दोस्तों को भेजो" / "मित्रांना पाठव" /
  "share" and he asks for one touch, then the phone's share sheet opens
  with your real streak and a link that already speaks your language
  (`?lang=mr-IN`); say "ऐप लगाओ" to install him on the home screen
  (spoken Add-to-Home-Screen guidance where the browser has no prompt)
- 📱 Installable PWA (192/512/maskable icons, Apple touch icon, share
  preview), offline shell with navigation fallback, API never cached

## Sarvam APIs used
| API | Endpoint | Model |
|---|---|---|
| Chat | `POST /v1/chat/completions` | `sarvam-105b-conversations` |
| Speech-to-Text | `POST /speech-to-text` | `saaras:v4` (auto-detect + keyterms) |
| Text-to-Speech | `POST /text-to-speech` | `bulbul:v3` |
| Translate | `POST /translate` | `mayura:v1` (modern-colloquial) |

Auth: `api-subscription-key` header (docs.sarvam.ai). Key stays server-side,
never in the browser or repo. Design: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) ·
[docs/SYSTEM-DESIGN.md](docs/SYSTEM-DESIGN.md) · [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md)

## Run
```bash
cp .env.example .env   # paste SARVAM_API_KEY from https://indus.sarvam.ai/key-management
npm start              # http://localhost:4173  (no key = demo mode, still converses)
npm test               # 87-check test suite, no key needed
```
Zero dependencies — Node 18+ only.

## Deploy
- **Render:** New Web Service → this repo → `render.yaml` is auto-detected →
  set `SARVAM_API_KEY` in Environment → deploy, Auto-Deploy on.
  Health check `/api/health` (reports `mode: sarvam | demo` honestly).
- **Docker:** `docker build -f deploy/Dockerfile -t sehatsaathi . && docker run -p 4173:4173 -e SARVAM_API_KEY=... sehatsaathi`
- **Any Node host:** `SARVAM_API_KEY=... npm start`

## Live verification log
- 25 Dec: chat Hindi + Marathi 200 · Bulbul TTS 200 WAV · Mayura 200 ·
  Saaras transcribed TTS Hindi back exactly
- 26 Dec: re-verified all four with the exact payloads the server ships —
  chat Marathi doctor reply, Bulbul with current `language_code` field,
  Saaras `unknown` auto-detect + keyterms round-trip (hi-IN, probability 1),
  Mayura auto-source Tamil

## Roadmap (hackathon days)
- 25 Dec: ocean UI, doctor voice loop, four Sarvam APIs, PWA ✅
- 26 Dec: language auto-switch fixed, demo-mode browser ears, check-in
  memory + real weekly streak, red-flag safety, structured sleep/mood
  extraction, today's-plate meal replies, 60 tests ✅
- 27 Dec: returning-user greeting (he remembers your streak), speech-safe
  LLM replies, water/activity/steps check-in extraction with per-day dedup,
  clock- and goal-aware meal plates, 72 tests ✅
- 28 Dec: sentence-by-sentence TTS pipeline (first sentence speaks while
  the rest synthesises), 87 tests ✅
- 29 Dec: demo video, submission write-up
- 30 Dec: submit

## Structure
```
frontend/   ocean UI, voice loop, PWA — no buttons, only सेहत साथी
backend/    API server: Sarvam client, doctor coach, meals, security
database/   store API (check-ins, streak stats), Postgres schema, seed data
tests/      87-check smoke suite
deploy/     Dockerfile · render.yaml blueprint at root
docs/       requirements, architecture, system design, demo + submission
```

*Not medical advice. For pain, injury or worrying symptoms, see a doctor.*
