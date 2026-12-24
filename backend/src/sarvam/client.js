// Sarvam API client: chat (sarvam-105b), Bulbul TTS, Saaras STT, Mayura translate.
// Timeout + no key/upstream-error leakage to clients.
const { KEY } = require('../config');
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

module.exports = { sarvam };
