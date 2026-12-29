// Voice conversation, like a doctor: he speaks first, listens, asks.
// iOS rules honoured: greeting pre-loaded, tap unlocks audio, mic audio
// converted to WAV for Saaras, tap never kills a thinking/speaking reply.
// Demo mode (no Sarvam key on the server) still converses end-to-end via
// browser speech recognition + browser voice; the ocean never dead-ends.
const $=id=>document.getElementById(id);
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},
 set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const SUPPORTED=['hi-IN','mr-IN','en-IN','ta-IN','te-IN','bn-IN','kn-IN','ml-IN','gu-IN','pa-IN','od-IN'];
let LANG=SUPPORTED.includes(store.get('ss_lang'))?store.get('ss_lang'):'hi-IN';
// A shared link carries the sender's language (?lang=mr-IN): mother opens
// it and he already speaks her language, no picker, no text.
try{const q=new URLSearchParams(location.search).get('lang');
 if(SUPPORTED.includes(q)){LANG=q;store.set('ss_lang',LANG)}}catch(e){}
let state='idle',history=[],stream=null,recorder=null,chunks=[],audioCtx=null,levelRaf=null,micLevel=0,started=false;
let recog=null,useBrowserSTT=false;
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const FIRST={'hi-IN':'नमस्ते। मैं आपका सेहत साथी हूँ। आज कैसा महसूस हो रहा है?',
 'mr-IN':'नमस्कार। मी तुमचा सेहत साथी आहे. आज कसं वाटतंय?',
 'en-IN':'Hello. I am your Sehat Saathi. How are you feeling today?',
 'ta-IN':'வணக்கம். நான் உங்கள் சேஹத் சாத்தி. இன்று எப்படி உணர்கிறீர்கள்?',
 'te-IN':'నమస్కారం. నేను మీ సేహత్ సాథీని. ఈరోజు ఎలా అనిపిస్తోంది?',
 'bn-IN':'নমস্কার। আমি আপনার সেহত সাথী। আজ কেমন লাগছে?',
 'kn-IN':'ನಮಸ್ಕಾರ. ನಾನು ನಿಮ್ಮ ಸೇಹತ್ ಸಾಥಿ. ಇಂದು ಹೇಗೆ ಅನಿಸುತ್ತಿದೆ?',
 'ml-IN':'നമസ്കാരം. ഞാൻ നിങ്ങളുടെ സേഹത്ത് സാഥിയാണ്. ഇന്ന് എങ്ങനെ തോന്നുന്നു?',
 'gu-IN':'નમસ્તે. હું તમારો સેહત સાથી છું. આજે કેવું લાગે છે?',
 'pa-IN':'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ। ਮੈਂ ਤੁਹਾਡਾ ਸੇਹਤ ਸਾਥੀ ਹਾਂ। ਅੱਜ ਕਿਵੇਂ ਮਹਿਸੂਸ ਹੋ ਰਿਹਾ ਹੈ?',
 'od-IN':'ନମସ୍କାର। ମୁଁ ଆପଣଙ୍କ ସେହତ ସାଥୀ। ଆଜି କେମିତି ଲାଗୁଛି?'};
