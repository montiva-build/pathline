const { _electron: electron } = require('playwright-core');
const path = require('path');
(async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: '/tmp/pathline-dbg' }) });
  const win = await app.firstWindow();
  win.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  win.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
  await win.waitForTimeout(1200);
  if (await win.isVisible('#fr-skip')) { await win.click('#fr-skip'); await win.waitForTimeout(400); }
  await win.evaluate(() => { const b = document.getElementById('btn-manage-types'); if (b) b.click(); else console.log('no button'); });
  await win.waitForTimeout(800);
  console.log('OVERLAY', (await win.evaluate(() => document.getElementById('overlay-root').innerHTML)).slice(0, 300));
  await app.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(1); });
