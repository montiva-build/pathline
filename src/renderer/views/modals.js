import { S, ctx, esc, errText, refresh, api, daysFor, dayKind } from '../app.js';
import Week from '../../shared/week.js';
import { I, ic } from '../icons.js';

export { openSettings, openFirstRun } from './settings.js';

export function toast(msg, kind) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}

function mount(html, opts) {
  const wrap = document.createElement('div');
  wrap.className = 'backdrop';
  if (opts && opts.sticky) wrap.dataset.sticky = '1';
  wrap.innerHTML = html;
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap && !(opts && opts.sticky)) wrap.remove(); });
  document.getElementById('overlay-root').appendChild(wrap);
  return wrap;
}

export function confirmDialog({ title, body, confirm }) {
  return new Promise((resolve) => {
    const el = mount('<div class="modal" style="width:min(420px,100%)">' +
      '<div class="modal-head"><h2>' + esc(title) + '</h2></div>' +
      '<div class="modal-body"><p style="margin:0;font-size:12.5px;line-height:1.9;color:var(--muted)">' + body + '</p></div>' +
      '<div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-x="0">إلغاء</button><button class="btn danger" data-x="1">' + esc(confirm || 'تأكيد') + '</button></div></div>');
    el.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', () => { el.remove(); resolve(b.dataset.x === '1'); }));
  });
}

// ---------------- channel ----------------
export function openChannelDialog(channel) {
  const isEdit = !!channel;
  const platform = ctx().platform;
  let picked = null;
  const el = mount('<div class="modal" style="width:min(460px,100%)">' +
    '<div class="modal-head"><h2>' + (isEdit ? 'تعديل القناة' : 'أضف قناة') + '</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
    '<div class="modal-body">' +
      '<div class="field"><label>المنصة</label><div class="badge">' + esc(platform.name) + '</div></div>' +
      '<div class="field"><label for="ch-name">اسم القناة</label><input class="input" id="ch-name" placeholder="مثال: طريق الإسلام" value="' + esc(isEdit ? channel.name : '') + '"></div>' +
      '<div class="field"><label for="ch-niche">تخصص القناة <span style="color:var(--dim);font-weight:400">(اختياري)</span></label><input class="input" id="ch-niche" placeholder="مثال: قصص القرآن والرقائق" value="' + esc(isEdit ? (channel.niche || '') : '') + '"></div>' +
      '<div class="field"><label for="ch-audience">جمهور القناة <span style="color:var(--dim);font-weight:400">(اختياري)</span></label><input class="input" id="ch-audience" placeholder="مثال: شباب ٢٠–٣٥ مهتم بالدين" value="' + esc(isEdit ? (channel.audience || '') : '') + '"></div>' +
      '<div class="field"><label for="ch-tone">نبرة القناة <span style="color:var(--dim);font-weight:400">(اختياري)</span></label><input class="input" id="ch-tone" placeholder="مثال: عامية مصرية هادية، من غير خطبة" value="' + esc(isEdit ? (channel.tone || '') : '') + '"></div>' +
      '<div class="field"><label>لوجو القناة</label><div class="logo-pick">' +
        '<div class="logo-preview" id="ch-logo">' + (isEdit && channel.logo ? '<img src="plogo://local/' + esc(channel.logo) + '" alt="">' : I.image) + '</div>' +
        '<button class="btn" id="ch-pick">' + ic('add-channel', 'sm') + ' اختار صورة</button>' +
        '<button class="btn ghost" id="ch-clear">شيل</button>' +
      '</div><span class="help">صورة من جهازك (PNG أو JPG). هتتقص مربع وتتحفظ محليًا جوه التطبيق.</span></div>' +
    '</div>' +
    '<div class="modal-foot">' + (isEdit ? '<button class="btn danger" id="ch-del">' + ic('delete', 'xs') + ' حذف</button>' : '') +
    '<div class="spacer"></div><button class="btn ghost" data-close>إلغاء</button><button class="btn primary" id="ch-save">' + (isEdit ? 'احفظ' : 'أضف القناة') + '</button></div></div>');

  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => el.remove()));
  el.querySelector('#ch-pick').addEventListener('click', async () => {
    const r = await api.pickImage();
    if (r && r.path) {
      picked = r.path;
      el.querySelector('#ch-logo').innerHTML = '<img src="file://' + encodeURI(r.path).replace(/#/g, '%23') + '" alt="">';
    }
  });
  el.querySelector('#ch-clear').addEventListener('click', () => {
    picked = null;
    el.querySelector('#ch-logo').innerHTML = I.image;
    el.dataset.cleared = '1';
  });
  if (isEdit) {
    el.querySelector('#ch-del').addEventListener('click', async () => {
      el.remove();
      const ok = await confirmDialog({ title: 'حذف القناة', body: 'هتحذف "' + esc(channel.name) + '" وكل خططها.', confirm: 'احذف' });
      if (ok) { await api.deleteChannel(channel.id); await refresh(); toast('اتحذفت القناة'); }
    });
  }
  el.querySelector('#ch-save').addEventListener('click', async () => {
    const name = el.querySelector('#ch-name').value.trim();
    if (!name) return toast('اكتب اسم القناة', 'err');
    try {
      const niche = el.querySelector('#ch-niche').value.trim();
      const audience = el.querySelector('#ch-audience').value.trim();
      const tone = el.querySelector('#ch-tone').value.trim();
      if (isEdit) {
        await api.updateChannel({ id: channel.id, name, logoPath: picked || undefined, clearLogo: el.dataset.cleared === '1' && !picked, niche, audience, tone });
        toast('اتحفظت التعديلات', 'ok');
      } else {
        const r = await api.addChannel({ platformId: platform.id, name, logoPath: picked || undefined, niche, audience, tone });
        await api.setSettings({ activeChannelId: r.channel.id, activeTypeId: null });
        toast('اتضافت القناة', 'ok');
      }
      el.remove();
      await refresh();
    } catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
  });
}