const AGAIN={'hi-IN':'माफ़ कीजिए, आवाज़ साफ़ नहीं आई। फिर से बताइए, आज कैसा महसूस हो रहा है?',
 'mr-IN':'माफ करा, आवाज स्पष्ट आला नाही. पुन्हा सांगा, आज कसं वाटतंय?',
 'en-IN':'Sorry, I could not hear that clearly. Tell me again, how are you feeling today?',
 'ta-IN':'மன்னிக்கவும், குரல் தெளிவாக இல்லை. மீண்டும் சொல்லுங்கள், இன்று எப்படி உணர்கிறீர்கள்?',
 'te-IN':'క్షమించండి, శబ్దం స్పష్టంగా రాలేదు. మళ్లీ చెప్పండి, ఈరోజు ఎలా అనిపిస్తోంది?',
 'bn-IN':'দুঃখিত, আওয়াজ পরিষ্কার আসেনি। আবার বলুন, আজ কেমন লাগছে?',
 'kn-IN':'ಕ್ಷಮಿಸಿ, ಧ್ವನಿ ಸ್ಪಷ್ಟವಾಗಿ ಬರಲಿಲ್ಲ. ಮತ್ತೆ ಹೇಳಿ, ಇಂದು ಹೇಗೆ ಅನಿಸುತ್ತಿದೆ?',
 'ml-IN':'ക്ഷമിക്കണം, ശബ്ദം വ്യക്തമായില്ല. വീണ്ടും പറയൂ, ഇന്ന് എങ്ങനെ തോന്നുന്നു?',
 'gu-IN':'માફ કરશો, અવાજ સ્પષ્ટ આવ્યો નહીં. ફરી કહો, આજે કેવું લાગે છે?',
 'pa-IN':'ਮਾਫ਼ ਕਰਨਾ, ਆਵਾਜ਼ ਸਾਫ਼ ਨਹੀਂ ਆਈ। ਫਿਰ ਦੱਸੋ, ਅੱਜ ਕਿਵੇਂ ਮਹਿਸੂਸ ਹੋ ਰਿਹਾ ਹੈ?',
 'od-IN':'କ୍ଷମା କରନ୍ତୁ, ସ୍ୱର ସ୍ପଷ୍ଟ ଆସିଲା ନାହିଁ। ପୁଣି କୁହନ୍ତୁ, ଆଜି କେମିତି ଲାଗୁଛି?'};
const BYE={'hi-IN':'कोई बात नहीं। जब मन हो, फिर छूकर बात कीजिए। मैं यहीं हूँ।',
 'mr-IN':'काही हरकत नाही. मन झालं की पुन्हा स्पर्श करून बोला. मी इथेच आहे.',
 'en-IN':'No problem. Tap again whenever you feel like talking. I am right here.',
 'ta-IN':'பரவாயில்லை. மனம் வரும்போது மீண்டும் தொட்டு பேசுங்கள். நான் இங்கேயே இருக்கிறேன்.',
 'te-IN':'పర్వాలేదు. మనసు వచ్చినప్పుడు మళ్లీ తాకి మాట్లాడండి. నేను ఇక్కడే ఉన్నాను.',
 'bn-IN':'কোনো ব্যাপার নয়। মন হলে আবার ছুঁয়ে কথা বলুন। আমি এখানেই আছি।',
 'kn-IN':'ಪರವಾಗಿಲ್ಲ. ಮನಸ್ಸಾದಾಗ ಮತ್ತೆ ಸ್ಪರ್ಶಿಸಿ ಮಾತನಾಡಿ. ನಾನು ಇಲ್ಲೇ ಇದ್ದೇನೆ.',
 'ml-IN':'സാരമില്ല. മനസ്സാകുമ്പോൾ വീണ്ടും തൊട്ട് സംസാരിക്കൂ. ഞാൻ ഇവിടെയുണ്ട്.',
 'gu-IN':'કોઈ વાંધો નહીં. મન થાય ત્યારે ફરી સ્પર્શ કરીને વાત કરો. હું અહીં જ છું.',
 'pa-IN':'ਕੋਈ ਗੱਲ ਨਹੀਂ। ਜਦੋਂ ਮਨ ਹੋਵੇ, ਫਿਰ ਛੂਹ ਕੇ ਗੱਲ ਕਰੋ। ਮੈਂ ਇੱਥੇ ਹੀ ਹਾਂ।',
 'od-IN':'କିଛି କଥା ନାହିଁ। ମନ ହେଲେ ପୁଣି ଛୁଇଁ କଥା ହୁଅନ୍ତୁ। ମୁଁ ଏଇଠି ଅଛି।'};
