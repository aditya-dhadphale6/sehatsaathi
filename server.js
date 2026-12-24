// SehatSaathi — voice-first Indian-language fitness & habit coach
// Zero-dependency Node 18+ server. Sarvam APIs when SARVAM_API_KEY is set,
// graceful demo mode otherwise so the product never breaks in front of judges.
const http = require('http'), fs = require('fs'), path = require('path');
try { for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); } } catch {}
const KEY = process.env.SARVAM_API_KEY || '';
const PORT = process.env.PORT || 4173;
const LANGS = { 'hi-IN':'Hindi','mr-IN':'Marathi','en-IN':'English','ta-IN':'Tamil','te-IN':'Telugu','bn-IN':'Bengali','kn-IN':'Kannada','ml-IN':'Malayalam','gu-IN':'Gujarati','pa-IN':'Punjabi','od-IN':'Odia' };

// ---------- Demo coach: intent-aware, so demo mode still feels like a product ----------
const DEMO = {
 'hi-IN': {
  tired:'थकान असली है, बहाना नहीं। आज भारी वर्कआउट छोड़ो — 10 मिनट हल्की वॉक, एक गिलास पानी, और जल्दी सोना। रिकवरी भी ट्रेनिंग है। कल फिर चेक-इन करो।',
  meal:'आज का आसान शाकाहारी प्लेट: दाल + चावल या रोटी + एक कटोरी सब्ज़ी + दही। प्रोटीन के लिए पनीर, सोया या चना जोड़ो। खाना छोटा नहीं, संतुलित रखो।',
  workout:'आज 20 मिनट काफी हैं: 5 मिनट वॉर्म-अप, फिर स्क्वाट, पुश-अप और प्लैंक के 3 राउंड। फॉर्म पहले, रफ़्तार बाद में। दर्द हो तो रुक जाओ।',
  sleep:'सोने से 30 मिनट पहले फोन दूर, कमरा ठंडा और अंधेरा। कल सुबह की ऊर्जा आज रात बनती है। एक ही समय पर सोने की आदत सबसे मज़बूत है।',
  water:'अभी एक गिलास पानी पियो और बोतल सामने रखो। दिन भर में छोटे-छोटे घूंट, एक साथ ज़्यादा नहीं। प्यास लगने का इंतज़ार मत करो।',
  weekly:'इस हफ़्ते की रिपोर्ट: निरंतरता ही जीत है। जो दिन छूटा, उसे भूलो — आज का एक छोटा लक्ष्य पूरा करो और स्ट्रीक फिर से बनाओ।',
  default:'बहुत बढ़िया! आज का लक्ष्य छोटा रखो — 20 मिनट वॉक, 2 लीटर पानी, और सोने से पहले फोन दूर। निरंतरता ही असली ताकत है। कल फिर चेक-इन करो, मैं तुम्हारे साथ हूँ।' },
 'mr-IN': {
  tired:'थकवा खरा आहे, बहाणा नाही. आज जड वर्कआउट सोड — 10 मिनिटं हलकं चालणं, एक ग्लास पाणी आणि लवकर झोप. रिकव्हरी हाही ट्रेनिंगचाच भाग आहे.',
  meal:'आजची सोपी शाकाहारी थाळी: डाळ + भात किंवा पोळी + एक वाटी भाजी + दही. प्रोटीनसाठी पनीर, सोया किंवा हरभरे घाल. जेवण छोटं नाही, संतुलित ठेव.',
  workout:'आज 20 मिनिटं पुरेत: 5 मिनिटं वॉर्म-अप, मग स्क्वाट, पुश-अप आणि प्लँकचे 3 राउंड. फॉर्म आधी, वेग नंतर. दुखलं तर थांब.',
  sleep:'झोपण्याच्या 30 मिनिटं आधी फोन दूर, खोली थंड आणि अंधारी. उद्याची ऊर्जा आज रात्री तयार होते.',
  water:'आत्ता एक ग्लास पाणी पी आणि बाटली समोर ठेव. दिवसभर छोटे घोट घे, एकदम जास्त नाही.',
  weekly:'या आठवड्याचा अहवाल: सातत्य हीच जीत. जो दिवस चुकला तो विसर — आजचं एक छोटं लक्ष्य पूर्ण कर आणि स्ट्रीक पुन्हा बनव.',
  default:'खूप छान! आजचं लक्ष्य छोटं ठेव — 20 मिनिटं चालणं, 2 लिटर पाणी, आणि झोपण्याआधी फोन दूर. सातत्य हीच खरी ताकद आहे. उद्या पुन्हा चेक-इन कर, मी तुझ्यासोबत आहे.' },
 'en-IN': {
  tired:'Tired is real, not an excuse. Skip the heavy workout today — a 10-minute easy walk, a glass of water, and an early night. Recovery is training too. Check in tomorrow.',
  meal:'Today\'s simple vegetarian plate: dal + rice or roti + a bowl of sabzi + curd. Add paneer, soya or chana for protein. Keep it balanced, not small.',
  workout:'20 minutes is enough today: 5-minute warm-up, then 3 rounds of squats, push-ups and plank. Form first, speed later. Stop if anything hurts.',
  sleep:'Phone away 30 minutes before bed, room cool and dark. Tomorrow\'s energy is built tonight. A fixed sleep time is the strongest habit.',
  water:'Drink a glass of water now and keep the bottle in sight. Small sips all day beat one big gulp. Don\'t wait to feel thirsty.',
  weekly:'Your week in one line: consistency is the win. Forget the missed day — finish one small goal today and rebuild the streak.',
  default:'Great start! Keep today small and winnable — a 20-minute walk, 2 litres of water, phone away before bed. Consistency beats intensity. Check in tomorrow, I am with you.' }
};
function intentOf(msg=''){ const m = msg.toLowerCase();
  if (/meal|food|eat|diet|protein|खाना|भोजन|जेवण|आहार/.test(m)) return 'meal';
  if (/tired|thak|थक|थकलो|थकल|exhaust/.test(m)) return 'tired';
  if (/workout|exercise|gym|push|व्यायाम|वर्कआउट/.test(m)) return 'workout';
  if (/sleep|नींद|सोना|झोप/.test(m)) return 'sleep';
  if (/water|पानी|पाणी|hydrate/.test(m)) return 'water';
  if (/week|report|हफ़्त|आठवड|सप्ताह/.test(m)) return 'weekly';
  return 'default'; }
