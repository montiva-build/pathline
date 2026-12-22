const { _electron: electron } = require('playwright-core');
const fs = require('fs');
const UD = '/tmp/pathline-release';
fs.rmSync(UD, { recursive: true, force: true });
(async () => {
  const app = await electron.launch({ args: ['/tmp/rel2/app/resources/app.asar', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  const errs = [];
  win.on('pageerror', (e) => errs.push(e.message));
  await win.waitForTimeout(1800);
  const st = await win.evaluate(() => window.pathline.getState());
  console.log('version', st.info.version, '| providers', st.ai.providers.map((p) => p.name + (p.hasKey ? '+key' : '')).join(','), '| active', st.ai.provider);
  const ch = await win.evaluate(() => window.pathline.addChannel({ platformId: 'youtube', name: 'قناة الإصدار' }));
  await win.evaluate((id) => window.pathline.setSettings({ activeChannelId: id, activeTypeId: 'shorts' }), ch.channel.id);
  await win.reload(); await win.waitForTimeout(1200);
  const r = await win.evaluate(async () => {
    try { const x = await window.pathline.ai.suggest({ kind: 'topic', ctx: { platform: 'يوتيوب', channel: 'قناة الإصدار', type: 'شورتس', weekLabel: '19 – 25 ديسمبر', days: [], previous: [] } }); return { ok: true, topic: x.topic }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  console.log('live suggestion from released artifact:', JSON.stringify(r).slice(0, 200));
  await win.screenshot({ path: '/tmp/shots-e2e/release.png' });
  console.log('errors', JSON.stringify(errs));
  await app.close();
  process.exit(r.ok ? 0 : 1);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