const MIC={'hi-IN':'माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग में माइक चालू करके फिर छूइए।',
 'mr-IN':'माइकची परवानगी मिळाली नाही. ब्राउझर सेटिंगमध्ये माइक चालू करून पुन्हा स्पर्श करा.',
 'en-IN':'Microphone permission was not given. Allow the microphone in browser settings, then tap again.',
 'ta-IN':'மைக் அனுமதி கிடைக்கவில்லை. உலாவி அமைப்பில் மைக்கை இயக்கிவிட்டு மீண்டும் தொடுங்கள்.',
 'te-IN':'మైక్ అనుమతి రాలేదు. బ్రౌజర్ సెట్టింగ్స్‌లో మైక్ ఆన్ చేసి మళ్లీ తాకండి.',
 'bn-IN':'মাইকের অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংয়ে মাইক চালু করে আবার ছুঁন।',
 'kn-IN':'ಮೈಕ್ ಅನುಮತಿ ಸಿಗಲಿಲ್ಲ. ಬ್ರೌಸರ್ ಸೆಟ್ಟಿಂಗ್‌ನಲ್ಲಿ ಮೈಕ್ ಆನ್ ಮಾಡಿ ಮತ್ತೆ ಸ್ಪರ್ಶಿಸಿ.',
 'ml-IN':'മൈക്ക് അനുമതി ലഭിച്ചില്ല. ബ്രൗസർ ക്രമീകരണത്തിൽ മൈക്ക് ഓൺ ചെയ്ത് വീണ്ടും തൊടൂ.',
 'gu-IN':'માઇકની પરવાનગી મળી નહીં. બ્રાઉઝર સેટિંગમાં માઇક ચાલુ કરીને ફરી સ્પર્શ કરો.',
 'pa-IN':'ਮਾਈਕ ਦੀ ਇਜਾਜ਼ਤ ਨਹੀਂ ਮਿਲੀ। ਬ੍ਰਾਊਜ਼ਰ ਸੈਟਿੰਗ ਵਿੱਚ ਮਾਈਕ ਚਾਲੂ ਕਰਕੇ ਫਿਰ ਛੂਹੋ।',
 'od-IN':'ମାଇକ୍ ଅନୁମତି ମିଳିଲା ନାହିଁ। ବ୍ରାଉଜର ସେଟିଂରେ ମାଇକ୍ ଚାଲୁ କରି ପୁଣି ଛୁଅନ୍ତୁ।'};
const NET={'hi-IN':'माफ़ कीजिए, नेटवर्क धीमा है। एक पल रुकिए, फिर से बताइए।',
 'mr-IN':'माफ करा, नेटवर्क हळू आहे. एक क्षण थांबा, पुन्हा सांगा.',
 'en-IN':'Sorry, the network is slow. Wait a moment, then tell me again.'};
function setState(s){state=s;document.body.dataset.state=s;$('sr').textContent=s}
function log(ev){try{fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({ev,ua:navigator.userAgent.slice(0,80)})}).catch(()=>{})}catch(e){}}
async function api(path,opts={},timeoutMs=45000){
 for(let attempt=0;;attempt++){const ctl=new AbortController();
  const t=setTimeout(()=>ctl.abort(),timeoutMs);
  try{const r=await fetch(path,{...opts,signal:ctl.signal});clearTimeout(t);return r}
  catch(e){clearTimeout(t);log('api-error '+path+' '+(e&&e.name));
   if(attempt>=1)throw e;await new Promise(r=>setTimeout(r,1500))}}}
// Know the mode before the first tap: demo server -> browser ears from turn one.
(async()=>{for(let i=0;i<8;i++){try{const r=await fetch('/api/health');
  const h=await r.json();if(h.mode!=='sarvam'&&SR)useBrowserSTT=true;
  log('mode '+h.mode+' browserSTT='+useBrowserSTT);return}
 catch(e){await new Promise(r=>setTimeout(r,4000))}}
 if(SR)useBrowserSTT=true;log('mode unknown, browserSTT='+useBrowserSTT)})();
let playCtx=null,firstAudioPromise=null;
function unlockAudio(){try{if(!playCtx)playCtx=new (window.AudioContext||window.webkitAudioContext)();
 if(playCtx.state==='suspended'||playCtx.state==='interrupted')playCtx.resume()}catch(e){}}