function demoReply(lang, msg){ const pack = DEMO[lang] || DEMO['en-IN']; return pack[intentOf(msg)] || pack.default; }


// ---------- Vegetarian meal engine (deterministic, works offline/demo) ----------
const MEALS=[
 {name:'Moong dal chilla + curd',protein:18,kcal:320,time:'Breakfast',tags:['high-protein','quick'],hi:'मूंग दाल चीला + दही',mr:'मूग डाळ चिल्ला + दही'},
 {name:'Paneer bhurji + 2 roti',protein:24,kcal:480,time:'Lunch',tags:['high-protein'],hi:'पनीर भुर्जी + 2 रोटी',mr:'पनीर भुर्जी + 2 पोळ्या'},
 {name:'Rajma + rice + salad',protein:16,kcal:550,time:'Lunch',tags:['filling','budget'],hi:'राजमा + चावल + सलाद',mr:'राजमा + भात + कोशिंबीर'},
 {name:'Soya curry + roti',protein:28,kcal:460,time:'Dinner',tags:['high-protein','budget'],hi:'सोया करी + रोटी',mr:'सोया करी + पोळी'},
 {name:'Chana chaat + sprouts',protein:15,kcal:300,time:'Snack',tags:['quick','budget'],hi:'चना चाट + अंकुरित',mr:'हरभरा चाट + मोड आलेले'},
 {name:'Dal tadka + jeera rice + sabzi',protein:17,kcal:520,time:'Dinner',tags:['balanced'],hi:'दाल तड़का + जीरा राइस + सब्ज़ी',mr:'डाळ तडका + जिरा भात + भाजी'},
 {name:'Greek curd bowl + nuts + fruit',protein:14,kcal:280,time:'Breakfast',tags:['quick'],hi:'दही बाउल + मेवे + फल',mr:'दही वाटी + सुकामेवा + फळं'},
 {name:'Tofu stir-fry + millet',protein:22,kcal:440,time:'Dinner',tags:['high-protein','light'],hi:'टोफू स्टर-फ्राई + बाजरा',mr:'टोफू स्टर-फ्राय + बाजरी'}];
function mealIdeas(goal='balanced',lang='en-IN'){let list=[...MEALS];
 if(goal==='muscle')list.sort((a,b)=>b.protein-a.protein);
 if(goal==='fatloss')list.sort((a,b)=>(b.protein/b.kcal)-(a.protein/a.kcal));
 const day=new Date().getDate();list=list.slice(day%3).concat(list.slice(0,day%3));
 return list.slice(0,4).map(m=>({...m,display:lang==='hi-IN'?m.hi:lang==='mr-IN'?m.mr:m.name}));}

// ---------- Sarvam client (timeout + no key/error leakage to clients) ----------
async function sarvam(pathname, body, isForm=false) {
  const ctl = new AbortController(); const t = setTimeout(()=>ctl.abort(), 25000);
  try {
    const r = await fetch('https://api.sarvam.ai' + pathname, { method:'POST', signal: ctl.signal,
      headers: isForm ? { 'api-subscription-key': KEY } : { 'Content-Type':'application/json', 'api-subscription-key': KEY },
      body: isForm ? body : JSON.stringify(body) });
    if (!r.ok) throw new Error('sarvam_' + r.status);
    return r.json();
  } finally { clearTimeout(t); }
}

