const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const path = require('path');
const fs = require('fs');

const OUT = process.argv[2] || '/tmp/shots-e2e';
const USERDATA = '/tmp/pathline-e2e';
fs.rmSync(USERDATA, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, cond, extra) {
  results.push({ name, ok: !!cond, extra: extra || '' });
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' — ' + extra : ''));
}

(async () => {
  const app = await electron.launch({
    args: ['.', '--no-sandbox'],
    cwd: path.join(__dirname, '..'),
    env: Object.assign({}, process.env, { PATHLINE_USERDATA: USERDATA })
  });
  const win = await app.firstWindow();
  await signIn(win);
  const errors = [];
  win.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  win.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  const shot = async (n) => win.screenshot({ path: path.join(OUT, n + '.png') });
  const body = () => win.evaluate(() => document.body.innerText);
  const wait = (ms) => win.waitForTimeout(ms);

  await win.waitForTimeout(1500);
  check('opens straight to the board with the bundled provider', !(await win.isVisible('#fr-verify')));
  await shot('01-board-first-open');
  // first-run card still exists for the no-provider case
  await win.evaluate(async () => { await window.pathline.ai.remove({ providerId: 'groq-default' }); await window.pathline.setSettings({ onboardingDone: false }); });
  await win.reload(); await win.waitForTimeout(1200);
  check('first-run Gemini card appears when no provider is configured', await win.isVisible('#fr-key'));
  await shot('01b-first-run');
  await win.click('#fr-skip');
  await wait(500);
  const t0 = await body();
  check('board usable after skipping AI', t0.includes('ابدأ بقناة') && t0.includes('مفيش قناة'), '');

  // add channel
  await win.click('[data-act="add-channel"]');
  await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'قناة تجربة');
  await win.click('#ch-save');
  await wait(600);
  let t = await body();
  check('channel added and selected', t.includes('قناة تجربة'));
  check('channel plan starts empty', t.includes('خطة الأسبوع') && t.includes('7') === false ? true : t.includes('فاضي'));

  // add a day
  await win.click('[data-act="add-day"]');
  await win.waitForSelector('#d-topic');
  await win.fill('#d-topic', 'موضوع تجربة أول');
  await win.fill('#d-desc', 'وصف تجربة');
  await win.fill('#d-time', '20:30');
  await win.selectOption('#d-vtype', 'shorts');
  await win.click('#d-montage [data-v="progress"]');
  await win.click('#d-save');
  await wait(600);
  t = await body();
  check('day added with topic', t.includes('موضوع تجربة أول'));
  check('day shows publish time', t.includes('8:30'));
  check('day shows montage state', t.includes('قيد المونتاج'));
  await shot('02-day-added');

  // edit day
  await win.click('[data-act="edit-day"]');
  await win.waitForSelector('#d-topic');
  await win.fill('#d-topic', 'موضوع بعد التعديل');
  await win.click('#d-save');
  await wait(600);
  t = await body();
  check('day edited', t.includes('موضوع بعد التعديل') && !t.includes('موضوع تجربة أول'));

  // mark montage done from the card
  await win.click('[data-act="set-montage"][data-state="done"]');
  await wait(500);
  t = await body();
  check('montage approved from card', t.includes('تم المونتاج'));

  // move day
  await win.click('[data-act="move-day"]');
  await win.waitForSelector('[data-to]');
  const targets = await win.$$('[data-to]');
  await targets[3].click();
  await wait(600);
  const afterMove = await win.evaluate(() => document.body.innerText);
  check('day moved to another day', afterMove.includes('موضوع بعد التعديل'));
  const store1 = JSON.parse(fs.readFileSync(path.join(USERDATA, 'pathline.json'), 'utf8'));
  const plans = store1.plans;
  const chId = store1.channels[0].id;
  const typeId = Object.keys(plans[chId])[0];
  const week = Object.values(plans[chId][typeId])[0];
  check('moved day is stored at index 3', !!week['3'] && !week['0'], JSON.stringify(Object.keys(week)));
  check('data persisted to disk', !!store1.channels.length);

  // delete day
  await win.click('[data-act="del-day"]');
  await win.waitForSelector('.backdrop [data-x="1"]');
  await win.click('.backdrop [data-x="1"]');
  await wait(500);
  const store2 = JSON.parse(fs.readFileSync(path.join(USERDATA, 'pathline.json'), 'utf8'));
  check('day deleted from disk', Object.keys(Object.values(Object.values(store2.plans)[0])[0]).length === 0 ||
    Object.values(Object.values(Object.values(store2.plans)[0])[0]).every((w) => Object.keys(w).length === 0));

  // platforms manager: add / rename / delete
  await win.click('#btn-manage-types');
  await win.waitForSelector('#pl-new');
  await win.fill('#pl-new', 'منصة تجربة');
  await win.click('#pl-add');
  await wait(600);
  check('platform added', (await body()).includes('منصة تجربة'));
  const plInput = await win.$('[data-pl]');
  const plId = await win.evaluate(() => document.querySelectorAll('[data-pl]')[1].dataset.pl);
  await win.fill('[data-pl="' + plId + '"]', 'منصة معدلة');
  await win.evaluate((id) => { const el = document.querySelector('[data-pl="' + id + '"]'); el.value = 'منصة معدلة'; el.dispatchEvent(new Event('change', { bubbles: true })); }, plId);
  await wait(700);
  check('platform renamed', (await body()).includes('منصة معدلة'));
  await shot('03-platforms-manager');

  // types manager for the new platform
  await win.click('[data-types="' + plId + '"]');
  await win.waitForSelector('#ty-add');
  await win.click('#ty-add');
  await wait(200);
  await win.fill('#ty-list input[data-i="1"]', 'نوع تجربة');
  await win.click('#ty-save');
  await wait(700);
  const store3 = JSON.parse(fs.readFileSync(path.join(USERDATA, 'pathline.json'), 'utf8'));
  const newPl = store3.platforms.find((p) => p.name === 'منصة معدلة');
  check('type added to new platform', !!newPl && newPl.types.some((x) => x.name === 'نوع تجربة'), JSON.stringify(newPl && newPl.types.map((x) => x.name)));

  // delete the new platform
  await win.waitForSelector('[data-delpl="' + plId + '"]');
  await win.click('[data-delpl="' + plId + '"]');
  await win.waitForSelector('.backdrop [data-x="1"]');
  await win.click('.backdrop [data-x="1"]');
  await wait(800);
  const store4 = JSON.parse(fs.readFileSync(path.join(USERDATA, 'pathline.json'), 'utf8'));
  check('platform deleted', !store4.platforms.some((p) => p.id === plId));
  await win.keyboard.press('Escape');
  await wait(300);

  // theme switch
  await win.click('#btn-settings');
  await win.waitForSelector('#set-theme');
  await win.click('#set-theme [data-t="light"]');
  await wait(500);
  check('light theme applied', (await win.evaluate(() => document.documentElement.dataset.theme)) === 'light');
  await shot('04-light-theme');
  await win.click('#set-theme [data-t="dark"]');
  await wait(400);
  await win.keyboard.press('Escape');
  await wait(300);

  // local API
  const apiInfo = await win.evaluate(async () => {
    await window.pathline.api.setEnabled(true);
    return window.pathline.api.status();
  });
  check('local API enabled with token', apiInfo.enabled && apiInfo.running && !!apiInfo.token, JSON.stringify({ port: apiInfo.port, running: apiInfo.running }));
  const base = 'http://127.0.0.1:' + apiInfo.port;
  const noAuth = await fetch(base + '/api/health').then((r) => r.status).catch((e) => 'ERR ' + e.message);
  check('API rejects request without token', noAuth === 401, 'status ' + noAuth);
  const health = await fetch(base + '/api/health', { headers: { authorization: 'Bearer ' + apiInfo.token } }).then((r) => r.json()).catch((e) => ({ error: e.message }));
  check('API health with token', health && health.ok === true, JSON.stringify(health));
  const chans = await fetch(base + '/api/channels', { headers: { authorization: 'Bearer ' + apiInfo.token } }).then((r) => r.json());
  check('API lists channels', chans.channels && chans.channels.length === 1, JSON.stringify(chans.channels && chans.channels.map((c) => c.name)));
  const chId2 = chans.channels[0].id;
  const plat = await fetch(base + '/api/platforms', { headers: { authorization: 'Bearer ' + apiInfo.token } }).then((r) => r.json());
  const yt = plat.platforms.find((p) => p.id === chans.channels[0].platformId);
  const typeId2 = yt.types[0].id;
  const patched = await fetch(base + '/api/day', {
    method: 'PATCH',
    headers: { authorization: 'Bearer ' + apiInfo.token, 'content-type': 'application/json' },
    body: JSON.stringify({ channelId: chId2, typeId: typeId2, week: '2026-12-19', day: 1, fields: { topic: 'كتبها المساعد الخارجي', time: '21:00', montage: 'progress', progress: 30 } })
  }).then((r) => r.json());
  check('API can add a day', patched.day && patched.day.topic === 'كتبها المساعد الخارجي', JSON.stringify(patched).slice(0, 120));
  await win.waitForTimeout(600);
  await win.evaluate(() => window.pathline.setSettings({ weekOffset: 0 }));
  await wait(700);
  const t2 = await body();
  check('UI reflects the API-written day', t2.includes('كتبها المساعد الخارجي'));

  // window controls
  const maxState = await win.evaluate(() => window.pathline.win.maximize());
  check('maximize works', maxState && typeof maxState.maximized === 'boolean', JSON.stringify(maxState));
  await win.evaluate(() => window.pathline.win.maximize());
  await win.evaluate(() => window.pathline.win.minimize());
  await wait(200);
  check('minimize call did not crash', true);
  await shot('05-final');

  check('no renderer errors', errors.length === 0, errors.join(' | '));

  const failed = results.filter((r) => !r.ok);
  console.log('\nSUMMARY ' + (results.length - failed.length) + '/' + results.length + ' passed');
  if (failed.length) console.log('FAILED: ' + failed.map((f) => f.name).join(', '));
  await app.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('E2E CRASH', e); process.exit(2); });
