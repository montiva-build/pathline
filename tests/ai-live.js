const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const fs = require('fs');
const USERDATA = '/tmp/pathline-ai-live';
fs.rmSync(USERDATA, { recursive: true, force: true });
const OUT = '/tmp/shots-ai';
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const check = (n, c, e) => { results.push({ n, c: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 220) : '')); };

(async () => {
  const app = await electron.launch({ args: ['.', '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: USERDATA }) });
  const win = await app.firstWindow();
  await signIn(win);
  const errors = [];
  win.on('pageerror', (e) => errors.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await win.waitForTimeout(1500);

  const st = await win.evaluate(() => window.pathline.getState());
  check('ships with a provider already connected', st.ai.connected === true, JSON.stringify({ provider: st.ai.provider, active: st.ai.active && st.ai.active.name, model: st.ai.active && st.ai.active.model }));
  check('first run is skipped when a provider is bundled', !(await win.isVisible('#fr-verify')));

  // create a channel and a week with one empty day
  const ch = await win.evaluate(() => window.pathline.addChannel({ platformId: 'youtube', name: 'طريق الإسلام' }));
  await win.evaluate((id) => window.pathline.setSettings({ activeChannelId: id, activeTypeId: 'shorts', onboardingDone: true }), ch.channel.id);
  await win.evaluate(() => window.pathline.setDay({ channelId: window.__ch || '', typeId: 'shorts', week: '2026-12-19', day: 0, patch: {} }));
  await win.reload(); await win.waitForTimeout(1200);
  const cid = ch.channel.id;
  await win.evaluate((id) => window.pathline.setDay({ channelId: id, typeId: 'shorts', week: '2026-12-19', day: 0, patch: { topic: 'أصحاب الكهف — 300 سنة', time: '20:30', montage: 'progress', progress: 40 } }), cid);
  await win.reload(); await win.waitForTimeout(1200);
  await win.screenshot({ path: OUT + '/01-before-ai.png' });

  // 1. topic suggestion through the UI quick action
  await win.click('[data-act="ai-quick"][data-kind="topic"]');
  await win.waitForTimeout(15000);
  let t = await win.evaluate(() => document.querySelector('.asst-log').innerText);
  check('topic suggestion returned real text', t.length > 40 && !t.includes('تعذر'), t.slice(0, 160));
  await win.screenshot({ path: OUT + '/02-topic.png' });

  // apply it
  const applyBtn = await win.$('[data-act="apply-suggestion"]');
  if (applyBtn) { await applyBtn.click(); await win.waitForTimeout(1500); }
  const store1 = JSON.parse(fs.readFileSync(USERDATA + '/pathline.json', 'utf8'));
  const week1 = store1.plans[cid]['shorts']['2026-12-19'];
  const filled = Object.values(week1 || {}).filter((d) => d && d.topic).length;
  check('applying the suggestion wrote a day into the plan', filled >= 2, 'filled days: ' + filled);
  await win.screenshot({ path: OUT + '/03-applied.png' });

  // 2. weekly lineup
  await win.click('[data-act="ai-quick"][data-kind="week"]');
  await win.waitForTimeout(25000);
  t = await win.evaluate(() => document.querySelector('.asst-log').innerText);
  check('weekly lineup returned', t.includes('خطة مقترحة'), t.slice(-220));
  await win.screenshot({ path: OUT + '/04-week.png' });

  // 3. publish times
  await win.click('[data-act="ai-quick"][data-kind="times"]');
  await win.waitForTimeout(20000);
  t = await win.evaluate(() => document.querySelector('.asst-log').innerText);
  check('publish times returned', t.includes('مواعيد نشر مقترحة'), t.slice(-200));
  await win.screenshot({ path: OUT + '/05-times.png' });

  // 4. conversation
  await win.fill('#asst-text', 'عندي أسبوع فيه ٣ أيام فاضية، إزاي أوزع المواضيع عليهم؟');
  await win.press('#asst-text', 'Enter');
  await win.waitForTimeout(20000);
  t = await win.evaluate(() => document.querySelector('.asst-log').innerText);
  const lastBot = await win.evaluate(() => { const els = Array.from(document.querySelectorAll('.msg.bot')); return els.length ? els[els.length - 1].innerText : ''; });
  check('conversation answered', lastBot.length > 60 && !lastBot.includes('تعذر'), lastBot.slice(0, 200));
  await win.screenshot({ path: OUT + '/06-chat.png' });

  check('no renderer errors', errors.length === 0, errors.join(' | '));
  const failed = results.filter((r) => !r.c);
  console.log('\nSUMMARY ' + (results.length - failed.length) + '/' + results.length);
  await app.close();
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