async function fetchTTS(text){const r=await api('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({text,language:LANG})});const j=await r.json();return j.audio||null}
const greetEl=new Audio();greetEl.preload='auto';
let firstLine=FIRST[LANG];
// Returning saathi: if this device checked in before, he remembers the
// streak in his first line, like a doctor who knows you. Stats fetch is
// time-boxed so a cold server can never delay the greeting.
const BACK={'hi-IN':n=>'फिर से स्वागत है। आपकी स्ट्रीक '+n+' दिन की है। आज कैसा महसूस हो रहा है?',
 'mr-IN':n=>'पुन्हा स्वागत आहे. तुमची स्ट्रीक '+n+' दिवसांची आहे. आज कसं वाटतंय?',
 'en-IN':n=>'Welcome back. Your streak is '+n+' days. How are you feeling today?'};
async function pickFirstLine(){try{
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),1500);
  const r=await fetch('/api/checkins',{method:'POST',signal:ctl.signal,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:deviceId()})});
  clearTimeout(t);const s=(await r.json()).stats;
  if(s&&s.total&&s.streak>=1&&BACK[LANG])firstLine=BACK[LANG](s.streak);
  log('first-line streak='+(s?s.streak:0))}catch(e){}}
firstAudioPromise=pickFirstLine().then(()=>fetchTTS(firstLine))
 .then(async a=>{if(!a){await new Promise(r=>setTimeout(r,5000));
   a=await fetchTTS(firstLine).catch(()=>null);log('tts-preload-retry '+(a?a.length:0))}
  log('tts-preload '+(a?a.length:0));
  if(a)greetEl.src='data:audio/wav;base64,'+a;return a})
 .catch(()=>{log('tts-preload-error');return null});
function playEl(text){ // one shared element: iOS trusts it after the first tap
 return new Promise((done,rej)=>{let settled=false;
  const finish=fn=>{if(!settled){settled=true;clearTimeout(timer);fn()}};
  const timer=setTimeout(()=>{try{greetEl.pause()}catch(e){}finish(done)},
   Math.min(45000,4000+text.length*200)); // a stalled clip must never freeze the loop
  greetEl.onended=()=>finish(done);greetEl.onerror=()=>finish(()=>rej(new Error('audio')));
  const pr=greetEl.play();if(pr)pr.catch(e=>finish(()=>rej(e)))})}
async function speak(text,preloaded){setState('speaking');log('speak-start');
 if(preloaded!==undefined&&greetEl.src){try{await playEl(text);log('greet-ended');return}
  catch(e){log('greet-play-error '+(e&&e.name))}}
 try{const audio=preloaded!==undefined?await preloaded:await fetchTTS(text);
  log('tts-audio '+(audio?audio.length:0));
  if(audio){greetEl.src='data:audio/wav;base64,'+audio;await playEl(text);log('reply-ended');return}}
 catch(e){log('speak-error '+(e&&e.name))}
 await browserSpeak(text)}
function browserSpeak(text){ // demo ears' voice; also the per-sentence fallback
 return new Promise(done=>{let settled=false;
  const finish=()=>{if(!settled){settled=true;clearTimeout(timer);done()}};
  const timer=setTimeout(()=>{try{speechSynthesis.cancel()}catch(e){}finish()},
   Math.min(45000,4000+text.length*220)); // iOS sometimes never fires onend
  const u=new SpeechSynthesisUtterance(text);u.lang=LANG;u.rate=.95;
  u.onend=finish;u.onerror=finish;speechSynthesis.cancel();speechSynthesis.speak(u)})}