// ---------------- day editor ----------------
export function openDayEditor(index, isNew, mode, extraIndex) {
  const c = ctx();
  if (!c.channel || !c.type) return toast('أضف قناة الأول', 'err');
  const slot = daysFor(c.channel, c.type, S.weekKey)[index];
  const day = (extraIndex != null && slot && slot.more) ? slot.more[extraIndex] : slot;
  if (mode === 'move') {
    const el = mount('<div class="modal" style="width:min(420px,100%)">' +
      '<div class="modal-head"><h2>تأجيل ليوم تاني</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
      '<div class="modal-body"><div class="type-list">' +
      Week.shortDay(S.weekKey, 0) && [0, 1, 2, 3, 4, 5, 6].map((i) => {
        const sd = Week.shortDay(S.weekKey, i);
        const other = daysFor(c.channel, c.type, S.weekKey)[i];
        return '<button class="chip' + (i === index ? ' active' : '') + '" data-to="' + i + '" style="justify-content:space-between;height:38px" ' + (i === index ? 'disabled' : '') + '>' +
          '<span>' + esc(sd.name) + ' ' + sd.date + '</span><span style="color:var(--dim);font-size:11px">' + (i === index ? 'نفس اليوم' : other && other.topic ? 'فيه موضوع — هيتبدل' : 'فاضي') + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>إلغاء</button></div></div>');
    el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => el.remove()));
    el.querySelectorAll('[data-to]').forEach((b) => b.addEventListener('click', async () => {
      const to = Number(b.dataset.to);
      el.remove();
      try { await api.moveDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, from: index, to }); S.selectedDay = to; await refresh(true); toast('اتنقل'); }
      catch (e) { toast(e.message, 'err'); }
    }));
    return;
  }

  const kind = dayKind(c.platform, c.type);
  const isVideo = kind === 'video';
  const d = day || { topic: '', description: '', time: '20:30', duration: '', format: '', videoType: '', image: null, montage: 'none', progress: 0, published: false, materials: [], steps: {} };
  const vType = d.videoType || (isVideo ? defaultVideoType(c) : '');
  const scriptLabel = isVideo ? 'الإسكريبت' : 'النص الخاص بالمنشور';
  const others = (S.data.platforms || []).filter((p) => p.id !== (c.platform && c.platform.id) && ['facebook', 'instagram', 'tiktok'].includes(p.id));
  const mirrored = new Set(d.mirrors || []);
  const el = mount('<div class="modal tall">' +
    '<div class="modal-head"><h2>' + (isNew ? 'أضف موضوع' : 'تعديل الموضوع') + ' — ' + esc(Week.shortDay(S.weekKey, index).name) + '</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
    '<div class="modal-body">' +
      '<div class="field"><label for="d-topic">الموضوع (العنوان)</label><input class="input" id="d-topic" value="' + esc(d.topic) + '" placeholder="عنوان المنشور"></div>' +
      (isVideo
        ? '<div class="row">' +
            '<div class="field"><label for="d-vtype">نوع الفيديو</label><select class="select" id="d-vtype">' +
              [['shorts', 'شورتس'], ['reels', 'ريلز'], ['long', 'فيديو طويل']].map(([v, l]) => '<option value="' + v + '"' + (vType === v ? ' selected' : '') + '>' + l + '</option>').join('') +
            '</select></div>' +
            '<div class="field"><label for="d-format">الفور مات</label><select class="select" id="d-format">' +
              ['9:16', '16:9'].map((f) => '<option value="' + f + '"' + ((d.format || (vType === 'long' ? '16:9' : '9:16')) === f ? ' selected' : '') + '>' + f + (f === '9:16' ? ' (شورتس/ريلز)' : ' (فيديو طويل)') + '</option>').join('') +
            '</select></div>' +
          '</div>'
        : '') +
      '<div class="row">' +
        '<div class="field"><label for="d-date">التاريخ</label><input class="input" id="d-date" type="date" value="' + esc(Week.shortDay(S.weekKey, index).iso) + '"></div>' +
        '<div class="field"><label for="d-time">وقت النشر</label><input class="input" id="d-time" type="time" value="' + esc(d.time || '20:30') + '"></div>' +
      '</div>' +
      '<div class="field"><label for="d-desc">' + scriptLabel + '</label><textarea class="textarea script-box" id="d-desc" rows="10" placeholder="' + (isVideo ? 'اكتب الإسكريبت كامل: الخطاف والبداية والنهاية' : 'اكتب نص المنشور كامل') + '">' + esc(d.script || '') + '</textarea></div>' +
      (!isVideo
        ? '<div class="field"><label>صورة المنشور</label><div class="logo-pick">' +
            '<div class="logo-preview post-preview" id="d-image">' + (d.image ? '<img src="plogo://local/' + esc(d.image) + '" alt="">' : I.image) + '</div>' +
            '<button class="btn" id="d-img-pick">' + (d.image ? 'غيّر الصورة' : 'ارفع صورة') + '</button>' +
            (d.image ? '<button class="btn ghost" id="d-img-clear">شيلها</button>' : '') +
          '</div><span class="help">صورة التصميم اللي هتتنشر مع البوست. بتتحفظ على جهازك.</span></div>'
        : '') +
      '<div class="field"><label>العناوين المقترحة <span style="color:var(--dim);font-weight:400">(اختياري)</span></label><div id="d-titles">' +
        (d.titles && d.titles.length ? d.titles : ['']).map((t) => '<div class="title-row"><input class="input" value="' + esc(t) + '" placeholder="عنوان بديل"><button type="button" class="icon-mini danger" data-title-del>' + ic('close', 'xs') + '</button></div>').join('') +
      '</div><button type="button" class="ghost-btn small" id="d-title-add">' + ic('add-channel', 'xs') + ' أضف عنوان</button></div>' +
      '<div class="field"><label for="d-desc-short">الوصف</label><textarea class="textarea desc-box" id="d-desc-short" rows="4" maxlength="5000" placeholder="وصف الموضوع (لحد ٥٠٠٠ حرف)">' + esc(d.description || '') + '</textarea><span class="count" id="d-desc-count"></span></div>' +
      '<div class="field"><label for="d-tags">التاجز / الكلمات المفتاحية</label><textarea class="textarea tags-box" id="d-tags" rows="2" maxlength="600" placeholder="افصل بينهم بفاصلة (لحد ٦٠٠ حرف)">' + esc((d.tags || []).join('، ')) + '</textarea><span class="count" id="d-tags-count"></span></div>' +
      '<div class="field"><label>حالة المونتاج</label><div class="seg" id="d-montage">' +
        [['none', 'لم يبدأ'], ['progress', 'قيد المونتاج'], ['done', 'تم المونتاج']].map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (d.montage === v ? 'active' : '') + '">' + l + '</button>').join('') +
      '</div></div>' +
      '<div class="field"><label>النشر</label><div class="seg" id="d-publish">' +
        [['false', 'لسه ما اتنشرش'], ['true', 'تم النشر']].map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (String(!!d.published) === v ? 'active' : '') + '">' + l + '</button>').join('') +
      '</div></div>' +
      '<div class="field"><label for="d-progress">نسبة التقدم: <b id="d-progress-v">' + (d.progress || 0) + '%</b></label><input id="d-progress" type="range" min="0" max="100" step="5" value="' + (d.progress || 0) + '"></div>' +
      (others.length
        ? '<div class="field"><label>إضافة إلى</label><div class="copy-list" id="d-copies">' +
            others.map((p) => '<label class="copy-row"><input type="checkbox" data-platform="' + esc(p.id) + '"' + (mirrored.has(p.id) ? ' checked' : '') + '><span>' + esc(p.name) + '</span></label>').join('') +
          '</div><span class="help">الموضوع هيتنسخ على المنصة دي في نفس اليوم بنفس الوقت والإسكريبت والصورة، وحالة المونتاج والنشر بتبدأ من الصفر هناك.</span></div>'
        : '') +
      '<div class="field"><label>الخطوات المكتملة</label><div class="pipeline" id="d-steps">' +
        [['script', 'السكريبت'], ['voice', 'الصوت'], ['montage', 'المونتاج'], ['schedule', 'الجدولة']].map(([k, l]) =>
          '<button type="button" class="step' + (d.steps && d.steps[k] ? ' on' : '') + '" data-k="' + k + '"><span class="tick">' + I.check + '</span>' + l + '</button>').join('') +
      '</div></div>' +
    '</div>' +
    '<div class="modal-foot">' + (!isNew ? '<button class="btn danger" id="d-del">' + ic('delete', 'xs') + ' حذف اليوم</button>' : '') +
      '<div class="spacer"></div><button class="btn ghost" data-close>إلغاء</button><button class="btn primary" id="d-save">احفظ</button></div></div>');

  let montage = d.montage;
  let published = !!d.published;
  let image = d.image || null;
  const titleAdd = el.querySelector('#d-title-add');
  if (titleAdd) titleAdd.addEventListener('click', () => {
    const wrap = el.querySelector('#d-titles');
    const row = document.createElement('div');
    row.className = 'title-row';
    row.innerHTML = '<input class="input" placeholder="عنوان بديل"><button type="button" class="icon-mini danger" data-title-del>' + ic('close', 'xs') + '</button>';
    wrap.appendChild(row);
    row.querySelector('input').focus();
  });
  el.querySelectorAll('#d-titles').forEach((wrap) => wrap.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-title-del]');
    if (!b) return;
    if (wrap.querySelectorAll('.title-row').length > 1) b.closest('.title-row').remove();
    else b.closest('.title-row').querySelector('input').value = '';
  }));
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => el.remove()));
  // live character counters, so he sees the limit before the field stops taking text
  [['#d-desc-short', '#d-desc-count', 5000], ['#d-tags', '#d-tags-count', 600]].forEach(([sel, outSel, max]) => {
    const box = el.querySelector(sel);
    const out = el.querySelector(outSel);
    if (!box || !out) return;
    const paint = () => { out.textContent = box.value.length + ' / ' + max; out.classList.toggle('full', box.value.length >= max); };
    box.addEventListener('input', paint);
    paint();
  });
  // choosing the video type sets the matching format, and he can still change it himself
  const vtypeEl = el.querySelector('#d-vtype');
  if (vtypeEl) vtypeEl.addEventListener('change', () => {
    const f = el.querySelector('#d-format');
    if (f) f.value = vtypeEl.value === 'long' ? '16:9' : '9:16';
  });
  const imgPick = el.querySelector('#d-img-pick');
  if (imgPick) imgPick.addEventListener('click', async () => {
    try {
      const r = await api.pickPostImage();
      if (!r || r.canceled) return;
      image = r.image;
      el.querySelector('#d-image').innerHTML = '<img src="plogo://local/' + esc(image) + '" alt="">';
      imgPick.textContent = 'غيّر الصورة';
    } catch (e) { toast(errText(e), 'err'); }
  });
  const imgClear = el.querySelector('#d-img-clear');
  if (imgClear) imgClear.addEventListener('click', async () => {
    try { await api.clearPostImage({ image }); } catch (e) { /* ignore */ }
    image = null;
    el.querySelector('#d-image').innerHTML = I.image;
    imgPick.textContent = 'ارفع صورة';
    imgClear.remove();
  });
  el.querySelectorAll('#d-montage [data-v]').forEach((b) => b.addEventListener('click', () => {
    montage = b.dataset.v;
    el.querySelectorAll('#d-montage [data-v]').forEach((x) => x.classList.toggle('active', x === b));
    if (montage === 'done') el.querySelector('#d-progress').value = 100, el.querySelector('#d-progress-v').textContent = '100%';
  }));
  el.querySelectorAll('#d-publish [data-v]').forEach((b) => b.addEventListener('click', () => {
    published = b.dataset.v === 'true';
    el.querySelectorAll('#d-publish [data-v]').forEach((x) => x.classList.toggle('active', x === b));
    if (published) { montage = 'done'; el.querySelectorAll('#d-montage [data-v]').forEach((x) => x.classList.toggle('active', x.dataset.v === 'done')); el.querySelector('#d-progress').value = 100; el.querySelector('#d-progress-v').textContent = '100%'; }
  }));
  el.querySelector('#d-progress').addEventListener('input', (e) => { el.querySelector('#d-progress-v').textContent = e.target.value + '%'; });
  el.querySelectorAll('#d-steps [data-k]').forEach((b) => b.addEventListener('click', () => b.classList.toggle('on')));
  if (!isNew) el.querySelector('#d-del').addEventListener('click', async () => {
    el.remove();
    const ok = await confirmDialog({ title: 'حذف اليوم', body: 'هتشيل موضوع اليوم ده من الخطة.', confirm: 'احذف' });
    if (ok) { await api.deleteDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, extraIndex }); await refresh(true); toast('اتحذف'); }
  });
  el.querySelector('#d-save').addEventListener('click', async () => {
    const topic = el.querySelector('#d-topic').value.trim();
    if (!topic) return toast('اكتب الموضوع الأول', 'err');
    const steps = {};
    el.querySelectorAll('#d-steps [data-k]').forEach((b) => { steps[b.dataset.k] = b.classList.contains('on'); });
    const titles = Array.from(el.querySelectorAll('#d-titles input')).map((i) => i.value.trim()).filter(Boolean);
    const tags = el.querySelector('#d-tags').value.split(/[,،\n]/).map((x) => x.trim()).filter(Boolean);
    const copiesEl = el.querySelector('#d-copies');
    const mirrors = copiesEl ? Array.from(copiesEl.querySelectorAll('input[data-platform]')).filter((i) => i.checked).map((i) => i.dataset.platform) : (d.mirrors || []);
    const dateVal = el.querySelector('#d-date').value;
    const patch = {
      topic,
      script: el.querySelector('#d-desc').value,
      titles,
      tags,
      mirrors,
      description: el.querySelector('#d-desc-short').value.trim(),
      date: dateVal,
      time: el.querySelector('#d-time').value || '20:30',
      image,
      montage,
      published,
      progress: Number(el.querySelector('#d-progress').value),
      steps
    };
    if (isVideo) {
      patch.videoType = el.querySelector('#d-vtype').value;
      patch.format = el.querySelector('#d-format').value;
    }
    try {
      await api.setDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, patch, extraIndex });
      el.remove();
      // follow the topic to the date he picked, so it shows up in the week straight away
      const picked = Week.parseYmd(dateVal);
      if (picked) {
        const wk = Week.weekKeyOf(picked);
        S.selectedDay = Week.dayIndex(picked);
        if (wk !== S.weekKey) {
          const off = Math.round((Week.parseYmd(wk) - Week.parseYmd(Week.weekKeyOf(new Date()))) / 604800000);
          S.weekOffset = off;
          S.weekKey = wk;
          api.setSettings({ weekOffset: off });
        }
      } else {
        S.selectedDay = index;
      }
      await refresh(true);
      toast(isNew ? 'اتضاف الموضوع' : 'اتحفظ', 'ok');
    } catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
  });
}

