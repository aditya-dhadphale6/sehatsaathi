// Central configuration. The Sarvam key lives ONLY here, server-side,
// from the environment — never in the repo, never sent to the browser.
const fs = require('fs'), path = require('path');
try { for (const l of fs.readFileSync(path.join(__dirname, '..', '..', '.env'), 'utf8').split('\n')) {
  const m = l.match(/^([A-Z_]+)=(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim(); } } catch {}
module.exports = {
  KEY: process.env.SARVAM_API_KEY || '',
  PORT: process.env.PORT || 4173,
  LANGS: { 'hi-IN':'Hindi','mr-IN':'Marathi','en-IN':'English','ta-IN':'Tamil','te-IN':'Telugu',
    'bn-IN':'Bengali','kn-IN':'Kannada','ml-IN':'Malayalam','gu-IN':'Gujarati','pa-IN':'Punjabi','od-IN':'Odia' }
};
