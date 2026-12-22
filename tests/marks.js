// The two one-tap marks in front of every topic: "تم المونتاج" and "تم النشر".
const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const path = require('path');
const fs = require('fs');

const OUT = process.argv[2] || '/tmp/shots-marks';
const USERDATA = '/tmp/pathline-marks';
fs.rmSync(USERDATA, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const results = [];
function check(name, cond, extra) {
  results.push({ name, ok: !!cond });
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
  const wait = (ms) => win.waitForTimeout(ms);
  const shot = async (n) => win.screenshot({ path: path.join(OUT, n + '.png') });
  const body = () => win.evaluate(() => document.body.innerText);
  const store = () => JSON.parse(fs.readFileSync(path.join(USERDATA, 'pathline.json'), 'utf8'));
  const day0 = () => {
    const s = store();
    const ch = s.channels[0].id;
    const ty = Object.keys(s.plans[ch])[0];
    const wk = Object.keys(s.plans[ch][ty])[0];
    return s.plans[ch][ty][wk]['0'];
  };

  await wait(1500);
  if (await win.isVisible('#fr-skip')) { await win.click('#fr-skip'); await wait(400); }

  // one channel, then a full week seeded through the local API shape
  await win.click('[data-act="add-channel"]');
  await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'قناة المونتاج');
  await win.click('#ch-save');
  await wait(600);

  const topics = ['موضوع جاهز للنشر', 'موضوع اتشرح خلاص', 'فكرة تحت المونتاج', 'لسه مبدأش'];
  for (let i = 0; i < topics.length; i++) {
    await win.click('[data-act="day"][data-num="' + i + '"]');
    await wait(300);
    await win.click('[data-act="add-day"]');
    await win.waitForSelector('#d-topic');
    await win.fill('#d-topic', topics[i]);
    await win.click('#d-save');
    await wait(450);
  }
  await wait(600);
  t = await body();
  check('four topics in the week', ['موضوع جاهز للنشر', 'موضوع اتشرح خلاص', 'فكرة تحت المونتاج', 'لسه مبدأش'].every((x) => t.includes(x)));

  const marks = await win.$$('.wact');
  check('every topic carries the two marks', marks.length === 8, marks.length + ' marks');
  const labels = await win.evaluate(() => Array.from(document.querySelectorAll('.wacts')).slice(0, 1).map((e) => e.innerText.trim()));
  check('marks are labelled تم المونتاج and تم النشر', /تم المونتاج/.test(labels[0]) && /تم النشر/.test(labels[0]), JSON.stringify(labels));
  await shot('01-week-dark');

  // montage mark on the first topic
  await win.click('[data-act="toggle-montage"][data-num="0"]');
  await wait(600);
  const d1 = day0();
  check('montage mark writes montage done', d1 && d1.montage === 'done', JSON.stringify(d1 && d1.montage));
  t = await body();
  check('montage mark shows on the row', t.includes('تم المونتاج'));

  // publish mark on the same topic
  await win.click('[data-act="toggle-publish"][data-num="0"]');
  await wait(600);
  const d2 = day0();
  check('publish mark writes published true', d2 && d2.published === true, JSON.stringify(d2 && d2.published));
  check('publish mark leaves montage done', d2 && d2.montage === 'done');
  t = await body();
  check('published pill shows on the row', t.includes('تم النشر'));
  await shot('02-marks-on');

  // unticking publishes nothing but keeps the montage
  await win.click('[data-act="toggle-publish"][data-num="0"]');
  await wait(600);
  const d3 = day0();
  check('publish mark can be undone', d3 && d3.published === false && d3.montage === 'done');

  // publish straight from the day card
  await win.click('[data-act="day"][data-num="1"]');
  await wait(400);
  await win.click('[data-act="set-publish"][data-state="true"]');
  await wait(600);
  const s4 = store();
  const ch = s4.channels[0].id;
  const ty = Object.keys(s4.plans[ch])[0];
  const wk = Object.keys(s4.plans[ch][ty])[0];
  check('publish from the card is stored', s4.plans[ch][ty][wk]['1'].published === true);
  t = await body();
  const pubBtn = await win.evaluate(() => {
    const b = document.querySelector('[data-act="set-publish"]');
    return { cls: b.className, label: b.innerText.trim(), state: b.dataset.state };
  });
  check('day card marks itself as published', pubBtn.cls.includes('on') && pubBtn.state === 'false' && pubBtn.label === 'تم النشر', JSON.stringify(pubBtn));
  await shot('03-day-published');

  // light theme
  await win.evaluate(() => window.pathline.setSettings({ theme: 'light' }));
  await win.reload();
  await win.waitForTimeout(1400);
  await win.click('[data-act="day"][data-num="1"]');
  await win.waitForTimeout(400);
  await shot('04-week-light');

  check('no renderer errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await app.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log('SUMMARY ' + (results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