// What a slot holds: a video (script) or a post (post text + design image).
function defaultVideoType(c) {
  const pid = (c.platform && c.platform.id) || '';
  if (pid === 'facebook' || pid === 'instagram') return 'reels';
  return 'shorts';
}

// ---------------- types manager ----------------
export function openTypesManager(platformId) {
  const c = ctx();
  const platform = (platformId && S.data.platforms.find((p) => p.id === platformId)) || c.platform;
  const render = (types) => {
    const body = types.map((t, i) => '<div class="type-row"><input class="input" value="' + esc(t.name) + '" data-i="' + i + '">' +
      '<button class="icon-mini danger" data-del="' + i + '">' + ic('delete', 'xs') + '</button></div>').join('');
    return body + '<button class="ghost-btn" id="ty-add">' + ic('add-platform', 'xs') + ' أضف نوع</button>';
  };
  let types = platform.types.map((t) => ({ id: t.id, name: t.name }));
  const el = mount('<div class="modal" style="width:min(480px,100%)">' +
    '<div class="modal-head"><h2>أنواع المحتوى — ' + esc(platform.name) + '</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
    '<div class="modal-body"><div class="type-list" id="ty-list">' + render(types) + '</div>' +
    '<span class="help">أي تعديل هنا بيغيّر التابات اللي تحت المنصة دي. حذف نوع بيشيل خططه.</span></div>' +
    '<div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>إلغاء</button><button class="btn primary" id="ty-save">احفظ</button></div></div>');

  const wire = () => {
    el.querySelectorAll('#ty-list input[data-i]').forEach((inp) => inp.addEventListener('input', () => { types[Number(inp.dataset.i)].name = inp.value; }));
    el.querySelectorAll('#ty-list [data-del]').forEach((b) => b.addEventListener('click', () => {
      if (types.length <= 1) return toast('لازم نوع واحد على الأقل', 'err');
      types.splice(Number(b.dataset.del), 1);
      el.querySelector('#ty-list').innerHTML = render(types); wire();
    }));
    el.querySelector('#ty-add').addEventListener('click', () => {
      types.push({ id: '', name: 'نوع جديد' });
      el.querySelector('#ty-list').innerHTML = render(types); wire();
    });
  };
  wire();
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => el.remove()));
  el.querySelector('#ty-save').addEventListener('click', async () => {
    const clean = types.map((t) => ({ id: t.id || undefined, name: t.name.trim() })).filter((t) => t.name);
    if (!clean.length) return toast('لازم نوع واحد على الأقل', 'err');
    try { await api.setTypes(platform.id, clean); el.remove(); await refresh(); toast('اتحفظت الأنواع', 'ok'); }
    catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
  });
}

