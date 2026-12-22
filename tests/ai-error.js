const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
(async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: '/tmp/pathline-userdata' }) });
  const win = await app.firstWindow();
  await signIn(win);
  await win.waitForTimeout(1200);
  const bad = await win.evaluate(async () => {
    try { await window.pathline.ai.verify({ providerId: 'gemini', key: 'AIzaSyBOGUSKEYFORTESTING1234567890abcdefg' }); return { ok: true }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  console.log('gemini bad key ->', JSON.stringify(bad));
  const openaiBad = await win.evaluate(async () => {
    try { await window.pathline.ai.verify({ providerId: 'p-test', key: 'sk-bogus', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' }); return { ok: true }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  console.log('openai-compatible bad key ->', JSON.stringify(openaiBad));
  const suggest = await win.evaluate(async () => {
    try { await window.pathline.ai.suggest({ kind: 'topic', ctx: { platform: 'يوتيوب', channel: 'x', type: 'شورتس' } }); return { ok: true }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  console.log('suggest without key ->', JSON.stringify(suggest));
  await app.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(1); });
