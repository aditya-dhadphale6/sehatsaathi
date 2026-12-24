// HTTP plumbing: body limits, rate limit, security headers, CSP.
const hits = new Map();
function rateLimited(ip){ const now = Date.now(), win = hits.get(ip) || [];
  const fresh = win.filter(ts => now - ts < 60000); fresh.push(now); hits.set(ip, fresh);
  if (hits.size > 5000) hits.clear();
  return fresh.length > 60; }
function send(res, code, type, data, extra={}){ res.writeHead(code, { 'Content-Type':type,
  'X-Content-Type-Options':'nosniff', 'X-Frame-Options':'DENY', 'Referrer-Policy':'no-referrer',
  'Content-Security-Policy':"default-src 'self'; script-src 'self' '; style-src 'self'; media-src 'self' data: blob:; img-src 'self' data: blob:",
  ...extra }); res.end(data); }
const json = (res, code, obj) => send(res, code, 'application/json', JSON.stringify(obj));
function readBody(req, cap){ return new Promise((resolve, reject)=>{ const chunks=[]; let n=0;
  req.on('data', c=>{ n+=c.length; if (n>cap){ reject(new Error('too_large')); req.destroy(); } else chunks.push(c); });
  req.on('end', ()=>resolve(Buffer.concat(chunks))); req.on('error', reject); }); }

module.exports = { rateLimited, send, json, readBody };
