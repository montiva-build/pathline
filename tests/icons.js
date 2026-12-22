const { _electron: electron } = require('playwright-core');
const fs = require('fs');
const path = require('path');
const OUT = '/tmp/shots-icons';
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (n, c, e) => { results.push({ n, c: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + e : '')); };

async function scanIcons(win, label) {
  const bad = await win.evaluate(() => Array.from(document.images)
    .filter((img) => img.classList.contains('ico'))
    .map((img) => ({ src: img.getAttribute('src'), w: img.naturalWidth, h: img.naturalHeight, visible: !!(img.offsetWidth || img.offsetHeight) }))
    .filter((i) => i.w === 0 || i.h === 0));
  const count = await win.evaluate(() => Array.from(document.images).filter((i) => i.classList.contains('ico')).length);
  check('all icons load: ' + label, bad.length === 0, bad.length ? JSON.stringify(bad.slice(0, 4)) : count + ' icons');
  return count;
}

(async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PATHLINE_USERDATA: '/tmp/pathline-userdata' }) });
  const win = await app.firstWindow();
  const errs = [];
  win.on('pageerror', (e) => errs.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await win.waitForTimeout(1600);

  await scanIcons(win, 'board (dark)');
  await win.screenshot({ path: OUT + '/board-dark.png' });

  // day editor
  await win.click('[data-act="edit-day"]');
  await win.waitForSelector('#d-topic');
  await win.waitForTimeout(300);
  await scanIcons(win, 'day editor');
  await win.screenshot({ path: OUT + '/day-editor.png' });
  await win.keyboard.press('Escape');
  await win.waitForTimeout(250);

  // platforms manager
  await win.click('#btn-manage-types');
  await win.waitForSelector('#pl-new');
  await win.waitForTimeout(300);
  await scanIcons(win, 'platforms manager');
  await win.screenshot({ path: OUT + '/platforms.png' });
  await win.keyboard.press('Escape');
  await win.waitForTimeout(250);

  // settings tabs
  await win.click('#btn-settings');
  await win.waitForSelector('[data-tab="ai"]');
  await win.waitForTimeout(300);
  await scanIcons(win, 'settings / ai');
  await win.screenshot({ path: OUT + '/settings-ai.png' });
  await win.click('[data-tab="data"]'); await win.waitForTimeout(250);
  await scanIcons(win, 'settings / data');
  await win.screenshot({ path: OUT + '/settings-data.png' });
  await win.click('.modal [data-close]'); await win.waitForTimeout(250);

  // assistant quick actions (icons on the buttons)
  await scanIcons(win, 'assistant quick actions');

  // light theme
  await win.click('#btn-settings'); await win.waitForSelector('#set-theme');
  await win.click('#set-theme [data-t="light"]'); await win.waitForTimeout(400);
  await win.click('.modal [data-close]'); await win.waitForTimeout(400);
  await scanIcons(win, 'board (light)');
  await win.screenshot({ path: OUT + '/board-light.png' });

  // first run screen
  await win.evaluate(async () => { await window.pathline.ai.remove({ providerId: 'groq-default' }); await window.pathline.ai.remove({ providerId: 'cohere-default' }); await window.pathline.setSettings({ onboardingDone: false }); });
  await win.reload(); await win.waitForTimeout(1200);
  await scanIcons(win, 'first run');
  await win.screenshot({ path: OUT + '/first-run-light.png' });
  await win.click('#fr-skip'); await win.waitForTimeout(300);

  check('no renderer errors', errs.length === 0, errs.join(' | '));
  const failed = results.filter((r) => !r.c);
  console.log('\nSUMMARY ' + (results.length - failed.length) + '/' + results.length);
  await app.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