// Sentence pipeline: fetch sentence 1, start speaking it while sentence 2
// synthesises in parallel — time-to-first-audio drops from whole-reply
// TTS to one short sentence. Demo mode (no audio) speaks the full reply
// in browser voice so there are no gaps between sentences.
async function speakSentences(sentences,full){setState('speaking');
 if(!sentences||sentences.length<2)return speak(full);
 const t0=Date.now();let next=fetchTTS(sentences[0]).catch(()=>null);
 for(let i=0;i<sentences.length;i++){
  const audio=await next;
  if(i===0){log('first-audio-ms '+(Date.now()-t0)+' sentences='+sentences.length);
   if(!audio)return browserSpeak(full)}
  if(i+1<sentences.length)next=fetchTTS(sentences[i+1]).catch(()=>null);
  if(audio){greetEl.src='data:audio/wav;base64,'+audio;
   try{await playEl(sentences[i])}catch(e){await browserSpeak(sentences[i])}}
  else await browserSpeak(sentences[i])}}
async function listen(){setState('listening');
 if(!stream)stream=await navigator.mediaDevices.getUserMedia({audio:true});
 chunks=[];recorder=new MediaRecorder(stream);
 recorder.ondataavailable=e=>chunks.push(e.data);
 const stopped=new Promise(r=>recorder.onstop=r);
 const hardStop=setTimeout(()=>{if(recorder&&recorder.state==='recording')recorder.stop()},15000);
 driveLevels();recorder.start();await stopped;clearTimeout(hardStop);stopLevels();
 return new Blob(chunks,{type:recorder.mimeType||'audio/webm'})}
function driveLevels(){try{audioCtx=new (window.AudioContext||window.webkitAudioContext)();
 const src=audioCtx.createMediaStreamSource(stream),an=audioCtx.createAnalyser();an.fftSize=512;src.connect(an);
 const data=new Uint8Array(an.fftSize);let heard=false,silentSince=0;const began=Date.now();
 const loop=()=>{an.getByteTimeDomainData(data);let sum=0;
  for(const v of data){const x=(v-128)/128;sum+=x*x}
  const rms=Math.sqrt(sum/data.length);micLevel=Math.min(1,rms*3.2);
  if(rms>.018){heard=true;silentSince=0}else if(heard&&!silentSince)silentSince=Date.now();
  if(recorder&&recorder.state==='recording'&&((heard&&silentSince&&Date.now()-silentSince>2200)||Date.now()-began>15000)){recorder.stop();return}
  levelRaf=requestAnimationFrame(loop)};loop()}catch(e){}}
function stopLevels(){if(levelRaf)cancelAnimationFrame(levelRaf);if(audioCtx)audioCtx.close().catch(()=>{});
 audioCtx=null;micLevel=0}
function listenBrowser(){setState('listening'); // demo-mode ears: browser recognition
 return new Promise(done=>{let settled=false,text='';
  const pulse=setInterval(()=>{micLevel=.35+Math.abs(Math.sin(Date.now()/280))*.4},90);
  const finish=()=>{if(!settled){settled=true;clearInterval(pulse);micLevel=0;recog=null;done(text)}};
  try{recog=new SR();recog.lang=LANG;recog.interimResults=false;recog.maxAlternatives=1;
   recog.onresult=e=>{text=(e.results[0]&&e.results[0][0]&&e.results[0][0].transcript)||''};
   recog.onerror=e=>{log('recog-error '+(e&&e.error));if(e&&(e.error==='not-allowed'||e.error==='service-not-allowed'))text='__MIC__'};
   recog.onend=finish;recog.start();setTimeout(()=>{try{recog&&recog.stop()}catch(e){}finish()},15000);
  }catch(e){finish()}})}
