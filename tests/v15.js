// v1.4.2: the description and tags limits, the full date field, and the fields that fit their box.
const { _electron: electron } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { signIn } = require('./helpers');

const UD = process.env.PATHLINE_ASAR ? '/tmp/pathline-v15-pub' : '/tmp/pathline-v15';
const OUT = process.env.PATHLINE_ASAR ? '/tmp/shots-v15-pub' : '/tmp/shots-v15';
fs.rmSync(UD, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (n, c, e) => { results.push({ n, ok: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 240) : '')); };

// 5000 characters of description, ending with a marker we can look for
const DESC = ('حكاية أول ليلة في القبر، والوصية اللي بيسيبها كل واحد فينا. ').repeat(100).slice(0, 4990) + 'نهاية الوصف';
const TAGS = Array.from({ length: 40 }, (_, i) => 'كلمة' + i).join('، ');
const TAGS600 = TAGS + '، آخرتاج';

(async () => {
  const target = process.env.PATHLINE_ASAR || '.';
  const app = await electron.launch({ args: [target, '--no-sandbox'], cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  await signIn(win);
  await win.waitForTimeout(900);
  const shot = (n) => win.screenshot({ path: path.join(OUT, n + '.png') });

  await win.click('[data-act="add-channel"]');
  await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'طريق الإسلام');
  await win.click('#ch-save');
  await win.waitForTimeout(700);

  await win.click('[data-act="add-day"]');
  await win.waitForSelector('#d-topic');
  const shape = await win.evaluate(() => ({
    descTag: (document.querySelector('#d-desc-short') || {}).tagName,
    descMax: document.querySelector('#d-desc-short').getAttribute('maxlength'),
    tagsTag: (document.querySelector('#d-tags') || {}).tagName,
    tagsMax: document.querySelector('#d-tags').getAttribute('maxlength'),
    dateType: (document.querySelector('#d-date') || {}).type,
    dateVal: (document.querySelector('#d-date') || {}).value
  }));
  check('الوصف بياخد ٥٠٠٠ حرف', shape.descMax === '5000', JSON.stringify(shape));
  check('التاجز بقت خانة بتلف سطورها و٦٠٠ حرف', shape.tagsTag === 'TEXTAREA' && shape.tagsMax === '600', JSON.stringify(shape));
  check('خانة التاريخ كاملة (يوم/شهر/سنة)', shape.dateType === 'date' && /^\d{4}-\d{2}-\d{2}$/.test(shape.dateVal), JSON.stringify(shape));

  await win.fill('#d-topic', 'أول ليلة في القبر');
  await win.fill('#d-desc', DESC);
  await win.fill('#d-desc-short', DESC);
  await win.fill('#d-tags', TAGS600);
  await win.waitForTimeout(300);
  const counters = await win.evaluate(() => ({
    desc: (document.querySelector('#d-desc-count') || {}).textContent,
    tags: (document.querySelector('#d-tags-count') || {}).textContent
  }));
  check('عدّاد الوصف بيعد الحروف', /5000 \/ 5000/.test(counters.desc || ''), counters.desc);
  check('عدّاد التاجز بيعد الحروف', /\/ 600/.test(counters.tags || ''), counters.tags);

  // nothing may stick out of its box, and the boxes stay inside the modal
  const layout = await win.evaluate(() => {
    const modal = document.querySelector('.modal').getBoundingClientRect();
    const bad = [];
    document.querySelectorAll('.modal .input, .modal .textarea, .modal .select').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.left < modal.left - 1 || r.right > modal.right + 1) bad.push(el.id + ':box');
      if (el.tagName === 'TEXTAREA' && el.scrollWidth > el.clientWidth + 1) bad.push(el.id + ':scroll');
    });
    const tags = document.querySelector('#d-tags');
    return { bad, tagsH: Math.round(tags.getBoundingClientRect().height), tagsScrollW: tags.scrollWidth, tagsClientW: tags.clientWidth };
  });
  check('مفيش خانة طالعة برّا المودال ولا نص خارج الخانة', layout.bad.length === 0, JSON.stringify(layout));
  check('خانة التاجز ارتفاعها بيسع السطور', layout.tagsH >= 60, JSON.stringify(layout));
  await shot('01-limits-and-layout');

  // pick a date in another week and save
  const picked = await win.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 10);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  });
  await win.fill('#d-date', picked);
  await win.check('#d-copies input[data-platform="instagram"]');
  await win.check('#d-copies input[data-platform="tiktok"]');
  await shot('02-date-picked');
  await win.click('#d-save');
  await win.waitForTimeout(1400);

  const afterSave = await win.evaluate(async () => {
    const st = await window.pathline.getState();
    const yt = st.channels.find((c) => c.platformId === 'youtube');
    const ty = Object.keys(st.plans[yt.id] || {})[0] || Object.keys(yt.types ? {} : {})[0];
    const plans = st.plans[yt.id] || {};
    const types = Object.keys(plans);
    const weeks = [];
    types.forEach((t) => Object.keys(plans[t]).forEach((w) => weeks.push(t + '|' + w)));
    const header = document.querySelector('.week-label') ? document.querySelector('.week-label').textContent : '';
    return {
      header,
      weeks,
      topics: types.flatMap((t) => Object.entries(plans[t]).flatMap(([w, days]) => Object.entries(days).map(([i, d]) => ({ w, i, topic: d.topic, desc: (d.description || '').length, tags: (d.tags || []).join('، ').length, lastTag: (d.tags || [])[(d.tags || []).length - 1] })))),
      dayTitle: (document.querySelector('.day-title') || {}).textContent || '',
      weekText: document.body.innerText
    };
  });
  const stored = afterSave.topics.find((t) => t.topic === 'أول ليلة في القبر');
  check('الموضوع اتخزن في الأسبوع اللي فيه التاريخ', !!stored && stored.w === '2027-01-02' && stored.i === '0', JSON.stringify(afterSave.weeks));
  check('الوصف اتحفظ كامل ٥٠٠٠ حرف', !!stored && stored.desc === 5000, stored && stored.desc);
  check('التاجز اتحفظوا من غير قطع', !!stored && stored.tags <= 600 && stored.lastTag === 'آخرتاج', stored && JSON.stringify({ n: stored.tags, last: stored.lastTag }));
  check('الأسبوع في الشاشة اتنقل للتاريخ الجديد', /يناير 2027/.test(afterSave.header || afterSave.weekText || ''), afterSave.header);
  check('الموضوع باين في اليوم اللي اختاره', afterSave.dayTitle === 'أول ليلة في القبر', afterSave.dayTitle);
  await shot('03-week-after-date');

  // the copies went to the same date
  const copies = await win.evaluate(async () => {
    const st = await window.pathline.getState();
    const out = {};
    ['instagram', 'tiktok'].forEach((pid) => {
      const ch = st.channels.find((c) => c.platformId === pid);
      if (!ch) { out[pid] = null; return; }
      const plans = st.plans[ch.id] || {};
      out[pid] = Object.entries(plans).flatMap(([t, weeks]) => Object.entries(weeks).flatMap(([w, days]) => Object.entries(days).map(([i, d]) => ({ w, i, topic: d.topic, montage: d.montage, published: d.published, script: (d.script || '').slice(0, 30), tags: (d.tags || []).length, titles: (d.titles || []).length }))));
    });
    return out;
  });
  ['instagram', 'tiktok'].forEach((pid) => {
    const list = copies[pid] || [];
    const hit = list.find((x) => x.topic === 'أول ليلة في القبر');
    check('النسخة على ' + pid + ' في نفس التاريخ', !!hit && hit.w === '2027-01-02' && hit.i === '0' && hit.montage === 'none', JSON.stringify(list));
  });

  const igCopy = (copies.instagram || []).find((x) => x.topic === 'أول ليلة في القبر');
  check('النسخة بتاخد الإسكريبت والتاجز والعناوين', !!igCopy && igCopy.script.length > 10 && igCopy.tags > 5 && igCopy.titles === 0 && igCopy.published === false, JSON.stringify(igCopy));

  // open instagram and see it there
  await win.click('[data-act="platform"][data-id="instagram"]');
  await win.waitForTimeout(900);
  const igView = await win.evaluate(() => ({ title: (document.querySelector('.day-title') || {}).textContent || '', header: (document.querySelector('.week-label') || {}).textContent || '' }));
  check('المنصة التانية فاتحة على نفس التاريخ', igView.title === 'أول ليلة في القبر' && /يناير 2027/.test(igView.header), JSON.stringify(igView));
  await shot('04-copy-on-instagram');

  // move an existing topic to another date: the old day is emptied
  await win.click('[data-act="platform"][data-id="youtube"]');
  await win.waitForTimeout(800);
  await win.click('[data-act="edit-day"]');
  await win.waitForSelector('#d-date');
  const later = await win.evaluate(() => {
    const d = new Date(); d.setDate(d.getDate() + 3);
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  });
  await win.fill('#d-date', later);
  await win.click('#d-save');
  await win.waitForTimeout(1200);
  const moved = await win.evaluate(async () => {
    const st = await window.pathline.getState();
    const yt = st.channels.find((c) => c.platformId === 'youtube');
    const plans = st.plans[yt.id] || {};
    return Object.entries(plans).flatMap(([t, weeks]) => Object.entries(weeks).flatMap(([w, days]) => Object.entries(days).map(([i, d]) => ({ w, i, topic: d.topic }))));
  });
  const weekOfLater = await win.evaluate((iso) => {
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const idx = (dt.getDay() + 1) % 7;
    const start = new Date(dt.getTime()); start.setDate(start.getDate() - idx);
    const p = (n) => String(n).padStart(2, '0');
    return { week: start.getFullYear() + '-' + p(start.getMonth() + 1) + '-' + p(start.getDate()), index: String(idx) };
  }, later);
  check('تغيير التاريخ بينقل الموضوع وميسيبش نسخة في اليوم القديم',
    moved.filter((x) => x.topic === 'أول ليلة في القبر').length === 1 && moved.some((x) => x.topic === 'أول ليلة في القبر' && x.w === weekOfLater.week && x.i === weekOfLater.index),
    JSON.stringify({ weekOfLater, moved }));

  const failed = results.filter((r) => !r.ok).length;
  console.log('SUMMARY ' + (results.length - failed) + '/' + results.length + ' passed');
  await app.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e && e.message); process.exit(2); });
