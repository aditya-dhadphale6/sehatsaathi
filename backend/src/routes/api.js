// All /api/* routes: health, coach, tts, stt, translate, meals, checkins, log.
// Every route degrades to demo mode instead of erroring in front of a user.
const { KEY, LANGS } = require('../config');
const { sarvam } = require('../sarvam/client');
const { demoReply, intentOf, redFlagReply } = require('../coach/demo');
const { systemPrompt, spokenText, splitSentences } = require('../coach/prompt');
const { mealIdeas, goalFromText } = require('../meals/engine');
const { rateLimited, clientIp, json, readBody } = require('../http/security');
const { serveStatic } = require('../http/static');
const store = require('../../../database/store');
const metrics = require('../observability/metrics');
const ttsCache = require('../cache/tts-cache');
const crypto = require('crypto');
// Saaras keyterm prompting (v4): health words people actually say to a saathi.
const KEYTERMS = ['सेहत साथी', 'पानी', 'नींद', 'झोप', 'पाणी', 'वर्कआउट', 'प्रोटीन', 'थकान', 'थकवा'];
async function handle(req, res) {
  const t0 = Date.now(), reqId = crypto.randomUUID().slice(0, 8);
  let url;
  try { url = new URL(req.url, 'http://x'); } catch { return json(res, 400, { error: 'bad request' }); }
  res.setHeader('x-request-id', reqId);
  res.on('finish', () => { metrics.inc('http_requests');
    metrics.observe(url.pathname, Date.now() - t0);
    if (url.pathname.startsWith('/api/')) metrics.log('info', 'request',
      { reqId, method: req.method, path: url.pathname, status: res.statusCode, ms: Date.now() - t0 }); });
  try {
    if (url.pathname === '/api/ready')
      return json(res, 200, { ready: true, mode: KEY ? 'sarvam' : 'demo', tts_cache: ttsCache.size() });
    if (url.pathname === '/api/metrics') return json(res, 200, metrics.snapshot());
    if (url.pathname === '/api/health')
      return json(res, 200, { ok: true, version: '1.9.0', uptime_s: Math.round(process.uptime()),
        mode: KEY ? 'sarvam' : 'demo', languages: Object.keys(LANGS),
        apis: ['chat:sarvam-105b-conversations', 'tts:bulbul:v3', 'stt:saaras:v4', 'translate:mayura:v1'] });
    if (req.method === 'POST' && url.pathname === '/api/log') {
      // Phone-side voice-loop events (tap, mic, transcript length) so a real
      // device failure is diagnosable from server logs. Tiny cap, sanitised,
      // exempt from the voice rate limit so logging can never starve a turn.
      try { const b = JSON.parse((await readBody(req, 1024)).toString() || '{}');
        metrics.log('info', 'client', { ev: String(b.ev || '').slice(0, 120),
          ua: String(b.ua || '').slice(0, 80) }); } catch { /* logging must never error */ }
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
      if (rateLimited(clientIp(req))) return json(res, 429, { error: 'Too many requests, slow down a little.' });
      try {
        // --- Speech-to-text: raw audio body -> Saaras multipart ---
        if (url.pathname === '/api/stt') {
          const audio = await readBody(req, 8 * 1024 * 1024);
          const lang = LANGS[req.headers['x-language']] ? req.headers['x-language'] : 'hi-IN';
          if (!audio.length) return json(res, 400, { error: 'No audio received.' });
          if (!KEY) return json(res, 200, { transcript: null, mode: 'demo', note: 'Add SARVAM_API_KEY for Saaras voice input; browser voice is the fallback.' });
          const form = new FormData();
          form.append('file', new Blob([audio], { type: req.headers['content-type'] || 'audio/webm' }),
            (req.headers['content-type'] || '').includes('wav') ? 'voice.wav' : 'voice.webm');
          form.append('model', 'saaras:v4'); form.append('mode', 'transcribe');
          // 'unknown' = Saaras auto-detects and returns language + probability.
          // Pinning the known language would make auto-switch impossible.
          form.append('language_code', 'unknown');
          form.append('keyterms', JSON.stringify(KEYTERMS));
          const j = await sarvam('/speech-to-text', form, true, 20000);
          return json(res, 200, { transcript: j.transcript || '',
            language: j.language_code || lang,
            language_probability: j.language_probability ?? null, mode: 'sarvam' });
        }
        const raw = await readBody(req, 64 * 1024);
        let b; try { b = JSON.parse(raw.toString() || '{}'); } catch { return json(res, 400, { error: 'Invalid JSON.' }); }
        const lang = LANGS[b.language] ? b.language : 'hi-IN';
        req._lang = lang; req._msg = String(b.message || '');
        if (url.pathname === '/api/checkins') {
          const userId = String(b.userId || 'guest').slice(0, 64);
          if (b.entry) return json(res, 201, { checkin: store.addCheckin(userId, b.entry) });
          return json(res, 200, { checkins: store.listCheckins(userId), stats: store.stats(userId) });
        }
        if (url.pathname === '/api/meals')
          return json(res, 200, { meals: mealIdeas(String(b.goal || 'balanced'), lang), mode: 'local' });
        if (url.pathname === '/api/coach') {
          const msg = String(b.message || '').slice(0, 1000);
          const userId = String(b.userId || '').slice(0, 64);
          const stats = userId ? store.stats(userId) : null;
          const redFlag = redFlagReply(lang, msg);
          if (redFlag) { metrics.inc('red_flag'); return json(res, 200, { reply: redFlag, sentences: splitSentences(redFlag), mode: 'safety', intent: 'red-flag' }); }
          const history = Array.isArray(b.history) ? b.history.slice(-6)
            .filter(h => h && (h.role === 'user' || h.role === 'assistant'))
            .map(h => ({ role: h.role, content: String(h.content || '').slice(0, 600) })) : [];
          if (!KEY) { const r = demoReply(lang, msg, stats, mealIdeas(goalFromText(msg), lang)[0]);
            return json(res, 200, { reply: r, sentences: splitSentences(r), mode: 'demo', intent: intentOf(msg) }); }
          // The saathi remembers: last check-ins + real streak, as data.
          let ctx = String(b.context || '').slice(0, 300);
          if (userId && stats && stats.total) {
            const recent = store.listCheckins(userId, 3)
              .map(c => String(c.text || '').replace(/\s+/g, ' ').slice(0, 120)).filter(Boolean);
            ctx += ` Last 7 days: ${stats.last7} check-ins on ${stats.activeDays7} days, streak ${stats.streak} days.` +
              (stats.sleepAvg7 != null ? ` Average sleep ${stats.sleepAvg7} hours over ${stats.sleepNights7} nights.` : '') +
              (stats.workoutDays7 ? ` Moved on ${stats.workoutDays7} days (${stats.activityMin7} minutes).` : '') +
              (stats.waterAvg7 != null ? ` Water averaged ${stats.waterAvg7} glasses a day.` : '') +
              (recent.length ? ` Recent check-ins (newest first): ${recent.join(' | ')}` : '');
          }
          const plate = mealIdeas(goalFromText(msg), lang)[0];
          if (plate) ctx += ` Today's vegetarian plate if food comes up: ${plate.display}, about ${plate.protein}g protein.`;
          const j = await sarvam('/v1/chat/completions',
            { model: 'sarvam-105b-conversations', temperature: 0.6, max_tokens: 180,
              messages: [{ role: 'system', content: systemPrompt(lang, ctx.slice(0, 900)) },
                ...history, { role: 'user', content: msg || 'Motivate me for today' }] }, false, 20000);
          const spoken = spokenText(j.choices?.[0]?.message?.content);
          const reply = spoken || demoReply(lang, msg, stats, plate);
          return json(res, 200, { reply, sentences: splitSentences(reply), mode: 'sarvam' });
        }
        if (url.pathname === '/api/tts') {
          const text = String(b.text || '').slice(0, 1200);
          if (!text) return json(res, 400, { error: 'No text.' });
          if (!KEY) return json(res, 200, { audio: null, mode: 'demo', note: 'Use browser speechSynthesis' });
          const cacheKey = lang + ':' + text, hit = ttsCache.get(cacheKey);
          if (hit) { metrics.inc('tts_cache_hits'); return json(res, 200, { audio: hit, mode: 'sarvam-cache' }); }
          // Current Bulbul REST field is language_code; target_language_code is
          // the older name (still accepted). Send both: unknown fields are ignored.
          const j = await sarvam('/text-to-speech',
            { text, language_code: lang, target_language_code: lang, model: 'bulbul:v3', speaker: 'shubh' }, false, 15000);
          if (j.audios?.[0]) ttsCache.set(cacheKey, j.audios[0]);
          return json(res, 200, { audio: j.audios?.[0] || null, mode: 'sarvam' });
        }
        if (url.pathname === '/api/translate') {
          const text = String(b.text || '').slice(0, 1000);
          if (!text) return json(res, 400, { error: 'No text.' });
          if (!KEY) return json(res, 200, { translated: text, mode: 'demo' });
          const j = await sarvam('/translate',
            { input: text, source_language_code: 'auto', target_language_code: lang, model: 'mayura:v1', mode: 'modern-colloquial' }, false, 10000);
          return json(res, 200, { translated: j.translated_text || text, mode: 'sarvam' });
        }
        return json(res, 404, { error: 'not found' });
      } catch (e) {
        if (String(e.message) === 'too_large') return json(res, 413, { error: 'Payload too large.' });
        console.error('api error', url.pathname, e.message); // server-side only, never leaks key/upstream body
        // Demo fallback keeps the live demo alive even if Sarvam hiccups.
        if (url.pathname === '/api/coach') { const r = demoReply(req._lang || 'hi-IN', req._msg || '');
          return json(res, 200, { reply: r, sentences: splitSentences(r), mode: 'demo-fallback' }); }
        if (url.pathname === '/api/tts') return json(res, 200, { audio: null, mode: 'demo-fallback' });
        if (url.pathname === '/api/stt') return json(res, 200, { transcript: null, mode: 'demo-fallback' });
        return json(res, 502, { error: 'Upstream unavailable, try again.' });
      }
    }
    return serveStatic(req, res, url);
  } catch (e) { // last line: a handler bug must answer, never hang or crash the process
    console.error('handler error', url.pathname, e.message);
    return json(res, 500, { error: 'Something went wrong, try again.' });
  }
}
module.exports = { handle };
