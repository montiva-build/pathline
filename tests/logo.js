const { _electron: electron } = require('playwright-core');
const fs = require('fs');
(async () => {
  fs.rmSync('/tmp/pathline-logo', { recursive: true, force: true });
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: '/tmp/pathline-logo' }) });
  const win = await app.firstWindow();
  await win.waitForTimeout(1200);
  await win.evaluate(() => window.pathline.setSettings({ onboardingDone: true }));
  await win.reload(); await win.waitForTimeout(1000);
  const ch = await win.evaluate((p) => window.pathline.addChannel({ platformId: 'youtube', name: 'قناة بلوجو', logoPath: p }), '/tmp/test-logo.png');
  console.log('channel', JSON.stringify(ch.channel));
  await win.evaluate((id) => window.pathline.setSettings({ activeChannelId: id }), ch.channel.id);
  await win.reload(); await win.waitForTimeout(1400);
  const info = await win.evaluate(() => { const img = document.querySelector('.chip .logo'); return img ? { src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight } : null; });
  console.log('chip logo', JSON.stringify(info));
  await win.screenshot({ path: '/tmp/shots-e2e/logo.png' });
  await app.close();
  process.exit(info && info.w > 0 ? 0 : 1);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
