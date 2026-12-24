// SehatSaathi — voice-first Indian-language fitness & habit coach
// Zero-dependency Node server. Sarvam APIs when SARVAM_API_KEY is set, demo mode otherwise.
const http = require('http'), fs = require('fs'), path = require('path');
try { for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split('\n')) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); } } catch {}
const KEY = process.env.SARVAM_API_KEY || '';
const PORT = process.env.PORT || 4173;
const LANGS = { 'hi-IN':'Hindi','mr-IN':'Marathi','en-IN':'English','ta-IN':'Tamil','te-IN':'Telugu','bn-IN':'Bengali','kn-IN':'Kannada','ml-IN':'Malayalam','gu-IN':'Gujarati','pa-IN':'Punjabi','od-IN':'Odia' };
const DEMO = {
 'hi-IN': 'बहुत बढ़िया! आज का लक्ष्य छोटा रखो — 20 मिनट वॉक, 2 लीटर पानी, और सोने से पहले फोन दूर। निरंतरता ही असली ताकत है। कल फिर चेक-इन करो, मैं तुम्हारे साथ हूँ।',
 'mr-IN': 'खूप छान! आजचं लक्ष्य छोटं ठेव — 20 मिनिटं चालणं, 2 लिटर पाणी, आणि झोपण्याआधी फोन दूर. सातत्य हीच खरी ताकद आहे. उद्या पुन्हा चेक-इन कर, मी तुझ्यासोबत आहे.',
 'en-IN': 'Great start! Keep today small and winnable — a 20-minute walk, 2 litres of water, phone away before bed. Consistency beats intensity. Check in tomorrow, I am with you.'
};
async function sarvam(pathname, body) {
  const r = await fetch('https://api.sarvam.ai' + pathname, { method:'POST',
    headers:{ 'Content-Type':'application/json', 'api-subscription-key': KEY, 'Authorization':'Bearer '+KEY },
    body: JSON.stringify(body) });
  if (!r.ok) throw new Error('Sarvam '+r.status+': '+(await r.text()).slice(0,200));
  return r.json();
}
function send(res, code, type, data){ res.writeHead(code, {'Content-Type':type}); res.end(data); }
const server = http.createServer(async (req,res)=>{
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/health') return send(res,200,'application/json',JSON.stringify({ok:true, mode: KEY?'sarvam':'demo', languages:Object.keys(LANGS)}));
  if (req.method==='POST' && url.pathname.startsWith('/api/')) {
    let raw=''; req.on('data',c=>raw+=c); req.on('end', async ()=>{
      try {
        const b = JSON.parse(raw||'{}'); const lang = LANGS[b.language] ? b.language : 'hi-IN';
        if (url.pathname==='/api/coach') {
          const msg = String(b.message||'').slice(0,1000), ctx = String(b.context||'').slice(0,500);
          if (!KEY) return send(res,200,'application/json',JSON.stringify({reply:DEMO[lang]||DEMO['en-IN'], mode:'demo'}));
          const j = await sarvam('/v1/chat/completions', { model:'sarvam-105b-conversations', temperature:0.6, max_tokens:600,
            messages:[{role:'system',content:`You are SehatSaathi, a warm, no-nonsense Indian fitness & habit coach. Reply ONLY in ${LANGS[lang]} (native script), max 120 words. Give one small actionable step for today, acknowledge their streak/context, never give medical diagnosis; suggest a doctor for pain/injury. Context: ${ctx}`},
            {role:'user',content:msg||'Motivate me for today'}]});
          return send(res,200,'application/json',JSON.stringify({reply:j.choices?.[0]?.message?.content||DEMO[lang], mode:'sarvam'}));
        }
        if (url.pathname==='/api/tts') {
          const text = String(b.text||'').slice(0,500);
          if (!KEY) return send(res,200,'application/json',JSON.stringify({audio:null, mode:'demo', note:'Use browser speechSynthesis'}));
          const j = await sarvam('/text-to-speech', { text, target_language_code: lang, model:'bulbul:v3', speaker:'anushka' });
          return send(res,200,'application/json',JSON.stringify({audio:j.audios?.[0]||null, mode:'sarvam'}));
        }
        if (url.pathname==='/api/translate') {
          const text = String(b.text||'').slice(0,1000);
          if (!KEY) return send(res,200,'application/json',JSON.stringify({translated:text, mode:'demo'}));
          const j = await sarvam('/translate', { input:text, source_language_code:'auto', target_language_code:lang, model:'mayura:v1', mode:'colloquial' });
          return send(res,200,'application/json',JSON.stringify({translated:j.translated_text||text, mode:'sarvam'}));
        }
        return send(res,404,'application/json','{"error":"not found"}');
      } catch(e){ return send(res,200,'application/json',JSON.stringify({reply:DEMO['hi-IN'], mode:'demo-fallback', error:String(e.message||e)})); }
    }); return;
  }
  const file = url.pathname==='/' ? 'index.html' : url.pathname.slice(1);
  const fp = path.join(__dirname,'public',path.basename(file));
  fs.readFile(fp,(e,d)=> e?send(res,404,'text/plain','not found'):send(res,200, fp.endsWith('.js')?'text/javascript':fp.endsWith('.css')?'text/css':'text/html', d));
});
if (require.main===module) server.listen(PORT, ()=>console.log(`SehatSaathi http://localhost:${PORT} mode=${KEY?'sarvam':'demo'}`));
module.exports = { server, DEMO, LANGS };
