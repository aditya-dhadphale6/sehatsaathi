// Voice conversation, like a doctor: he speaks first, listens, asks.
// iOS rules honoured: greeting pre-loaded, tap unlocks audio, mic audio
// converted to WAV for Saaras, tap never kills a thinking/speaking reply.
const $=id=>document.getElementById(id);
let LANG=localStorage.getItem('ss_lang')||'hi-IN';
const SUPPORTED=['hi-IN','mr-IN','en-IN','ta-IN','te-IN','bn-IN','kn-IN','ml-IN','gu-IN','pa-IN','od-IN'];
let state='idle',history=[],stream=null,recorder=null,chunks=[],audioCtx=null,levelRaf=null,micLevel=0,currentAudio=null,started=false;
const FIRST={'hi-IN':'नमस्ते। मैं आपका सेहत साथी हूँ। आज कैसा महसूस हो रहा है?',
 'mr-IN':'नमस्कार। मी तुमचा सेहत साथी आहे. आज कसं वाटतंय?',
 'en-IN':'Hello. I am your Sehat Saathi. How are you feeling today?'};
const AGAIN={'hi-IN':'माफ़ कीजिए, आवाज़ साफ़ नहीं आई। फिर से बताइए, आज कैसा महसूस हो रहा है?',
 'mr-IN':'माफ करा, आवाज स्पष्ट आला नाही. पुन्हा सांगा, आज कसं वाटतंय?',
 'en-IN':'Sorry, I could not hear that clearly. Tell me again, how are you feeling today?'};
const BYE={'hi-IN':'कोई बात नहीं। जब मन हो, फिर छूकर बात कीजिए। मैं यहीं हूँ।',
 'mr-IN':'काही हरकत नाही. मन झालं की पुन्हा स्पर्श करून बोला. मी इथेच आहे.',
 'en-IN':'No problem. Tap again whenever you feel like talking. I am right here.'};
const MIC={'hi-IN':'माइक की अनुमति नहीं मिली। ब्राउज़र सेटिंग में माइक चालू करके फिर छूइए।',
 'mr-IN':'माइकची परवानगी मिळाली नाही. ब्राउझर सेटिंगमध्ये माइक चालू करून पुन्हा स्पर्श करा.',
 'en-IN':'Microphone permission was not given. Allow the microphone in browser settings, then tap again.'};
function setState(s){state=s;document.body.dataset.state=s;$('sr').textContent=s}

/* ---------- voice conversation, like a doctor ---------- */
function log(ev){try{fetch('/api/log',{method:'POST',headers:{'Content-Type':'application/json','x-preview-token':token()},body:JSON.stringify({ev,ua:navigator.userAgent.slice(0,80)})}).catch(()=>{})}catch(e){}}
function token(){return new URLSearchParams(location.search).get('k')||''}
async function api(path,opts={}){opts.headers={...(opts.headers||{}),'x-preview-token':token()};return fetch(path,opts)}
let playCtx=null,firstAudioPromise=null;
function unlockAudio(){try{if(!playCtx)playCtx=new (window.AudioContext||window.webkitAudioContext)();
 if(playCtx.state==='suspended')playCtx.resume()}catch(e){}}
function b64buf(b64){const bin=atob(b64),buf=new ArrayBuffer(bin.length),v=new Uint8Array(buf);
 for(let i=0;i<bin.length;i++)v[i]=bin.charCodeAt(i);return buf}
async function fetchTTS(text){const r=await api('/api/tts',{method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({text,language:LANG})});const j=await r.json();return j.audio||null}
const greetEl=new Audio();greetEl.preload='auto';
firstAudioPromise=fetchTTS(FIRST[LANG]||FIRST['hi-IN']).then(a=>{log('tts-preload '+(a?a.length:0));
 if(a)greetEl.src='data:audio/wav;base64,'+a;return a}).catch(e=>{log('tts-preload-error');return null});
async function playB64(b64){unlockAudio();
 const decoded=await playCtx.decodeAudioData(b64buf(b64));
 await new Promise(done=>{const src=playCtx.createBufferSource();src.buffer=decoded;
  src.connect(playCtx.destination);currentAudio=src;src.onended=done;src.start()})}
