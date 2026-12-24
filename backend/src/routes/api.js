// All /api/* routes: health, coach, tts, stt, translate, meals.
// Every route degrades to demo mode instead of erroring in front of a user.
const { KEY, LANGS } = require('../config');
const { sarvam } = require('../sarvam/client');
const { demoReply, intentOf } = require('../coach/demo');
const { systemPrompt } = require('../coach/prompt');
const { mealIdeas } = require('../meals/engine');
const { rateLimited, json, readBody } = require('../http/security');
const { serveStatic } = require('../http/static');
const store = require('../../../database/store');
const metrics = require('../observability/metrics');
const ttsCache = require('../cache/tts-cache');
const crypto = require('crypto');
async function handle(req, res) {
  const t0 = Date.now(), reqId = crypto.randomUUID().slice(0, 8);
  res.setHeader('x-request-id', reqId);
  res.on('finish', () => { metrics.inc('http_requests');
    metrics.observe(url.pathname, Date.now() - t0);
    if (url.pathname.startsWith('/api/')) metrics.log('info', 'request',
      { reqId, method: req.method, path: url.pathname, status: res.statusCode, ms: Date.now() - t0 }); });
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/ready')
    return json(res, 200, { ready: true, mode: KEY ? 'sarvam' : 'demo', tts_cache: ttsCache.size() });
  if (url.pathname === '/api/metrics') return json(res, 200, metrics.snapshot());
  if (url.pathname === '/api/health')
    return json(res, 200, { ok:true, version:'1.2.0', uptime_s:Math.round(process.uptime()), mode: KEY?'sarvam':'demo', languages:Object.keys(LANGS),
      apis:['chat:sarvam-105b-conversations','tts:bulbul:v3','stt:saaras:v4','translate:mayura:v1'] });
  if (req.method === 'POST' && url.pathname.startsWith('/api/')) {
    if (rateLimited(req.socket.remoteAddress || '?')) return json(res, 429, { error:'Too many requests, slow down a little.' });
    try {
      // --- Speech-to-text: raw audio body -> Saaras multipart ---
      if (url.pathname === '/api/stt') {
        const audio = await readBody(req, 8*1024*1024);
        const lang = LANGS[req.headers['x-language']] ? req.headers['x-language'] : 'hi-IN';
        if (!audio.length) return json(res, 400, { error:'No audio received.' });
        if (!KEY) return json(res, 200, { transcript:null, mode:'demo', note:'Add SARVAM_API_KEY for Saaras voice input; browser voice is the fallback.' });
        const form = new FormData();
        form.append('file', new Blob([audio], { type: req.headers['content-type'] || 'audio/webm' }), (req.headers['content-type']||'').includes('wav') ? 'voice.wav' : 'voice.webm');
        form.append('model', 'saaras:v4'); form.append('mode', 'transcribe'); form.append('language_code', lang);
        const j = await sarvam('/speech-to-text', form, true);
        return json(res, 200, { transcript: j.transcript || '', language: j.language_code || lang, mode:'sarvam' });
      }
      const raw = await readBody(req, 64*1024);
      let b; try { b = JSON.parse(raw.toString() || '{}'); } catch { return json(res, 400, { error:'Invalid JSON.' }); }
      const lang = LANGS[b.language] ? b.language : 'hi-IN'; req._lang=lang; req._msg=String(b.message||'');
      if (url.pathname === '/api/checkins') {
        const userId = String(b.userId || 'guest').slice(0, 64);
        if (b.entry) return json(res, 201, { checkin: store.addCheckin(userId, b.entry) });
        return json(res, 200, { checkins: store.listCheckins(userId) });
      }
      if (url.pathname === '/api/meals') return json(res,200,{meals:mealIdeas(String(b.goal||'balanced'),lang),mode:'local'});
      if (url.pathname === '/api/coach') {
        const msg = String(b.message||'').slice(0,1000), ctx = String(b.context||'').slice(0,800);
        const history = Array.isArray(b.history) ? b.history.slice(-6)
          .filter(h=>h && (h.role==='user'||h.role==='assistant'))
          .map(h=>({ role:h.role, content:String(h.content||'').slice(0,600) })) : [];
        if (!KEY) return json(res, 200, { reply: demoReply(lang, msg), mode:'demo', intent: intentOf(msg) });
        const j = await sarvam('/v1/chat/completions', { model:'sarvam-105b-conversations', temperature:0.6, max_tokens:220,
          messages:[{ role:'system', content: systemPrompt(lang, ctx) },
          ...history, { role:'user', content: msg || 'Motivate me for today' }] });
        return json(res, 200, { reply: j.choices?.[0]?.message?.content || demoReply(lang, msg), mode:'sarvam' });
      }
      if (url.pathname === '/api/tts') {
        const text = String(b.text||'').slice(0,1200);
        if (!text) return json(res, 400, { error:'No text.' });
        if (!KEY) return json(res, 200, { audio:null, mode:'demo', note:'Use browser speechSynthesis' });
        const cacheKey = lang + ':' + text, hit = ttsCache.get(cacheKey);
        if (hit) { metrics.inc('tts_cache_hits'); return json(res, 200, { audio: hit, mode:'sarvam-cache' }); }
        const j = await sarvam('/text-to-speech', { text, target_language_code: lang, model:'bulbul:v3', speaker:'shubh' });
        if (j.audios?.[0]) ttsCache.set(cacheKey, j.audios[0]);
        return json(res, 200, { audio: j.audios?.[0] || null, mode:'sarvam' });
      }
      if (url.pathname === '/api/translate') {
        const text = String(b.text||'').slice(0,1000);
        if (!text) return json(res, 400, { error:'No text.' });
        if (!KEY) return json(res, 200, { translated:text, mode:'demo' });
        const j = await sarvam('/translate', { input:text, source_language_code:'auto', target_language_code:lang, model:'mayura:v1', mode:'modern-colloquial' });
        return json(res, 200, { translated: j.translated_text || text, mode:'sarvam' });
      }
      return json(res, 404, { error:'not found' });
    } catch (e) {
      if (String(e.message) === 'too_large') return json(res, 413, { error:'Payload too large.' });
      console.error('api error', url.pathname, e.message); // server-side only, never leaks key/upstream body
      // Demo fallback keeps the live demo alive even if Sarvam hiccups.
      if (url.pathname === '/api/coach') return json(res, 200, { reply: demoReply(req._lang||'hi-IN', req._msg||''), mode:'demo-fallback' });
      if (url.pathname === '/api/tts') return json(res, 200, { audio:null, mode:'demo-fallback' });
      if (url.pathname === '/api/stt') return json(res, 200, { transcript:null, mode:'demo-fallback' });
      return json(res, 502, { error:'Upstream unavailable, try again.' });
    }
  }
  return serveStatic(req, res, url);
}
module.exports = { handle };
