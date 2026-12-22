const { _electron: electron } = require('playwright-core');
const { signIn } = require('./helpers');
const fs = require('fs');
const ASAR = '/tmp/pathline/dist/win-unpacked/resources/app.asar';
const UD = '/tmp/pathline-payload';
const OUT = '/tmp/shots-payload';
fs.rmSync(UD, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const check = (n, c, e) => console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 200) : ''));
const seed = '/tmp/pathline-userdata';
(async () => {
  // seed the payload profile with demo content so the UI has rows to render
  fs.rmSync(UD, { recursive: true, force: true });
  fs.mkdirSync(UD, { recursive: true });
  const app = await electron.launch({ args: [ASAR, '--no-sandbox'], cwd: '/tmp/pathline', env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  await signIn(win);
  const errs = [];
  win.on('pageerror', (e) => errs.push(e.message));
  win.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await win.waitForTimeout(1800);
  // fresh profile: build demo content through the app's own API
  await win.evaluate(async () => {
    const ch = await window.pathline.addChannel({ platformId: 'youtube', name: 'طريق الإسلام' });
    await window.pathline.addChannel({ platformId: 'youtube', name: 'السيرة النبوية' });
    await window.pathline.addChannel({ platformId: 'youtube', name: 'مقاطع 2' });
    const wk = '2026-12-19';
    const days = [
      { topic: 'أصحاب الغار — الجزء الأول', time: '20:00', montage: 'done', progress: 100, duration: '55 ثانية', format: '9:16', description: 'قصة ثلاثة حبسهم الغار بالصخرة.', materials: ['سورة الكهف'], steps: { script: true, voice: true, montage: true, schedule: true } },
      { topic: 'تأخير الدعاء.. ليه ربنا بيأخر؟', time: '21:15', montage: 'done', progress: 100, duration: '60 ثانية', format: '9:16', materials: ['الرقائق'], steps: { script: true, voice: true, montage: true, schedule: true } },
      { topic: 'إبراهيم والنار — المشهد الأخير', time: '20:30', montage: 'progress', progress: 40, duration: '62 ثانية', format: '9:16', materials: ['الأنبياء'], steps: { script: true, voice: true } },
      { topic: 'أصحاب الكهف — 300 سنة', time: '20:30', montage: 'progress', progress: 40, duration: '58 ثانية', format: '9:16', description: 'رحلة إيمان رفضوا عبادة غير الله.', materials: ['سورة الكهف', 'الفرار بالدين'], steps: { script: true, voice: true } },
      { topic: 'الرزق بين السعي والتوكل', time: '20:00', montage: 'none', progress: 0, duration: '50 ثانية', format: '9:16', materials: ['الرزق'], steps: { script: true } },
      { time: '21:00' },
      { topic: 'سورة الكهف — وقفة قصيرة', time: '19:30', montage: 'none', progress: 0, duration: '45 ثانية', format: '9:16', materials: ['تفسير'], steps: {} }
    ];
    for (let i = 0; i < days.length; i++) {
      if (!days[i].topic) continue;
      await window.pathline.setDay({ channelId: ch.channel.id, typeId: 'videos', week: wk, day: i, patch: days[i] });
    }
    await window.pathline.setSettings({ activePlatform: 'youtube', activeChannelId: ch.channel.id, activeTypeId: 'videos' });
  });
  await win.reload(); await win.waitForTimeout(1600);

  const st = await win.evaluate(() => window.pathline.getState());
  const expected = require('../package.json').version;
  check('packaged version ' + expected, st.info.version === expected, st.info.version);
  check('both providers carry keys', st.ai.providers.filter((p) => p.id !== 'gemini').every((p) => p.hasKey), st.ai.providers.map((p) => p.name + (p.hasKey ? '+' : '-')).join(','));
  check('Groq active', st.ai.provider === 'groq-default', st.ai.provider);

  const scan = async (label) => {
    const r = await win.evaluate(() => {
      const imgs = Array.from(document.images).filter((i) => i.classList.contains('ico'));
      const bad = imgs.filter((i) => i.naturalWidth === 0 || i.naturalHeight === 0).map((i) => i.getAttribute('src'));
      const sizes = imgs.map((i) => Math.round(i.getBoundingClientRect().width));
      return { count: imgs.length, bad, min: Math.min(...sizes), max: Math.max(...sizes) };
    });
    check('icons render: ' + label, r.bad.length === 0 && r.count > 20, JSON.stringify(r));
  };
  await scan('board dark');
  await win.screenshot({ path: OUT + '/dark.png' });

  // the two one-tap marks in front of every topic
  const marks = await win.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.wrow')).filter((r) => r.querySelector('.wtitle') && !r.querySelector('.wtitle.empty'));
    return {
      topics: rows.length,
      marks: document.querySelectorAll('.wact').length,
      labels: Array.from(document.querySelectorAll('.wacts')).map((e) => e.innerText.replace(/\s+/g, ' ').trim())
    };
  });
  check('every topic carries both marks', marks.marks === marks.topics * 2 && marks.topics > 3, JSON.stringify({ topics: marks.topics, marks: marks.marks }));
  check('marks read تم المونتاج and تم النشر', marks.labels.every((l) => l.includes('تم المونتاج') && l.includes('تم النشر')), marks.labels[0]);
  await win.click('[data-act="toggle-publish"][data-num="0"]');
  await win.waitForTimeout(700);
  const after = await win.evaluate(async () => {
    const s2 = await window.pathline.getState();
    const ch = s2.channels.find((c) => c.id === s2.settings.activeChannelId);
    const wk = Object.keys(s2.plans[ch.id].videos)[0];
    const d = s2.plans[ch.id].videos[wk]['0'];
    return { published: d.published, montage: d.montage, text: document.body.innerText.includes('تم النشر') };
  });
  check('publish mark sticks in the packaged app', after.published === true && after.montage === 'done', JSON.stringify(after));
  await win.screenshot({ path: OUT + '/marks.png' });

  // check clipping: every icon fully inside its nearest positioned ancestor's box
  const clipped = await win.evaluate(() => {
    const out = [];
    for (const img of Array.from(document.images).filter((i) => i.classList.contains('ico'))) {
      const r = img.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) { out.push('zero:' + img.getAttribute('src')); continue; }
      let p = img.parentElement;
      for (let i = 0; i < 4 && p; i++, p = p.parentElement) {
        const pr = p.getBoundingClientRect();
        const cs = getComputedStyle(p);
        if (cs.overflow !== 'visible') {
          // a scrolling list is not a clipping container: rows below the fold are reachable by scrolling
          if (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1) break;
          if (r.left < pr.left - 1 || r.right > pr.right + 1 || r.top < pr.top - 1 || r.bottom > pr.bottom + 1) {
            out.push(img.getAttribute('src') + ' clipped by ' + p.className);
          }
          break;
        }
      }
    }
    return out;
  });
  check('no icon clipped by its container', clipped.length === 0, JSON.stringify(clipped.slice(0, 3)));

  // light theme
  await win.evaluate(() => window.pathline.setSettings({ theme: 'light' }));
  await win.reload(); await win.waitForTimeout(1500);
  await scan('board light');
  await win.screenshot({ path: OUT + '/light.png' });
  await win.evaluate(() => window.pathline.setSettings({ theme: 'dark' }));
  await win.reload(); await win.waitForTimeout(1200);

  // live AI from the packaged payload
  const r = await win.evaluate(async () => {
    try { const x = await window.pathline.ai.suggest({ kind: 'topic', ctx: { platform: 'يوتيوب', channel: 'طريق الإسلام', type: 'شورتس', weekLabel: '19 – 25 ديسمبر', days: [], previous: [] } }); return { ok: true, topic: x.topic }; }
    catch (e) { return { ok: false, message: e.message }; }
  });
  check('live AI suggestion from the packaged payload', r.ok && !!r.topic, JSON.stringify(r).slice(0, 160));

  // dialogs / settings surfaces
  await win.click('#btn-settings'); await win.waitForSelector('[data-tab="ai"]'); await win.waitForTimeout(400);
  await scan('settings ai');
  await win.screenshot({ path: OUT + '/settings-ai.png' });
  await win.click('.modal [data-close]'); await win.waitForTimeout(300);

  check('no renderer errors', errs.length === 0, errs.join(' | '));
  await app.close();
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
