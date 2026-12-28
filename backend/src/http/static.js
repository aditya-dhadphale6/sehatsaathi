// Static files from frontend/ only. Normalised path check blocks traversal;
// subfolders (css/, js/) are served, nothing outside frontend/ ever is.
const fs = require('fs'), path = require('path');
const { send } = require('./security');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css',
  '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
const PUBLIC = path.join(__dirname, '..', '..', '..', 'frontend');
function serveStatic(req, res, url) {
  let rel;
  try { rel = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname).replace(/^\/+/, ''); }
  catch { return send(res, 400, 'text/plain', 'bad request'); } // malformed % escape must not crash us
  const fp = path.normalize(path.join(PUBLIC, rel));
  if (fp !== PUBLIC && !fp.startsWith(PUBLIC + path.sep)) return send(res, 403, 'text/plain', 'forbidden');
  fs.readFile(fp, (e, d) => e ? send(res, 404, 'text/plain', 'not found')
    : send(res, 200, MIME[path.extname(fp)] || 'application/octet-stream', d,
        { 'Cache-Control': 'no-cache' }));
}
module.exports = { serveStatic };
