# SehatSaathi — System Design (launch → scale)

## Principle
Stateless backend, state in database, Sarvam behind one client, every
external call timed/cached/fallback-wrapped. Scale by adding instances,
never by rewriting.

## Today (launch / hackathon)
```
Phone PWA ─▶ CDN-less Node (1 instance, Render) ─▶ Sarvam APIs
                    │  frontend/ static, backend/ API
                    └─ database/store.js (JSON, schema-mirrored)
```
Bottleneck order: Sarvam latency > Sarvam cost > single instance > JSON store.

## Latency budget (voice turn, target p95 < 4s to first audio)
STT 0.8s · coach 1.2s (≤38 words, capped tokens) · TTS 0.8s (cache hits ~0)
· network 0.5s. Thinking ocean covers the gap honestly.
Done 28 Dec: sentence-by-sentence TTS pipelining — /api/coach returns
speakable sentences (danda-aware, decimals intact, tiny fragments merged,
capped at 5); the phone plays sentence 1 while sentence 2 synthesises, so
TTS cost to first audio is one short sentence, not the whole reply. Client
logs first-audio-ms per turn for real-device measurement.
Next: streaming STT (partial transcripts) + coach token streaming.

## Scale phases (trigger → change, nothing before its trigger)
1. **100 users** — permanent deploy, Postgres (schema ready), TTS cache (done),
   structured logs + /api/metrics + /api/ready (done), uptime alerts.
2. **1k users** — 2+ stateless instances behind load balancer, Redis for
   rate-limit + TTS cache, CDN for frontend + cached audio, auth (phone OTP),
   per-user daily Sarvam budget caps (cost control), consent + data deletion.
3. **10k users** — queue for non-urgent work (weekly reports, reminders),
   read replica, object storage for audio, eval harness for coach quality
   per language, A/B prompt versions, feature flags.
4. **100k+** — regional instances (latency), streaming voice pipeline,
   dedicated Sarvam capacity/rate-limit negotiation, data residency review.

## Data
users · checkins · conversations · habits (database/schema.sql).
Voice audio is processed, not stored, by default — privacy by design.
Health data: consent first, export/delete self-serve, never sold, encrypted
at rest (Postgres), TLS everywhere.

## Reliability
Demo fallback per route (browser ears/voice when no key) · per-call upstream
timeouts (STT/coach 20s, TTS 15s, translate 10s) · per-client-IP rate limit
(real IP behind the proxy, not the shared proxy bucket) · body caps ·
graceful shutdown (done) · health vs readiness split (done) ·
client voice-loop events in structured logs (/api/log) ·
backups once Postgres lands · error budget: voice loop success ≥ 99%.

## Safety & quality
Never diagnose; red-flag symptoms bypass the LLM to fixed doctor/112
guidance (done, tested) + prompt-enforced doctor advice.
Per-language golden conversations tested before every prompt change.
Abuse: per-IP + per-user limits, max turn length, content filters.

## Cost model
Per turn ≈ STT + ~200 coach tokens + TTS. TTS cache + short replies are
the two big levers; per-user daily caps protect credits at scale.
