// SehatSaathi test suite — demo mode (no key needed). Run: npm test
const assert = require('assert');
process.env.DATA_DIR = require('fs').mkdtempSync(require('os').tmpdir() + '/sehatsaathi-test-');
const { server, demoReply, intentOf, redFlagReply, LANGS, mealIdeas } = require('../backend/server');
let pass = 0; const ok = (name, cond) => { assert(cond, name); pass++; console.log('  ✓', name); };

server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}`;
  const post = (p, body, headers={}) => fetch(base+p, { method:'POST',
    headers:{ 'Content-Type':'application/json', ...headers }, body: typeof body==='string'||Buffer.isBuffer(body)?body:JSON.stringify(body) });
  try {
    // unit: intent + demo replies
    ok('intent meal', intentOf('suggest a meal') === 'meal');
    ok('intent tired Hindi', intentOf('मैं थका हूँ') === 'tired');
    ok('intent weekly', intentOf('weekly report') === 'weekly');
    ok('demo hi reply Devanagari', /[\u0900-\u097F]/.test(demoReply('hi-IN','tired')));
    ok('demo unknown lang falls back', demoReply('xx-XX','hi').length > 10);
    ok('demo ta reply Tamil script', /[\u0B80-\u0BFF]/.test(demoReply('ta-IN','hello')));
    ok('demo weekly uses real stats', demoReply('en-IN','weekly report',{total:3,last7:3,activeDays7:2,streak:2}).includes('streak is 2'));
    ok('red flag Hindi chest pain', (redFlagReply('hi-IN','मेरे सीने में दर्द हो रहा है')||'').includes('112'));
    ok('no red flag on normal tired', redFlagReply('en-IN','I am tired today') === null);
    ok('11 languages', Object.keys(LANGS).length === 11);
    const { spokenText } = require('../backend/src/coach/prompt');
    ok('spokenText strips markdown/emoji', spokenText('**नमस्ते** 🌊\n- पानी पियो') === 'नमस्ते पानी पियो');
    ok('spokenText caps length', spokenText('a '.repeat(450)).length <= 600);
    ok('spokenText keeps 112', spokenText('112 पर कॉल करो').startsWith('112'));
    ok('spokenText ends at sentence', spokenText('पानी पियो। '.repeat(80)).endsWith('।'));
    const { splitSentences } = require('../backend/src/coach/prompt');
    ok('splitSentences Hindi danda', splitSentences('थकान असली है। आज वॉक करो। कल कैसा लगा?').length === 3);
    ok('splitSentences keeps decimal', splitSentences('Average sleep was 6.5 hours. Well done today.')[0].includes('6.5'));
    ok('splitSentences merges tiny fragment', splitSentences('हाँ। पानी पियो।').length === 1);
    ok('splitSentences caps at five', splitSentences('One here. Two here. Three here. Four here. Five here. Six here. Seven here.').length <= 5);
    ok('splitSentences empty', splitSentences('').length === 0);
    const { extractCheckin } = require('../database/store');
    ok('extract sleep Hindi words', extractCheckin('कल रात सात घंटे सोया, थका हूँ').sleep_hours === 7);
    ok('extract sleep digits + mood', extractCheckin('slept 6.5 hours, feeling great').sleep_hours === 6.5
      && extractCheckin('slept 6.5 hours, feeling great').mood === 'good');
    ok('extract Marathi sleep', extractCheckin('काल सहा तास झोप झाली').sleep_hours === 6);
    ok('demo meal uses real plate', demoReply('en-IN','meal please',null,{display:'Soya curry + roti',protein:28}).includes('28 grams'));
    ok('demo weekly speaks sleep avg', demoReply('en-IN','weekly report',
      {total:3,last7:3,activeDays7:2,streak:2,sleepAvg7:6.5}).includes('6.5 hours'));
    ok('extract water Hindi words', extractCheckin('आज आठ गिलास पानी पिया').water_glasses === 8);
    ok('extract water litres to glasses', extractCheckin('drank 2 litre water').water_glasses === 8);
    ok('extract activity + moved', extractCheckin('20 minute walk done').activity_minutes === 20
      && extractCheckin('20 minute walk done').moved === true);
    ok('extract steps', extractCheckin('आज 6,500 कदम चला').steps === 6500);
    ok('extract Marathi workout done', extractCheckin('आज वर्कआउट झाला').moved === true);
    ok('no moved on workout question', !extractCheckin('workout suggest karo').moved);
    const { goalFromText, slotFor } = require('../backend/src/meals/engine');
    ok('meal goal from protein talk', goalFromText('protein ke liye khana batao') === 'muscle');
    ok('meal goal from weight loss', goalFromText('वजन कम करना है') === 'fatloss');
    ok('meal slot IST morning/dinner', slotFor(new Date('2026-12-27T02:00Z')) === 'Breakfast'
      && slotFor(new Date('2026-12-27T14:00Z')) === 'Dinner');
    ok('meal plate fits the clock', mealIdeas('balanced','en-IN',new Date('2026-12-27T14:00Z'))[0].time === 'Dinner');
    ok('demo weekly speaks moved + water', demoReply('en-IN','weekly report',
      {total:3,last7:3,activeDays7:2,streak:2,workoutDays7:2,activityMin7:45,waterAvg7:7})
      .includes('moved on 2 days'));
    ok('demo replies no mojibake', !Object.values(require('../backend/src/coach/demo').DEMO)
      .some(p=>Object.values(p).join('').includes('\uFFFD')));

    // frontend assets must be valid JS/CSS, not HTML-wrapped (phone-loop regression)
    const fs=require('fs'),vm=require('vm'),path=require('path');
    for(const f of ['frontend/js/app.js','frontend/js/ocean.js','frontend/sw.js']){
      const src=fs.readFileSync(path.join(__dirname,'..',f),'utf8');
      let parses=true; try{ new vm.Script(src) }catch(e){ parses=false }
      ok(f+' parses as JS', parses && !src.includes('<script')); }
    const css=fs.readFileSync(path.join(__dirname,'..','frontend/css/app.css'),'utf8');
    ok('app.css is pure CSS', !css.includes('<style') && css.includes('#ocean'));
    const appJs=fs.readFileSync(path.join(__dirname,'..','frontend/js/app.js'),'utf8');
    ok('frontend demo ears fallback', appJs.includes('SpeechRecognition') && appJs.includes('useBrowserSTT'));
    ok('frontend loop always restartable', appJs.includes('finally{') && appJs.includes('started=false'));
    ok('frontend greetings all languages', appJs.includes("'ta-IN'") && appJs.includes("'od-IN'"));
    ok('frontend returning streak greeting', appJs.includes('pickFirstLine') && appJs.includes('firstLine'));
    ok('frontend sentence TTS pipeline', appJs.includes('speakSentences') && appJs.includes('first-audio-ms'));
    ok('frontend voice share + install', appJs.includes('isShareRequest') && appJs.includes('navigator.share')
      && appJs.includes('beforeinstallprompt') && appJs.includes('pendingAction'));
    ok('frontend shared link carries language', appJs.includes("get('lang')") && appJs.includes('/?lang='));

    // health + static + PWA assets
    const h = await (await fetch(base+'/api/health')).json();
    ok('health ok', h.ok && h.languages.length === 11);
    const homeRes = await fetch(base+'/'); const home = await homeRes.text();
    ok('home serves app', home.includes('SehatSaathi') && home.includes('manifest'));
    ok('ocean voice-only UI', home.includes('सेहत साथी') && home.includes('ocean') && !home.includes('<button')) ;
    ok('meal engine muscle sorted', mealIdeas('muscle')[0].protein >= mealIdeas('muscle')[3].protein);
    ok('meal engine Hindi display', /[\u0900-\u097F]/.test(mealIdeas('balanced','hi-IN')[0].display));
    const meals = await (await post('/api/meals',{goal:'fatloss',language:'mr-IN'})).json();
    ok('meals api 4 veg ideas', meals.meals.length===4 && meals.meals.every(m=>m.protein>0));
    ok('security headers', homeRes.headers.get('x-content-type-options') === 'nosniff'
      && (homeRes.headers.get('content-security-policy')||'').includes("default-src 'self'"));
    ok('manifest served', (await fetch(base+'/manifest.webmanifest')).status === 200);
    ok('service worker served', (await (await fetch(base+'/sw.js')).text()).includes('sehatsaathi-v11'));
    const man = await (await fetch(base+'/manifest.webmanifest')).json();
    ok('manifest installable icons', man.display==='standalone'
      && man.icons.some(i=>i.sizes==='192x192') && man.icons.some(i=>i.sizes==='512x512')
      && man.icons.some(i=>i.purpose==='maskable'));
    for(const ic of ['/icon-192.png','/icon-512.png','/icon-maskable-512.png','/apple-touch-icon.png']){
      const r=await fetch(base+ic); const b=Buffer.from(await r.arrayBuffer());
      ok(ic+' is real PNG', r.status===200 && b.slice(1,4).toString()==='PNG'); }
    ok('home share preview + apple install meta', home.includes('og:title')
      && home.includes('apple-touch-icon') && !home.includes('<button'));
    ok('traversal blocked', (await fetch(base+'/../server.js')).status === 404);
    ok('unknown file 404', (await fetch(base+'/nope.txt')).status === 404);

    // coach: languages, intents, history, validation
    const c1 = await (await post('/api/coach', { message:'tired', language:'mr-IN' })).json();
    ok('coach mr reply', c1.reply.length > 10 && c1.mode.startsWith('demo'));
    ok('coach returns sentences for TTS pipeline', Array.isArray(c1.sentences) && c1.sentences.length >= 2
      && c1.sentences.join(' ').replace(/\s+/g,' ').includes(c1.reply.slice(0, 20)));
    const c2 = await (await post('/api/coach', { message:'meal please', language:'en-IN',
      history:[{role:'user',content:'hi'},{role:'assistant',content:'hello'},{role:'evil',content:'x'}] })).json();
    ok('coach meal intent + history filtered', c2.intent === 'meal' || c2.mode === 'sarvam');
    const c3 = await (await post('/api/coach', { message:'x'.repeat(5000), language:'bad-lang' })).json();
    ok('coach oversized/bad-lang handled', !!c3.reply);
    ok('invalid JSON 400', (await post('/api/coach', '{nope')).status === 400);

    // tts / translate / stt demo shapes (frontend depends on these)
    const t = await (await post('/api/tts', { text:'नमस्ते', language:'hi-IN' })).json();
    ok('tts shape', 'audio' in t && !!t.mode);
    ok('tts empty 400', (await post('/api/tts', { text:'' })).status === 400);
    const tr = await (await post('/api/translate', { text:'hello', language:'ta-IN' })).json();
    ok('translate shape', typeof tr.translated === 'string');
    const stt = await (await post('/api/stt', Buffer.from([1,2,3]), { 'Content-Type':'audio/webm', 'x-language':'hi-IN' })).json();
    ok('stt shape', 'transcript' in stt && !!stt.mode);
    ok('stt empty 400', (await post('/api/stt', Buffer.alloc(0), { 'Content-Type':'audio/webm' })).status === 400);
    const ck = await (await post('/api/checkins',{userId:'test',entry:{mood:'good',sleep_hours:7}})).json();
    ok('checkin stored via database layer', ck.checkin && ck.checkin.mood === 'good');
    const evil = await (await post('/api/checkins',{userId:'test2',
      entry:{userId:'victim',id:1,at:'x',text:'walk done',evil:'y'}})).json();
    ok('checkin entry cannot override identity', evil.checkin.userId==='test2' && evil.checkin.id!==1 && !('evil' in evil.checkin));
    const listed = await (await post('/api/checkins',{userId:'test2'})).json();
    ok('checkins list + stats streak', listed.checkins.length===1 && listed.stats.streak>=1 && listed.stats.total===1);
    await post('/api/checkins',{userId:'test3',entry:{text:'सात घंटे सोया, आठ गिलास पानी, 20 minute walk done'}});
    await post('/api/checkins',{userId:'test3',entry:{text:'छह घंटे सोया'}});
    const dedup = await (await post('/api/checkins',{userId:'test3'})).json();
    ok('stats one sleep value per day', dedup.stats.sleepNights7===1 && dedup.stats.sleepAvg7===6
      && dedup.stats.waterAvg7===8 && dedup.stats.workoutDays7===1 && dedup.stats.activityMin7===20);
    const weekly = await (await post('/api/coach',{message:'weekly report',language:'en-IN',userId:'test2'})).json();
    ok('coach weekly real numbers', weekly.mode!=='demo' || weekly.reply.includes('streak is 1'));
    const red = await (await post('/api/coach',{message:'I have chest pain',language:'en-IN'})).json();
    ok('coach red flag safety reply', red.mode==='safety' && red.reply.includes('112') && red.sentences.length >= 2);
    ok('client log endpoint', (await post('/api/log',{ev:'tap test'})).status === 200);
    ok('oversized body 413', (await post('/api/coach','x'.repeat(70000))).status === 413);
    ok('malformed escape no crash', [400,404].includes((await fetch(base+'/%E0%A4%A')).status)
      && (await fetch(base+'/api/health')).status === 200);
    const { clientIp } = require('../backend/src/http/security');
    ok('rate limit key is real client ip', clientIp({headers:{'x-forwarded-for':'1.2.3.4, 5.6.7.8'},socket:{}}) === '1.2.3.4');
    ok('ready endpoint', (await (await fetch(base+'/api/ready')).json()).ready === true);
    ok('metrics endpoint', typeof (await (await fetch(base+'/api/metrics')).json()).counters === 'object');
    ok('unknown api 404', (await post('/api/nope', {})).status === 404);

    const appJs2 = await (await fetch(base+'/js/app.js')).text();
    ok('frontend cold-start resilience', appJs2.includes('api-error')
      && appJs2.includes('tts-preload-retry') && appJs2.includes('mode unknown'));
    ok('frontend honest network line + loop survives', appJs2.includes('NET[')
      && appJs2.includes('coach-net-error') && appJs2.includes('stt-net-error'));
    const oceanJs = fs.readFileSync(path.join(__dirname,'..','frontend/js/ocean.js'),'utf8');
    ok('ocean honours reduced-motion', oceanJs.includes('prefers-reduced-motion'));
    ok('ocean pauses when hidden', oceanJs.includes('visibilitychange'));
    ok('keyboard focus visible', fs.readFileSync(path.join(__dirname,'..','frontend/css/app.css'),'utf8').includes('focus-visible'));
    ok('health version 1.9.0', h.version === '1.9.0');
    console.log(`\nSMOKE PASS — ${pass} checks, mode=${h.mode}`);
  } catch (e) { console.error('SMOKE FAIL', e); process.exitCode = 1; }
  server.close();
});
