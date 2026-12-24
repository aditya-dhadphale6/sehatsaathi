# SehatSaathi — System Design

## Problem
India's fitness apps assume English, typing, and a gym. Most Indians think, speak
and stay motivated in Hindi, Marathi, Tamil, Telugu… SehatSaathi is a voice-first
habit coach that speaks the user's language back — literally.

## Architecture
```
┌──────────────────────────── Browser / PWA ────────────────────────────┐
│ Habit tracker (localStorage) · 7-day report · streak + share card     │
│ Chat UI + quick chips · MediaRecorder mic · speechSynthesis fallback  │
│ Service worker: shell cached offline, /api/* always network           │
└───────────────────────────────┬───────────────────────────────────────┘
                                │ same-origin JSON / raw audio
┌───────────────────────────────▼───────────────────────────────────────┐
│ server.js — zero-dependency Node 18+ (one file, deploy anywhere)      │
│  POST /api/coach      context + history → Sarvam-105B Conversations   │
│  POST /api/stt        raw audio → multipart → Saaras v4                │
│  POST /api/tts        text → Bulbul v3 (base64 wav)                   │
│  POST /api/translate  Mayura v1, colloquial                           │
│  GET  /api/health     mode + languages + models                       │
│  Guards: body caps, 60 req/min/IP, 25s upstream timeout, CSP,        │
│  no key/error leakage, demo fallback on ANY upstream failure          │
└───────────────────────────────┬───────────────────────────────────────┘
                                │ api-subscription-key (server-side only)
                        api.sarvam.ai
```

## Key design decisions
1. **Voice loop, not a chatbot bolted on.** Speak (Saaras) → coach reasons with
   today's habits/streak/7-day history in context (105B Conversations, chosen
   over 105B: no reasoning latency, built for dialogue) → reply spoken back
   (Bulbul). Text is the fallback, not the product.
2. **Demo mode is a feature, not a stub.** No key / Sarvam down / venue Wi-Fi
   dead → intent-aware local coach (tired/meal/workout/sleep/water/weekly) in
   Hindi/Marathi/English + browser speech. The demo literally cannot break.
3. **Privacy by architecture.** Habits live in localStorage; server is stateless,
   stores nothing, logs no message content. Key never reaches the browser.
4. **Zero dependencies.** `node server.js` runs on a laptop, a ₹0 host, or a
   judge's machine. No build step, no supply-chain risk, 11 KB frontend.
5. **Local-date streaks.** Date keys use local time, not UTC — an IST user
   checking in at 12:30am must not lose yesterday's streak.

## Data model (client)
`ss_habits: string[]` · `ss_log: { "YYYY-MM-DD": number[] }` (indices done).
Streak = consecutive days (today may be in-progress) with ≥50% habits done.

## Scaling path (post-hackathon)
Stateless server scales horizontally as-is; add accounts + Postgres only when
cross-device sync is needed. WhatsApp check-ins via Sarvam + a scheduler.
Streaming STT/TTS (WebSocket) for true real-time voice. Per-user language
memory and weekly LLM report cards.

## Safety
Coach prompt forbids diagnosis, pushes doctor for pain/injury, vegetarian-first
meals, one small step — motivation without medical claims. Disclaimer in UI.

## Live verification (25 Dec 2026, night session)
- Chat `sarvam-105b-conversations`: 200, Hindi + Marathi replies verified.
- TTS `bulbul:v3` speaker `shubh`: 200, WAV audio returned.
- Translate `mayura:v1`: 200 after fixing mode `colloquial` -> `modern-colloquial` (invalid mode returns 400).
- STT `saaras:v4`: key-ready, pending real-audio verification.
- Fallback chain: Sarvam failure -> intent-aware demo coach in requested language -> browser speech. Demo never breaks.
