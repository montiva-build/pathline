const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const path = require('path');
(async () => {
  const app = await electron.launch({
    args: ['dist/win-unpacked/resources/app.asar', '--no-sandbox'],
    cwd: '/tmp/pathline',
    env: Object.assign({}, process.env, { PATHLINE_USERDATA: '/tmp/pathline-userdata' })
  });
  const win = await app.firstWindow();
  await signIn(win);
  const errors = [];
  win.on('pageerror', (e) => errors.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await win.waitForTimeout(2000);
  const text = await win.evaluate(() => document.body.innerText);
  const version = await win.evaluate(() => window.pathline.info().then((i) => i.version));
  await win.screenshot({ path: '/tmp/shots-e2e/packaged.png' });
  console.log('version', version);
  console.log('rendered', text.includes('خطة الأسبوع'), '| channels', text.includes('طريق الإسلام'), '| day', text.includes('أصحاب الكهف'));
  console.log('errors', JSON.stringify(errors));
  await app.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(1); });