// ---------- HTTP plumbing: limits, rate limit, security headers ----------
const hits = new Map();
function rateLimited(ip){ const now = Date.now(), win = hits.get(ip) || [];
  const fresh = win.filter(ts => now - ts < 60000); fresh.push(now); hits.set(ip, fresh);
  if (hits.size > 5000) hits.clear();
  return fresh.length > 60; }
function send(res, code, type, data, extra={}){ res.writeHead(code, { 'Content-Type':type,
  'X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY', 'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; media-src 'self' data: blob:; img-src 'self' data: blob:",
  ...extra }); res.end(data); }
const json = (res, code, obj) => send(res, code, 'application/json', JSON.stringify(obj));
function readBody(req, cap){ return new Promise((resolve, reject)=>{ const chunks=[]; let n=0;
  req.on('data', c=>{ n+=c.length; if (n>cap){ reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
  req.on('end', ()=>resolve(Buffer.concat(chunks))); req.on('error', reject); }); }

const MIME = { '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.css':'text/css',
  '.webmanifest':'application/manifest+json', '.svg':'image/svg+xml', '.png':'image/png', '.ico':'image/x-icon' };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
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
        form.append('file', new Blob([audio], { type: req.headers['content-type'] || 'audio/webm' }), 'voice.webm');
        form.append('model', 'saaras:v4'); form.append('mode', 'transcribe'); form.append('language_code', lang);
        const j = await sarvam('/speech-to-text', form, true);
        return json(res, 200, { transcript: j.transcript || '', language: j.language_code || lang, mode:'sarvam' });
      }
      const raw = await readBody(req, 64*1024);
      let b; try { b = JSON.parse(raw.toString() || '{}'); } catch { return json(res, 400, { error:'Invalid JSON.' }); }
      const lang = LANGS[b.language] ? b.language : 'hi-IN'; req._lang=lang; req._msg=String(b.message||'');
      if (url.pathname === '/api/meals') return json(res,200,{meals:mealIdeas(String(b.goal||'balanced'),lang),mode:'local'});
      if (url.pathname === '/api/coach') {
        const msg = String(b.message||'').slice(0,1000), ctx = String(b.context||'').slice(0,800);
        const history = Array.isArray(b.history) ? b.history.slice(-6)
          .filter(h=>h && (h.role==='user'||h.role==='assistant'))
          .map(h=>({ role:h.role, content:String(h.content||'').slice(0,600) })) : [];
        if (!KEY) return json(res, 200, { reply: demoReply(lang, msg), mode:'demo', intent: intentOf(msg) });
        const j = await sarvam('/v1/chat/completions', { model:'sarvam-105b-conversations', temperature:0.6, max_tokens:600,
          messages:[{ role:'system', content:`You are SehatSaathi, a warm, no-nonsense Indian fitness & habit coach. Reply ONLY in ${LANGS[lang]} (native script), max 120 words. Acknowledge their streak/context, give ONE small actionable step for today. Vegetarian-first meal ideas. Never give medical diagnosis; suggest a doctor for pain/injury. Context: ${ctx}` },
          ...history, { role:'user', content: msg || 'Motivate me for today' }] });
        return json(res, 200, { reply: j.choices?.[0]?.message?.content || demoReply(lang, msg), mode:'sarvam' });
      }
      if (url.pathname === '/api/tts') {
        const text = String(b.text||'').slice(0,1200);
        if (!text) return json(res, 400, { error:'No text.' });
        if (!KEY) return json(res, 200, { audio:null, mode:'demo', note:'Use browser speechSynthesis' });
        const j = await sarvam('/text-to-speech', { text, target_language_code: lang, model:'bulbul:v3', speaker:'shubh' });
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
  // --- Static files (basename-only, no traversal) ---
  const name = url.pathname === '/' ? 'index.html' : path.basename(url.pathname);
  const fp = path.join(__dirname, 'public', name);
  fs.readFile(fp, (e, d) => e ? send(res, 404, 'text/plain', 'not found')
    : send(res, 200, MIME[path.extname(fp)] || 'application/octet-stream', d,
        { 'Cache-Control': name === 'index.html' ? 'no-cache' : 'public, max-age=86400' }));
});
if (require.main === module) server.listen(PORT, () => console.log(`SehatSaathi http://localhost:${PORT} mode=${KEY?'sarvam':'demo'}`));
module.exports = { server, DEMO, LANGS, demoReply, intentOf, mealIdeas, MEALS };
