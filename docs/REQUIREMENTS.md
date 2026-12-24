# SehatSaathi — Requirements (single source of truth)

## Product
- Voice-only companion: **no buttons, no visible text except "सेहत साथी"** centred at top.
- White sky, blue ocean. Water is life; good life is good sehat.
- He speaks first, like a real doctor: greeting → question → listen → one
  acknowledgement, one small step, one follow-up question. Loop.
- Waves are the only UI: rise with the user's voice, swell while thinking,
  roll while speaking, calm when idle.
- For parents and non-English users who will talk but never type.
- 11 Indian languages (Hindi first): hi, mr, en, ta, te, bn, kn, ml, gu, pa, od.
- Vegetarian-first. Never diagnose; pain/injury/worrying symptoms → see a doctor.

## Sarvam (hackathon: at least one product; we use four, deeply)
- Chat `sarvam-105b-conversations` — the doctor brain.
- Bulbul `bulbul:v3` — spoken replies.
- Saaras `saaras:v4` — voice input.
- Mayura `mayura:v1` — translation.
- API key server-side only, from environment. Never in repo/browser/chat.

## Real-device rules (learned on iPhone, 25 Dec 2026)
- Browsers block autoplay + mic before one touch: one tap anywhere starts.
- Greeting audio pre-loaded; tap unlocks audio synchronously (iOS).
- iPhone records mp4/aac; Saaras rejects it → convert to 16kHz WAV on device.
- Tap while listening = "I'm done". Tap while thinking/speaking must NOT kill.
- Silence auto-stop ~2.2s; max 15s per turn.
- In-app browsers may block mic/audio silently → real Safari/Chrome for demo.
- Reply latency is the enemy: short replies (≤38 words), thinking ocean swells.

## Reliability & safety
- Demo mode fallback on every route: product never dead-ends for judges.
- Rate limit, body caps, CSP, security headers, no path traversal, no key leakage.
- PWA: installable, shell cached, API never cached.

## Hackathon (25–30 Dec 2026, fitness track, solo)
- Public GitHub repo, daily commits, multiple real pushes.
- Public progress posts tagging @SarvamAI and @SarvamForDevs.
- Progress form during build; final Discord submission before 30 Dec deadline.
- Scoring: 10% leaderboard, 90% judging → demo clarity + Sarvam depth win.
- Permanent public deploy with live Sarvam (Render config in repo).
