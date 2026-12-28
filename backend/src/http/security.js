// HTTP plumbing: body limits, rate limit, security headers, CSP.
const hits = new Map();
function clientIp(req) {
  // Behind Render's proxy every user shares remoteAddress; the first
  // X-Forwarded-For hop is the real client, so rate-limit on that.
  const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return xff || req.socket.remoteAddress || '?';
}
function rateLimited(ip) { const now = Date.now(), win = hits.get(ip) || [];
  const fresh = win.filter(ts => now - ts < 60000); fresh.push(now); hits.set(ip, fresh);
  if (hits.size > 5000) { for (const [k, v] of hits) if (!v.some(ts => now - ts < 60000)) hits.delete(k); }
  return fresh.length > 90; } // a voice turn is ~4 calls; 90/min is generous, abuse still capped
function send(res, code, type, data, extra = {}) { if (res.writableEnded) return;
  res.writeHead(code, { 'Content-Type': type,
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self'; media-src 'self' data: blob:; img-src 'self' data: blob:",
  ...extra }); res.end(data); }
const json = (res, code, obj) => send(res, code, 'application/json', JSON.stringify(obj));
function readBody(req, cap) { return new Promise((resolve, reject) => {
  const chunks = []; let n = 0, over = false;
  req.on('data', c => { n += c.length;
    if (n > cap) { over = true; chunks.length = 0; } // drain, don't destroy: client still gets its 413
    else if (!over) chunks.push(c); });
  req.on('end', () => over ? reject(new Error('too_large')) : resolve(Buffer.concat(chunks)));
  req.on('error', reject); }); }
module.exports = { rateLimited, clientIp, send, json, readBody };
