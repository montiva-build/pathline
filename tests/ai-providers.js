const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const fs = require('fs');
const USERDATA = '/tmp/pathline-prov';
fs.rmSync(USERDATA, { recursive: true, force: true });
const check = (n, c, e) => console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 180) : ''));
(async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: USERDATA }) });
  const win = await app.firstWindow();
  await signIn(win);
  await win.waitForTimeout(1500);
  const st = await win.evaluate(() => window.pathline.getState());
  const names = st.ai.providers.map((p) => p.name + (p.hasKey ? '✓' : '✗'));
  check('both providers ship with keys', st.ai.providers.length === 2 && st.ai.providers.every((p) => p.hasKey), names.join(', '));
  check('Groq is the active provider', st.ai.provider === 'groq-default', st.ai.provider);

  const ch = await win.evaluate(() => window.pathline.addChannel({ platformId: 'youtube', name: 'قناة' }));
  await win.evaluate((id) => window.pathline.setSettings({ activeChannelId: id, activeTypeId: 'shorts' }), ch.channel.id);
  await win.reload(); await win.waitForTimeout(1000);

  const groq = await win.evaluate(async () => {
    try { const r = await window.pathline.ai.suggest({ kind: 'topic', ctx: { platform: 'يوتيوب', channel: 'قناة', type: 'شورتس', weekLabel: 'x', days: [], previous: [] } }); return { ok: true, topic: r.topic, model: r.model }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  check('Groq suggestion works', groq.ok && !!groq.topic, JSON.stringify(groq).slice(0, 160));

  await win.evaluate(() => window.pathline.ai.setActive({ providerId: 'cohere-default' }));
  await win.reload(); await win.waitForTimeout(1200);
  const coh = await win.evaluate(async () => {
    try { const r = await window.pathline.ai.suggest({ kind: 'times', ctx: { platform: 'يوتيوب', channel: 'قناة', type: 'شورتس', weekLabel: 'x', days: [], previous: [] } }); return { ok: true, times: r.times.length, model: r.model }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  check('Cohere works after switching', coh.ok && coh.times > 0, JSON.stringify(coh).slice(0, 160));
  await win.evaluate(() => window.pathline.ai.setActive({ providerId: 'groq-default' }));
  const st2 = await win.evaluate(() => window.pathline.getState());
  check('active provider back to Groq', st2.ai.provider === 'groq-default');
  await win.screenshot({ path: '/tmp/shots-ai/providers.png' });
  await app.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