// ---------------- platforms manager ----------------
export function openPlatformsManager() {
  const el = mount('<div class="modal" style="width:min(520px,100%)">' +
    '<div class="modal-head"><h2>المنصات والأنواع</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
    '<div class="modal-body"><div class="type-list" id="pl-list"></div>' +
      '<div class="row" style="margin-top:6px"><input class="input" id="pl-new" placeholder="اسم منصة جديدة"><button class="btn" id="pl-add">' + ic('add-platform', 'xs') + ' أضف</button></div>' +
      '<span class="help">كل منصة ليها أنواع محتوى خاصة بها. حذف منصة بيحذف قنواتها وخططها.</span></div>' +
    '<div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>إغلاق</button></div></div>');

  const draw = () => {
    el.querySelector('#pl-list').innerHTML = S.data.platforms.map((p) => {
      const chs = S.data.channels.filter((c) => c.platformId === p.id).length;
      return '<div class="type-row"><input class="input" value="' + esc(p.name) + '" data-pl="' + esc(p.id) + '">' +
        '<button class="mini-btn plain" data-types="' + esc(p.id) + '">الأنواع (' + p.types.length + ')</button>' +
        '<button class="icon-mini danger" data-delpl="' + esc(p.id) + '" title="حذف">' + ic('delete', 'xs') + '</button></div>' +
        '<span class="help" style="margin:-2px 0 6px">' + chs + ' قناة</span>';
    }).join('');
    wire();
  };
  const wire = () => {
    el.querySelectorAll('[data-pl]').forEach((inp) => inp.addEventListener('change', async () => {
      try { await api.updatePlatform({ id: inp.dataset.pl, name: inp.value.trim() }); await refresh(); }
      catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
    }));
    el.querySelectorAll('[data-types]').forEach((b) => b.addEventListener('click', () => openTypesManager(b.dataset.types)));
    el.querySelectorAll('[data-delpl]').forEach((b) => b.addEventListener('click', async () => {
      const p = S.data.platforms.find((x) => x.id === b.dataset.delpl);
      const ok = await confirmDialog({ title: 'حذف المنصة', body: 'هتحذف "' + esc(p.name) + '" وكل قنواتها وخططها.', confirm: 'احذف' });
      if (!ok) return;
      try { await api.deletePlatform(p.id); await refresh(); draw(); toast('اتحذفت المنصة'); }
      catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
    }));
    el.querySelector('#pl-add').addEventListener('click', async () => {
      const name = el.querySelector('#pl-new').value.trim();
      if (!name) return toast('اكتب اسم المنصة', 'err');
      try { await api.addPlatform(name); el.querySelector('#pl-new').value = ''; await refresh(); draw(); toast('اتضافت المنصة', 'ok'); }
      catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
    });
  };
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => el.remove()));
  draw();
}