async function blobToWav(blob){unlockAudio();
 if(playCtx.state==='suspended'){try{await Promise.race([playCtx.resume(),
  new Promise(r=>setTimeout(r,800))])}catch(e){}}
 const decoded=await playCtx.decodeAudioData(await blob.arrayBuffer());
 const rate=16000,len=Math.max(1,Math.floor(decoded.duration*rate));
 const off=new OfflineAudioContext(1,len,rate),src=off.createBufferSource();
 src.buffer=decoded;src.connect(off.destination);src.start();
 const rendered=await off.startRendering(),data=rendered.getChannelData(0);
 const buf=new ArrayBuffer(44+data.length*2),v=new DataView(buf);
 const wstr=(o,t)=>{for(let i=0;i<t.length;i++)v.setUint8(o+i,t.charCodeAt(i))};
 wstr(0,'RIFF');v.setUint32(4,36+data.length*2,true);wstr(8,'WAVEfmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);
 wstr(36,'data');v.setUint32(40,data.length*2,true);
 for(let i=0;i<data.length;i++){const x=Math.max(-1,Math.min(1,data[i]));
  v.setInt16(44+i*2,x<0?x*32768:x*32767,true)}
 return new Blob([buf],{type:'audio/wav'})}
async function listenSaaras(){ // record -> WAV -> Saaras auto-detect
 const blob=await listen();setState('thinking');
 const wav=await blobToWav(blob).catch(()=>blob);
 let j;try{const r=await api('/api/stt',{method:'POST',headers:{'Content-Type':wav.type||'audio/wav','x-language':LANG},body:wav},30000);
  j=await r.json()}catch(e){log('stt-net-error');
  if(SR){useBrowserSTT=true;return listenBrowser()}throw e}
 if((j.mode==='demo'||j.mode==='demo-fallback')&&SR){useBrowserSTT=true;log('stt-demo-switch-browser');
  return listenBrowser()}
 if(j.language&&SUPPORTED.includes(j.language)&&j.language!==LANG&&
    (j.language_probability==null||j.language_probability>=.5)){
  LANG=j.language;store.set('ss_lang',LANG);log('lang-switch '+LANG)}
 log('transcript-len '+((j.transcript||'').length));
 return j.transcript||''}
function deviceId(){let id=store.get('ss_device');
 if(!id){id='d'+Math.random().toString(36).slice(2,10)+Date.now().toString(36);store.set('ss_device',id)}return id}
function saveCheckin(transcript){try{api('/api/checkins',{method:'POST',
 headers:{'Content-Type':'application/json'},
 body:JSON.stringify({userId:deviceId(),entry:{text:transcript.slice(0,300),language:LANG,source:'voice'}})}).catch(()=>{})}catch(e){}}
async function converse(){started=true;unlockAudio();
 try{
  await speak(firstLine,firstAudioPromise);
  if(!useBrowserSTT){try{stream=await navigator.mediaDevices.getUserMedia({audio:true});log('mic-ok')}
   catch(e){log('mic-error '+(e&&e.name));await speak(MIC[LANG]);return}}
  let silent=0,netFails=0;
  while(started){
   let transcript='';
   try{transcript=useBrowserSTT&&SR?await listenBrowser():await listenSaaras()}
   catch(e){log('listen-error '+(e&&e.name));break}
   if(!started)break;
   if(transcript==='__MIC__'){await speak(MIC[LANG]);break}
   setState('thinking');
   if(!transcript.trim()){silent++;
    if(silent>=2){await speak(BYE[LANG]);break}
    await speak(AGAIN[LANG]);continue}
   silent=0;
   if(isShareRequest(transcript)){pendingAction='share';
    await speak(SHARE_TAP[LANG]||SHARE_TAP['en-IN']);break}
   if(isInstallRequest(transcript)){
    if(deferredInstall){pendingAction='install';
     await speak(INSTALL_TAP[LANG]||INSTALL_TAP['en-IN'])}
    else await speak(INSTALL_IOS[LANG]||INSTALL_IOS['en-IN']);
    break}
   saveCheckin(transcript);
   let reply='',sentences=null,netFail=false;
   try{const r=await api('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({message:transcript,language:LANG,history,userId:deviceId(),
      context:'Voice conversation. Ask like a caring doctor.'})});
    const cj=await r.json();reply=cj.reply||'';sentences=cj.sentences||null}
   catch(e){netFail=true;log('coach-net-error')}
   if(!started)break;
   if(reply)history.push({role:'user',content:transcript},{role:'assistant',content:reply});
   history=history.slice(-8);
   if(reply){netFails=0;await speakSentences(sentences,reply)}
   else if(netFail){netFails++;
    if(netFails>=2){await speak(BYE[LANG]);break}
    await speak(NET[LANG]||NET['en-IN'])}
   else await speak(AGAIN[LANG]);
  }
 }finally{ // whatever ended the loop, the next tap must be able to start again
  started=false;setState('idle');
  if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}
  log('converse-ended')}}

