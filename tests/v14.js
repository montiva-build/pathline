// v1.4.0: the six UI changes he asked for in the video.
const { _electron: electron } = require('playwright-core');
const path = require('path');
const fs = require('fs');
const { signIn } = require('./helpers');

const UD = process.env.PATHLINE_ASAR ? '/tmp/pathline-v14-pub' : '/tmp/pathline-v14';
const OUT = process.env.PATHLINE_ASAR ? '/tmp/shots-v14-pub' : '/tmp/shots-v14';
fs.rmSync(UD, { recursive: true, force: true });
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const check = (n, c, e) => { results.push({ n, ok: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 220) : '')); };

const SCRIPT = 'الخطاف: إنت عمرك حسيت إن دعوتك اتأخرت؟\n\nأول حاجة: الدعاء مش بيضيع، وده وعد.\nتاني حاجة: الاستعجال بيقطع الأثر.\nتالت حاجة: الدعاء اللي بتسيبه بيترجع لك في وقته.\n\nالخاتمة: استنى وخليك واثق، والخير في التوقيت مش في السرعة.';

(async () => {
  const target = process.env.PATHLINE_ASAR || '.';
  const app = await electron.launch({ args: [target, '--no-sandbox'], cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win = await app.firstWindow();
  await signIn(win);
  await win.waitForTimeout(900);
  const shot = (n) => win.screenshot({ path: path.join(OUT, n + '.png') });
  const body = () => win.evaluate(() => document.body.innerText);

  // ---- 4) youtube content types ----
  const ytTypes = await win.evaluate(() => Array.from(document.querySelectorAll('#type-chips .chip')).map((c) => c.innerText.trim()));
  check('يوتيوب فيه فيديوهات وبوستات تفاعل بس', ytTypes.length === 2 && ytTypes[0].includes('فيديوهات') && ytTypes[1].includes('بوستات'), JSON.stringify(ytTypes));
  await shot('01-youtube-types');

  // channel + a video topic through the new modal
  await win.click('[data-act="add-channel"]');
  await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'طريق الإسلام');
  await win.click('#ch-save');
  await win.waitForTimeout(700);
  await win.click('[data-act="add-day"]');
  await win.waitForSelector('#d-topic');
  const modal = await win.evaluate(() => ({
    labels: Array.from(document.querySelectorAll('.modal .field label')).map((l) => l.innerText.trim()),
    hasMaterials: !!document.querySelector('#d-materials'),
    vtypes: Array.from(document.querySelectorAll('#d-vtype option')).map((o) => o.value + ':' + o.textContent),
    formats: Array.from(document.querySelectorAll('#d-format option')).map((o) => o.value)
  }));
  check('«الإسكريبت» بدل «الوصف المختصر»', modal.labels.includes('الإسكريبت') && !modal.labels.includes('الوصف المختصر'), JSON.stringify(modal.labels));
  check('العناوين المقترحة والوصف والتاجز في المودال', modal.labels.some((l) => l.includes('العناوين المقترحة')) && modal.labels.includes('الوصف') && modal.labels.some((l) => l.includes('التاجز')), JSON.stringify(modal.labels));
  check('حقل «الخامات المفتاحية» اتشال', !modal.hasMaterials);
  check('قائمة نوع الفيديو فيها التلاتة', modal.vtypes.length === 3 && /shorts/.test(modal.vtypes[0]) && /long/.test(modal.vtypes[2]), JSON.stringify(modal.vtypes));
  check('قائمة الفور مات فيها 9:16 و16:9', modal.formats.join(',') === '9:16,16:9', JSON.stringify(modal.formats));
  await shot('02-modal-video');

  // auto format
  await win.selectOption('#d-vtype', 'long');
  await win.waitForTimeout(200);
  const f1 = await win.inputValue('#d-format');
  await win.selectOption('#d-vtype', 'shorts');
  await win.waitForTimeout(200);
  const f2 = await win.inputValue('#d-format');
  check('اختيار نوع الفيديو بيظبط الفور مات', f1 === '16:9' && f2 === '9:16', f1 + ' / ' + f2);
  await win.fill('#d-topic', 'بر الوالدين');
  await win.fill('#d-desc', SCRIPT);
  await win.click('#d-title-add');
  const tRows = await win.$$('#d-titles input');
  await tRows[0].fill('عنوان بديل: البر بالوالدين في يوم واحد');
  await win.fill('#d-desc-short', 'وصف قصير للموضوع');
  await win.fill('#d-tags', 'الصبر، الدعاء');
  await win.selectOption('#d-vtype', 'shorts');
  await win.click('#d-save');
  await win.waitForTimeout(900);

  // ---- 1 + 7) the script, big and whole ----
  const card = await win.evaluate(() => {
    const t = document.querySelector('.day-title');
    const s = document.querySelector('.script-body');
    const head = document.querySelector('.script-head h3');
    const cs = s ? getComputedStyle(s) : null;
    return {
      title: t && t.textContent,
      head: head && head.textContent,
      script: s && s.innerText,
      scrollH: s && s.scrollHeight, clientH: s && s.clientHeight,
      overflowY: cs && cs.overflowY,
      scriptH: s ? Math.round(s.getBoundingClientRect().height) : 0,
      cardH: document.querySelector('.day-body') ? Math.round(document.querySelector('.day-body').getBoundingClientRect().height) : 0
    };
  });
  check('لوحة اليوم بتعرض «الإسكريبت»', card.head === 'الإسكريبت', card.head);
  check('الإسكريبت كامل على الشاشة من غير سكرول داخلي', card.scrollH <= card.clientH + 2 && card.overflowY === 'visible', JSON.stringify({ scrollH: card.scrollH, clientH: card.clientH }));
  check('الإسكريبت واخد أكبر مساحة في اللوحة', card.scriptH / card.cardH > 0.4, (card.scriptH + '/' + card.cardH));
  const extraFields = await win.evaluate(() => document.body.innerText);
  check('الوصف والعناوين والتاجز ظاهرين في لوحة الموضوع', /الوصف/.test(extraFields) && /عناوين مقترحة/.test(extraFields) && /التاجز/.test(extraFields) && /#الصبر/.test(extraFields), '');
  await shot('03-script-panel');

  // ---- 3) week list colours ----
  const colours = await win.evaluate(() => {
    const day = document.querySelector('.wday');
    const title = document.querySelector('.wtitle');
    return { day: getComputedStyle(day).color, title: getComputedStyle(title).color };
  });
  check('اليوم والتاريخ بلون والموضوع بلون تاني', colours.day !== colours.title, JSON.stringify(colours));
  check('الموضوع أبيض فاتح والتاريخ أزرق', colours.title === 'rgb(247, 250, 253)' && colours.day === 'rgb(77, 155, 255)', JSON.stringify(colours));
  const rowTag = await win.evaluate(() => (document.querySelector('.wmeta') || {}).textContent || '');
  check('الوسم تحت البند «فيديو»', /فيديو/.test(rowTag), rowTag);
  await shot('04-week-colours');

  // ---- 5) facebook: reels + posts, and a post with an image ----
  await win.click('[data-act="platform"][data-id="facebook"]');
  await win.waitForTimeout(700);
  const fbTypes = await win.evaluate(() => Array.from(document.querySelectorAll('#type-chips .chip')).map((c) => c.innerText.trim()));
  check('فيسبوك: ريلز وبوستات', fbTypes.length === 2 && /ريلز/.test(fbTypes[0]) && /بوستات/.test(fbTypes[1]), JSON.stringify(fbTypes));
  const everywhere = await body();
  check('مفيش «شورتس» ولا «فيديوهات طويلة» في الشاشة', !/شورتس/.test(everywhere) && !/فيديوهات طويلة/.test(everywhere));

  // facebook needs its own channel first (that is the flow he will use)
  await win.click('[data-act="add-channel"]');
  await win.waitForSelector('#ch-name');
  await win.fill('#ch-name', 'طريق الإسلام');
  await win.click('#ch-save');
  await win.waitForTimeout(700);
  await win.click('#type-chips .chip:nth-child(2)');
  await win.waitForTimeout(600);
  await win.click('[data-act="add-day"]');
  await win.waitForSelector('#d-topic');
  const postModal = await win.evaluate(() => ({
    labels: Array.from(document.querySelectorAll('.modal .field label')).map((l) => l.innerText.trim()),
    hasImage: !!document.querySelector('#d-img-pick'),
    hasVtype: !!document.querySelector('#d-vtype')
  }));
  check('البوست: «النص الخاص بالمنشور»', postModal.labels.includes('النص الخاص بالمنشور'), JSON.stringify(postModal.labels));
  check('البوست فيه رفع صورة ومفيش نوع فيديو', postModal.hasImage && !postModal.hasVtype, JSON.stringify(postModal));
  await shot('05-post-modal');

  // upload an image through the stubbed picker
  const photo = '/tmp/pathline-post.png';
  await app.evaluate(async ({ dialog }, p) => { dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [p] }); }, photo);
  await win.fill('#d-topic', 'موقف من الحياة');
  await win.fill('#d-desc', 'نص المنشور: حاجة بسيطة حصلت وغيّرت نظرتي.');
  await win.click('#d-img-pick');
  await win.waitForTimeout(1200);
  const preview = await win.evaluate(() => {
    const img = document.querySelector('#d-image img');
    return { shown: !!img && getComputedStyle(img).display !== 'none', w: img ? img.naturalWidth : 0, clear: !!document.querySelector('#d-img-clear') };
  });
  check('الصورة بتظهر في المعاينة', preview.shown && preview.w > 0, JSON.stringify(preview));
  await shot('06-post-image-preview');
  await win.click('#d-save');
  await win.waitForTimeout(1000);
  const postCard = await win.evaluate(() => ({
    img: !!document.querySelector('.post-image img'),
    src: (document.querySelector('.post-image img') || {}).getAttribute ? document.querySelector('.post-image img').getAttribute('src') : '',
    head: (document.querySelector('.script-head h3') || {}).textContent,
    tag: (document.querySelector('.wmeta') || {}).textContent
  }));
  check('البوست بيعرض الصورة والنص', postCard.img && /plogo:/.test(postCard.src), JSON.stringify(postCard));
  check('وسم البوست «بوست»', /بوست/.test(postCard.tag || ''), postCard.tag);
  await shot('07-post-card');

  // ---- 6) copies to the other platforms ----
  await win.click('[data-act="platform"][data-id="facebook"]');
  await win.waitForTimeout(600);
  await win.click('[data-act="add-day"]');
  await win.waitForSelector('#d-topic');
  await win.fill('#d-topic', 'موضوع بيتنسخ');
  await win.fill('#d-desc', 'نص المنشور اللي هيتنسخ');
  await win.check('#d-copies input[data-platform="instagram"]');
  await win.check('#d-copies input[data-platform="tiktok"]');
  await shot('08-copies-modal');
  await win.click('#d-save');
  await win.waitForTimeout(1200);
  const copied = await win.evaluate(async () => {
    const st = await window.pathline.getState();
    const ig = st.channels.find((c) => c.platformId === 'instagram');
    if (!ig) return { ig: false };
    const plans = st.plans[ig.id] || {};
    const ty = Object.keys(plans)[0];
    const wk = Object.keys(plans[ty] || {})[0];
    const days = Object.values(plans[ty][wk] || {});
    return { ig: true, channel: ig.name, topics: days.map((d) => d.topic + '/' + d.montage) };
  });
  check('النسخة اتعملت على إنستجرام في نفس اليوم', copied.ig && copied.topics.some((t) => t.startsWith('موضوع بيتنسخ')), JSON.stringify(copied));
  check('حالة المونتاج في النسخة بتبدأ من الصفر', copied.topics.every((t) => !/done/.test(t)), JSON.stringify(copied.topics));

  // edit the source, the copy follows
  await win.click('[data-act="edit-day"]');
  await win.waitForSelector('#d-topic');
  await win.fill('#d-topic', 'موضوع بيتنسخ — بعد التعديل');
  await win.click('#d-save');
  await win.waitForTimeout(1000);
  const afterEdit = await win.evaluate(async () => {
    const st = await window.pathline.getState();
    const ig = st.channels.find((c) => c.platformId === 'instagram');
    const ty = Object.keys(st.plans[ig.id])[0];
    const wk = Object.keys(st.plans[ig.id][ty])[0];
    return Object.values(st.plans[ig.id][ty][wk]).map((d) => d.topic);
  });
  check('تعديل الموضوع بيعدل النسخة', afterEdit.includes('موضوع بيتنسخ — بعد التعديل') && !afterEdit.includes('موضوع بيتنسخ'), JSON.stringify(afterEdit));

  // untick and the copy goes
  await win.click('[data-act="edit-day"]');
  await win.waitForSelector('#d-copies');
  await win.uncheck('#d-copies input[data-platform="instagram"]');
  await win.click('#d-save');
  await win.waitForTimeout(1000);
  const afterUntick = await win.evaluate(async () => {
    const st = await window.pathline.getState();
    const ig = st.channels.find((c) => c.platformId === 'instagram');
    const ty = Object.keys(st.plans[ig.id] || {})[0];
    const wk = ty ? Object.keys(st.plans[ig.id][ty])[0] : null;
    return wk ? Object.values(st.plans[ig.id][ty][wk]).map((d) => d.topic) : [];
  });
  check('إلغاء العلامة بيشيل النسخة', !afterUntick.some((t) => /بيتنسخ/.test(t)), JSON.stringify(afterUntick));

  // ---- adding a channel on every platform ----
  const platforms = ['instagram', 'tiktok'];
  const added = [];
  for (const pid of platforms) {
    await win.click('[data-act="platform"][data-id="' + pid + '"]');
    await win.waitForTimeout(500);
    const sel = await win.evaluate(() => document.querySelector('[data-act="add-channel"]') ? '[data-act="add-channel"]' : (document.querySelector('#btn-add-channel') ? '#btn-add-channel' : null));
    if (sel) {
      await win.click(sel);
      await win.waitForSelector('#ch-name');
      await win.fill('#ch-name', 'قناة ' + pid);
      await win.click('#ch-save');
      await win.waitForTimeout(700);
    }
    const chips = await win.evaluate(() => Array.from(document.querySelectorAll('#channel-chips .chip')).map((c) => c.innerText.trim()));
    added.push(pid + ':' + (chips.length ? chips.join('|') : 'none'));
  }
  check('كل منصة فيها طريقة تضيف قناة', added.every((x) => !x.endsWith('none')), JSON.stringify(added));

  // ---- 6) two topics on the same day: the legacy merge stacks them, it never moves them ----
  await app.close();
  const legacy = {
    version: 1,
    platforms: [
      { id: 'youtube', name: 'يوتيوب', types: [{ id: 'shorts', name: 'شورتس' }, { id: 'long', name: 'فيديوهات طويلة' }, { id: 'community', name: 'بوستات تفاعل' }] },
      { id: 'facebook', name: 'فيسبوك', types: [{ id: 'reels', name: 'ريلز' }, { id: 'posts', name: 'بوستات' }] },
      { id: 'instagram', name: 'إنستجرام', types: [{ id: 'reels', name: 'ريلز' }, { id: 'posts', name: 'بوستات' }] },
      { id: 'tiktok', name: 'تيك توك', types: [{ id: 'videos', name: 'فيديوهات' }] }
    ],
    channels: [{ id: 'chY', platformId: 'youtube', name: 'قناة قديمة' }],
    plans: { chY: {
      shorts: { '2026-12-19': { '2': { topic: 'موضوع الشورت', time: '20:30', description: 'إسكريبت الشورت', montage: 'progress', progress: 40 } } },
      long: { '2026-12-19': { '2': { topic: 'موضوع الفيديو الطويل', time: '21:00', description: 'إسكريبت الفيديو الطويل', montage: 'none' } } },
      community: {}
    } },
    settings: { theme: 'dark', activePlatform: 'youtube', activeChannelId: 'chY', activeTypeId: 'shorts', onboardingDone: true }
  };
  fs.writeFileSync(path.join(UD, 'pathline.json'), JSON.stringify(legacy, null, 2));
  const app2 = await electron.launch({ args: [target, '--no-sandbox'], cwd: path.join(__dirname, '..'), env: Object.assign({}, process.env, { PATHLINE_USERDATA: UD }) });
  const win2 = await app2.firstWindow();
  await win2.waitForTimeout(1500);
  await signIn(win2);
  await win2.waitForTimeout(1000);
  await win2.click('[data-act="day"][data-num="2"]');
  await win2.waitForTimeout(800);
  const stackedUi = await win2.evaluate(() => ({
    extras: document.querySelectorAll('.day-extra').length,
    rowExtras: document.querySelectorAll('.wtitle.extra').length,
    titles: Array.from(document.querySelectorAll('.day-title,.extra-title')).map((t) => t.textContent),
    types: Array.from(document.querySelectorAll('.day-extra .tag')).map((t) => t.textContent),
    text: (document.querySelector('.day-extra') || {}).innerText || ''
  }));
  check('الموضوعين بيظهروا تحت بعض في نفس اليوم', stackedUi.extras === 1 && stackedUi.titles.length === 2, JSON.stringify(stackedUi));
  check('الموضوع التاني بيعرض الإسكريبت بتاعه', /إسكريبت الفيديو الطويل/.test(stackedUi.text || ''), (stackedUi.text || '').slice(0, 80));
  check('كل موضوع محتفظ بنوعه', (stackedUi.types[0] || '') === 'فيديو طويل', JSON.stringify(stackedUi.types));
  check('مفيش موضوع اتنقل ليوم تاني', stackedUi.rowExtras >= 1, String(stackedUi.rowExtras));
  await win2.evaluate(() => { const b = document.querySelector('.day-body'); if (b) b.scrollTop = b.scrollHeight; });
  await win2.waitForTimeout(500);
  await win2.screenshot({ path: path.join(OUT, '09-stacked.png') });
  const migrated = JSON.parse(fs.readFileSync(path.join(UD, 'pathline.json'), 'utf8'));
  check('الأنواع القديمة اتشالت من البيانات', !migrated.plans.chY.shorts && !migrated.plans.chY.long && !!migrated.plans.chY.videos, Object.keys(migrated.plans.chY).join(','));
  await app2.close();

  const errs = [];
  win.on('pageerror', (e) => errs.push(e.message));
  await app.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log('SUMMARY ' + (results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
