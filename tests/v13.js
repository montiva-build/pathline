// v1.3.0 walkthrough: the gate, his photo, the year, the new palette and a live idea.
const { _electron: electron } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { signIn } = require('./helpers');

const UD = process.env.PATHLINE_ASAR ? '/tmp/pathline-v13-published' : '/tmp/pathline-v13';
const OUT = process.env.PATHLINE_ASAR ? '/tmp/shots-v13-published' : '/tmp/shots-v13';
fs.rmSync(UD, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (n, c, e) => { results.push({ n, ok: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 200) : '')); };

(async () => {
  const target = process.env.PATHLINE_ASAR || '.';
  const app = await electron.launch({ args: [target, '--no-sandbox'], cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  await win.waitForTimeout(1400);
  const shot = (n) => win.screenshot({ path: path.join(OUT, n + '.png') });

  // ---- the gate he sets himself ----
  check('first run asks him for a username and a password', await win.isVisible('#lk-user') && await win.isVisible('#lk-pass2'));
  await shot('01-lock-setup');
  await win.fill('#lk-user', 'وليد');
  await win.fill('#lk-pass', 'pathline123');
  await win.fill('#lk-pass2', 'pathline123');
  await win.click('#lk-go');
  await win.waitForTimeout(900);
  const code = (await win.textContent('#rc-code')).trim();
  check('he gets a recovery code to keep', /^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(code), code);
  await shot('02-recovery-code');
  await win.click('#rc-done');
  await win.waitForTimeout(1400);

  // ---- his photo, from a local file ----
  const photo = '/tmp/pathline-face.png';
  await win.evaluate(async () => {
    const st = await window.pathline.getState();
    await window.pathline.addChannel({ platformId: 'youtube', name: 'طريق الإسلام', niche: 'قصص القرآن والرقائق', audience: 'شباب ٢٠–٣٥ مهتم بالدين', tone: 'عامية مصرية هادية، من غير خطبة' });
    const s2 = await window.pathline.getState();
    await window.pathline.setSettings({ activePlatform: 'youtube', activeChannelId: s2.channels[0].id, activeTypeId: 'shorts' });
    const ch = s2.channels[0].id;
    const wk = '2026-12-19';
    const days = [
      { topic: 'أصحاب الغار — الجزء الأول', time: '20:00', montage: 'done', progress: 100, duration: '55 ثانية', description: 'قصة ثلاثة حبسهم الغار بالصخرة.', materials: ['الرقائق'] },
      { topic: 'تأخير الدعاء.. ليه ربنا بيأخر؟', time: '21:15', montage: 'done', progress: 100, duration: '60 ثانية', materials: ['الرقائق'] },
      { topic: 'إبراهيم والنار — المشهد الأخير', time: '20:30', montage: 'progress', progress: 40, duration: '62 ثانية' },
      { topic: 'أصحاب الكهف — 300 سنة', time: '20:30', montage: 'progress', progress: 40, duration: '58 ثانية' },
      { topic: 'الرزق بين السعي والتوكل', time: '20:00', montage: 'none', progress: 0, duration: '50 ثانية' },
      { topic: 'سورة الكهف — وقفة قصيرة', time: '19:30', montage: 'none', progress: 0, duration: '45 ثانية' },
      { topic: 'الخميس: وقفة قصيرة', time: '20:30', montage: 'none', progress: 0, duration: '45 ثانية' }
    ];
    for (let i = 0; i < days.length; i++) await window.pathline.setDay({ channelId: ch, typeId: 'shorts', week: wk, day: i, patch: days[i] });
  });
  // stub the file picker in the main process, then use the real settings button
  await app.evaluate(async ({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, photo);
  await win.reload();
  await win.waitForTimeout(1400);
  await signIn(win);
  await win.waitForTimeout(800);
  await win.click('#btn-settings');
  await win.waitForSelector('#set-photo');
  await win.click('#set-photo');
  await win.waitForTimeout(1500);
  const avatar = await win.evaluate(() => {
    const img = document.querySelector('#avatar-img');
    return { shown: !!img && getComputedStyle(img).display !== 'none', w: img ? img.naturalWidth : 0, src: img ? img.getAttribute('src') : '', name: (document.querySelector('#who-name') || {}).textContent };
  });
  check('his photo shows in the header by his name', avatar.shown && avatar.w > 0, JSON.stringify(avatar));
  check('the name in the header is the one he set', avatar.name === 'وليد', avatar.name);
  const overlay = await win.$('#overlay-root .backdrop');
  if (overlay) await win.evaluate(() => { const b = document.querySelector('#overlay-root .backdrop'); if (b) b.remove(); });
  await win.waitForTimeout(500);

  // ---- the year in the dates ----
  const dates = await win.evaluate(() => ({
    week: document.querySelector('#week-label').textContent,
    row: (document.querySelector('.wday') || {}).textContent,
    card: (document.querySelector('.day-date') || {}).textContent
  }));
  check('the week label carries the year', /2026/.test(dates.week), dates.week);
  check('a row date carries the year', /2026/.test(dates.row || ''), dates.row);
  check('the day card date carries the year', /2026/.test(dates.card || ''), dates.card);

  // ---- palette ----
  const colours = await win.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return { bg: cs.getPropertyValue('--bg').trim(), panel: cs.getPropertyValue('--panel').trim(), card: cs.getPropertyValue('--card').trim(), primary: cs.getPropertyValue('--mint').trim(), secondary: cs.getPropertyValue('--purple').trim() };
  });
  await win.waitForTimeout(3200); // let the photo toast clear before the screenshot
  check('dark palette is the navy + blue + gold set', colours.bg === '#060C16' && colours.panel === '#0B1424' && colours.card === '#101C2F' && colours.primary === '#4D9BFF' && colours.secondary === '#F0B44E', JSON.stringify(colours));
  await shot('03-board-dark');

  // ---- a live idea from the assistant ----
  await win.click('[data-act="ai-quick"][data-kind="topic"]');
  await win.waitForTimeout(9000);
  const log = await win.evaluate(() => (document.querySelector('.asst-log') || {}).innerText || '');
  check('the assistant came back with an idea', /فكرة ليوم/.test(log), log.slice(0, 120));
  check('the idea has a written hook', /الخطاف:/.test(log), log.slice(0, 200));
  check('the panel names the model that answered', /رد من/.test(log), log.slice(0, 200));
  await shot('04-idea');
  await win.evaluate(() => { const l = document.querySelector('.asst-log'); if (l) l.scrollTop = 0; });

  // ---- light theme ----
  await win.evaluate(() => window.pathline.setSettings({ theme: 'light' }));
  await win.reload();
  await win.waitForTimeout(1500);
  await signIn(win);
  await win.waitForTimeout(1200);
  const light = await win.evaluate(() => {
    const cs = getComputedStyle(document.documentElement);
    return { bg: cs.getPropertyValue('--bg').trim(), primary: cs.getPropertyValue('--mint').trim(), secondary: cs.getPropertyValue('--purple').trim(), title: cs.getPropertyValue('--wtitle').trim() };
  });
  check('light palette is the blue + gold set', light.bg === '#F4F7FB' && light.primary === '#1F6FE0' && light.secondary === '#C98A16' && light.title === '#0C1C2A', JSON.stringify(light));
  await shot('05-board-light');

  // ---- small window legibility ----
  await app.evaluate(async ({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].setSize(1120, 700); });
  await win.waitForTimeout(800);
  const small = await win.evaluate(() => {
    const t = document.querySelector('.wtitle');
    const d = document.querySelector('.wday');
    const cs = t ? getComputedStyle(t) : null;
    const ds = d ? getComputedStyle(d) : null;
    return { titleSize: cs && cs.fontSize, titleFamily: cs && cs.fontFamily, titleColour: cs && cs.color, daySize: ds && ds.fontSize, dayWeight: ds && ds.fontWeight, rows: document.querySelectorAll('.wrow').length };
  });
  check('week list keeps its size and weight at the small window', small.titleSize === '14px' && /Almarai/.test(small.titleFamily) && small.dayWeight === '800', JSON.stringify(small));
  check('all seven days are in the list', small.rows === 7, String(small.rows));
  await shot('06-small-window');
  await app.evaluate(async ({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].setSize(1400, 880); });
  await win.waitForTimeout(600);

  const errs = await win.evaluate(() => (window.__errs || []).length);
  await app.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log('SUMMARY ' + (results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