async function speak(text,preloaded){setState('speaking');log('speak-start');
 if(preloaded!==undefined&&greetEl.src){try{await new Promise((done,rej)=>{
   greetEl.onended=done;greetEl.onerror=rej;const pr=greetEl.play();
   if(pr)pr.then(()=>log('greet-playing')).catch(rej)});log('greet-ended');return}
  catch(e){log('greet-play-error '+(e&&e.name))}}
 try{const audio=preloaded!==undefined?await preloaded:await fetchTTS(text);
  log('tts-audio '+(audio?audio.length:0));
  if(audio){greetEl.src='data:audio/wav;base64,'+audio;
   await new Promise((done,rej)=>{greetEl.onended=done;greetEl.onerror=rej;
    const pr=greetEl.play();if(pr)pr.catch(rej)});log('reply-ended');return}}
 catch(e){log('speak-error '+(e&&e.name))}
 await new Promise(done=>{const u=new SpeechSynthesisUtterance(text);u.lang=LANG;u.rate=.95;
  u.onend=done;u.onerror=done;speechSynthesis.cancel();speechSynthesis.speak(u)})}
async function listen(){setState('listening');
 if(!stream)stream=await navigator.mediaDevices.getUserMedia({audio:true});
 chunks=[];recorder=new MediaRecorder(stream);
 recorder.ondataavailable=e=>chunks.push(e.data);
 const stopped=new Promise(r=>recorder.onstop=r);
 driveLevels();recorder.start();await stopped;stopLevels();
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
async function blobToWav(blob){unlockAudio();
 const decoded=await playCtx.decodeAudioData(await blob.arrayBuffer());
 const rate=16000,len=Math.floor(decoded.duration*rate);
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
function deviceId(){let id=localStorage.getItem('ss_device');
 if(!id){id='d'+Math.random().toString(36).slice(2,10);localStorage.setItem('ss_device',id)}return id}
function saveCheckin(transcript){try{api('/api/checkins',{method:'POST',
 headers:{'Content-Type':'application/json'},
 body:JSON.stringify({userId:deviceId(),entry:{text:transcript.slice(0,300),language:LANG,source:'voice'}})}).catch(()=>{})}catch(e){}}
async function converse(){started=true;unlockAudio();
 await speak(FIRST[LANG]||FIRST['hi-IN'],firstAudioPromise);
 if(!started)return;
 try{stream=await navigator.mediaDevices.getUserMedia({audio:true});log('mic-ok')}catch(e){log('mic-error '+(e&&e.name));await speak(MIC[LANG]||MIC['hi-IN']);started=false;setState('idle');return}
 let silent=0;
 while(started){
  let blob;try{blob=await listen()}catch(e){break}
  if(!started)break;
  setState('thinking');
  let transcript='';
  try{const wav=await blobToWav(blob).catch(()=>blob);
   const r=await api('/api/stt',{method:'POST',headers:{'Content-Type':wav.type||'audio/wav','x-language':LANG},body:wav});
   const j=await r.json();transcript=j.transcript||'';
   if(j.language&&SUPPORTED.includes(j.language)&&j.language!==LANG){LANG=j.language;localStorage.setItem('ss_lang',LANG);log('lang-switch '+LANG)}
   log('transcript-len '+transcript.length)}catch(e){log('stt-error')}
  if(!started)break;
  if(!transcript.trim()){silent++;
   if(silent>=2){await speak(BYE[LANG]||BYE['hi-IN']);break}
   await speak(AGAIN[LANG]||AGAIN['hi-IN']);continue}
  silent=0;saveCheckin(transcript);
  let reply='';
  try{const r=await api('/api/coach',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({message:transcript,language:LANG,history,context:'Voice conversation. Ask like a caring doctor.'})});
   reply=(await r.json()).reply||''}catch(e){}
  if(!started)break;
  if(reply)history.push({role:'user',content:transcript},{role:'assistant',content:reply});history=history.slice(-8);
  await speak(reply||(AGAIN[LANG]||AGAIN['hi-IN']));
 }
 setState('idle')}
function stopAll(){started=false;setState('idle');
 if(currentAudio){try{currentAudio.stop()}catch(e){}currentAudio=null}
 if(window.speechSynthesis)speechSynthesis.cancel();
 if(recorder&&recorder.state==='recording')recorder.stop();
 if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}}
document.body.addEventListener('click',()=>{log('tap started='+started+' state='+state);unlockAudio();
 if(!started)converse();
 else if(state==='listening'&&recorder&&recorder.state==='recording')recorder.stop()});
document.body.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!started)converse();else if(state==='listening'&&recorder&&recorder.state==='recording')recorder.stop()}});
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(()=>{});