// --- Share + install, by voice only (no buttons, no extra text) ---
// Phones only open the share sheet / install prompt from a real tap, so
// he asks for one touch, and that touch does the job instead of talking.
let pendingAction=null,deferredInstall=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;log('install-available')});
window.addEventListener('appinstalled',()=>{deferredInstall=null;log('installed')});
const SHARE_TAP={'hi-IN':'बिल्कुल। दोस्तों को भेजने के लिए एक बार छूइए।',
 'mr-IN':'नक्की. मित्रांना पाठवण्यासाठी एकदा स्पर्श करा.',
 'en-IN':'Of course. Touch once to send me to your friends.'};
const INSTALL_TAP={'hi-IN':'बिल्कुल। मुझे फोन में लगाने के लिए एक बार छूइए।',
 'mr-IN':'नक्की. मला फोनमध्ये लावण्यासाठी एकदा स्पर्श करा.',
 'en-IN':'Of course. Touch once to put me on your phone.'};
const INSTALL_IOS={'hi-IN':'नीचे शेयर वाला निशान छूकर होम स्क्रीन पर जोड़िए, फिर मैं आपके फोन में रहूँगा।',
 'mr-IN':'खाली शेअरचं चिन्ह स्पर्श करून होम स्क्रीनवर जोडा, मग मी तुमच्या फोनमध्ये राहीन.',
 'en-IN':'Touch the share icon below and choose Add to Home Screen, then I will live on your phone.'};
function isShareRequest(t){return /(share|शेयर|शेअर|भेजो|भेजिए|पाठव|whatsapp|व्हाट्सएप|व्हॉट्सअॅप|दोस्तों को|मित्रांना)/i.test(t)}
function isInstallRequest(t){return /(install|इंस्टॉल|इन्स्टॉल|ऐप लगाओ|अॅप लावा|home screen|होम स्क्रीन|फोन में लगाओ|फोनमध्ये लाव)/i.test(t)}
async function sharePayload(){let streak=0;
 try{const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),1500);
  const r=await fetch('/api/checkins',{method:'POST',signal:ctl.signal,
   headers:{'Content-Type':'application/json'},body:JSON.stringify({userId:deviceId()})});
  clearTimeout(t);streak=((await r.json()).stats||{}).streak||0}catch(e){}
 const text=streak>=2
  ?'मेरी सेहत साथी स्ट्रीक '+streak+' दिन की है 🌊 पानी ही जीवन है — बात करो, सेहत बनाओ।'
  :'सेहत साथी 🌊 पानी ही जीवन है — कोई बटन नहीं, बस बात करो, सेहत बनाओ।';
 return {title:'SehatSaathi — सेहत साथी',text,url:location.origin+'/?lang='+LANG}}
async function doShare(){const p=await sharePayload();
 try{if(navigator.share){await navigator.share(p);log('shared')}
  else if(navigator.clipboard){await navigator.clipboard.writeText(p.text+' '+p.url);log('share-copied')}}
 catch(e){log('share-'+(e&&e.name))}} // user cancelling the sheet is fine
async function doInstall(){if(!deferredInstall)return;
 try{deferredInstall.prompt();const c=await deferredInstall.userChoice;
  log('install-'+(c&&c.outcome));deferredInstall=null}catch(e){log('install-error')}}
function tap(){log('tap started='+started+' state='+state);unlockAudio();
 if(pendingAction&&!started){const a=pendingAction;pendingAction=null;
  if(a==='share')doShare();else doInstall();return}
 if(!started)converse();
 else if(state==='listening'){
  if(recorder&&recorder.state==='recording')recorder.stop();
  else if(recog){try{recog.stop()}catch(e){}}}}
document.body.addEventListener('click',tap);
document.body.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();tap()}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
