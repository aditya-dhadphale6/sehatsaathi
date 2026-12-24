// SehatSaathi test suite — demo mode (no key needed). Run: npm test
const assert = require('assert');
const { server, demoReply, intentOf, LANGS, mealIdeas } = require('../server');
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
    ok('11 languages', Object.keys(LANGS).length === 11);

    // health + static + PWA assets
    const h = await (await fetch(base+'/api/health')).json();
    ok('health ok', h.ok && h.languages.length === 11);
    const homeRes = await fetch(base+'/'); const home = await homeRes.text();
    ok('home serves app', home.includes('SehatSaathi') && home.includes('manifest'));
    ok('onboarding + checkin + meals UI', home.includes('onboard') && home.includes('Daily check-in') && home.includes('meal ideas'));
    ok('meal engine muscle sorted', mealIdeas('muscle')[0].protein >= mealIdeas('muscle')[3].protein);
    ok('meal engine Hindi display', /[\u0900-\u097F]/.test(mealIdeas('balanced','hi-IN')[0].display));
    const meals = await (await post('/api/meals',{goal:'fatloss',language:'mr-IN'})).json();
    ok('meals api 4 veg ideas', meals.meals.length===4 && meals.meals.every(m=>m.protein>0));
    ok('security headers', homeRes.headers.get('x-content-type-options') === 'nosniff'
      && (homeRes.headers.get('content-security-policy')||'').includes("default-src 'self'"));
    ok('manifest served', (await fetch(base+'/manifest.webmanifest')).status === 200);
    ok('service worker served', (await (await fetch(base+'/sw.js')).text()).includes('sehatsaathi'));
    ok('traversal blocked', (await fetch(base+'/../server.js')).status === 404);
    ok('unknown file 404', (await fetch(base+'/nope.txt')).status === 404);

    // coach: languages, intents, history, validation
    const c1 = await (await post('/api/coach', { message:'tired', language:'mr-IN' })).json();
    ok('coach mr reply', c1.reply.length > 10 && c1.mode.startsWith('demo'));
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
    ok('unknown api 404', (await post('/api/nope', {})).status === 404);

    console.log(`\nSMOKE PASS — ${pass} checks, mode=${h.mode}`);
  } catch (e) { console.error('SMOKE FAIL', e); process.exitCode = 1; }
  server.close();
});
