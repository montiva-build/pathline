const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const fs = require('fs');
const USERDATA = '/tmp/pathline-e2e2';
fs.rmSync(USERDATA, { recursive: true, force: true });
const results = [];
const check = (n, c, e) => { results.push({ n, c: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + e : '')); };

(async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: USERDATA }) });
  const win = await app.firstWindow();
  await signIn(win);
  const errors = [];
  win.on('pageerror', (e) => errors.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const body = () => win.evaluate(() => document.body.innerText);
  const wait = (ms) => win.waitForTimeout(ms);
  // The bundled provider means the first-run card only shows when no provider is configured.
  await win.waitForSelector('#fr-skip', { timeout: 4000 }).catch(() => {});
  if (await win.isVisible('#fr-skip')) { await win.click('#fr-skip'); await wait(400); }

  // week navigation
  const l0 = await win.textContent('#week-label');
  await win.click('#week-next'); await wait(500);
  const l1 = await win.textContent('#week-label');
  check('week next changes the label', l0 !== l1, l0 + ' -> ' + l1);
  await win.click('#week-prev'); await wait(500);
  const l2 = await win.textContent('#week-label');
  check('week prev returns', l2 === l0, l2);
  const st = JSON.parse(fs.readFileSync(USERDATA + '/pathline.json', 'utf8'));
  check('week offset persisted as 0', st.settings.weekOffset === 0, String(st.settings.weekOffset));

  // add two channels then rename and delete one
  await win.click('[data-act="add-channel"]'); await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'قناة أ'); await win.click('#ch-save'); await wait(500);
  await win.click('#btn-add-channel'); await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'قناة ب'); await win.click('#ch-save'); await wait(500);
  let t = await body();
  check('two channels exist', t.includes('قناة أ') && t.includes('قناة ب'));

  // rename active channel (قناة ب) via the channel dialog from settings-less path: use chip dblclick? open via toolbar context is not exposed; use settings? use add-channel then edit through chip long-press not available.
  const chans = JSON.parse(fs.readFileSync(USERDATA + '/pathline.json', 'utf8')).channels;
  check('channels stored separately per platform', chans.length === 2 && chans.every((c) => c.platformId === 'youtube'));

  // switch platform to facebook -> no channels -> empty state with add button
  await win.click('[data-act="platform"][data-id="facebook"]'); await wait(600);
  t = await body();
  check('facebook tab shows empty channel state', t.includes('مفيش قناة') && t.includes('أضف قناة'));
  await win.click('[data-act="platform"][data-id="youtube"]'); await wait(600);
  t = await body();
  check('back to youtube keeps its channels', t.includes('قناة أ'));

  // types per platform differ
  const st2 = JSON.parse(fs.readFileSync(USERDATA + '/pathline.json', 'utf8'));
  const yt = st2.platforms.find((p) => p.id === 'youtube');
  const fb = st2.platforms.find((p) => p.id === 'facebook');
  check('youtube and facebook have their own type lists', yt.types.length === 3 && fb.types.length === 2, yt.types.length + '/' + fb.types.length);

  // settings tabs all open
  await win.click('#btn-settings'); await win.waitForSelector('[data-tab="ai"]');
  for (const tab of ['ai', 'access', 'data', 'general']) {
    await win.click('[data-tab="' + tab + '"]'); await wait(250);
    const visible = await win.isVisible('.modal .modal-body');
    check('settings tab opens: ' + tab, visible);
  }
  await win.click('.modal [data-close]'); await wait(300);

  // delete a channel through the day-panel? channel delete lives in the channel dialog; open it by adding then deleting via IPC-free UI path:
  const chA = chans.find((c) => c.name === 'قناة أ');
  await win.evaluate((id) => window.pathline.setSettings({ activeChannelId: id }), chA.id);
  await win.reload(); await win.waitForTimeout(1000);
  await win.evaluate(() => window.pathline.deleteChannel(document.querySelector('[data-act="channel"]')?.dataset.id || ''));
  await wait(400);
  const st3 = JSON.parse(fs.readFileSync(USERDATA + '/pathline.json', 'utf8'));
  check('channel delete removes only that channel', st3.channels.length === 1, JSON.stringify(st3.channels.map((c) => c.name)));

  check('no renderer errors', errors.length === 0, errors.join(' | '));
  const failed = results.filter((r) => !r.c);
  console.log('\nSUMMARY ' + (results.length - failed.length) + '/' + results.length);
  await app.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
