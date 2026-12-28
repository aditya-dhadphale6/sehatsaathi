// SehatSaathi — voice-first Indian-language health companion.
// पानी ही जीवन है। Water is life; good life is good sehat.
// Thin entry point: structure lives in src/ (see docs/ARCHITECTURE.md).
const { server } = require('./src/app');
const { KEY, PORT, LANGS } = require('./src/config');
const { DEMO, demoReply, intentOf, redFlagReply } = require('./src/coach/demo');
const { MEALS, mealIdeas } = require('./src/meals/engine');
if (require.main === module) {
  server.listen(PORT, () => console.log(`SehatSaathi http://localhost:${PORT} mode=${KEY ? 'sarvam' : 'demo'}`));
  // Graceful shutdown: finish in-flight voice turns, then exit (deploys/rolling restarts).
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => {
    console.log(sig, 'draining…'); server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 10000).unref(); });
}
module.exports = { server, DEMO, LANGS, demoReply, intentOf, redFlagReply, mealIdeas, MEALS };
