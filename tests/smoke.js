const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const path = require('path');
const fs = require('fs');

(async () => {
  const app = await electron.launch({
    args: ['.', '--no-sandbox'],
    cwd: path.join(__dirname, '..'),
    env: Object.assign({}, process.env, { PATHLINE_USERDATA: process.env.SEED || '/tmp/pathline-userdata' })
  });
  const win = await app.firstWindow();
  await signIn(win);
  const errors = [];
  win.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  win.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await win.waitForTimeout(1800);
  const outDir = process.argv[2] || '/tmp/shots';
  fs.mkdirSync(outDir, { recursive: true });
  await win.screenshot({ path: path.join(outDir, 'board-dark.png') });
  const title = await win.title();
  const text = await win.evaluate(() => document.body.innerText.slice(0, 400));
  console.log('TITLE', title);
  console.log('TEXT', text.replace(/\n+/g, ' | '));
  console.log('ERRORS', JSON.stringify(errors, null, 1));
  await app.close();
})().catch((e) => { console.error('FAILED', e); process.exit(1); });
