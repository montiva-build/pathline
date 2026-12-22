import { S, ctx, esc, errText, refresh, api, daysFor } from '../app.js';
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
export function openDayEditor(index, isNew, mode) {
  const c = ctx();
  if (!c.channel || !c.type) return toast('أضف قناة الأول', 'err');
  const day = daysFor(c.channel, c.type, S.weekKey)[index];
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

  const d = day || { topic: '', description: '', time: '20:30', duration: '', format: '', montage: 'none', progress: 0, published: false, materials: [], steps: {} };
  const el = mount('<div class="modal">' +
    '<div class="modal-head"><h2>' + (isNew ? 'أضف موضوع' : 'تعديل الموضوع') + ' — ' + esc(Week.shortDay(S.weekKey, index).name) + '</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
    '<div class="modal-body">' +
      '<div class="field"><label for="d-topic">الموضوع</label><input class="input" id="d-topic" value="' + esc(d.topic) + '" placeholder="عنوان المنشور"></div>' +
      '<div class="field"><label for="d-desc">الوصف المختصر</label><textarea class="textarea" id="d-desc" placeholder="سطرين عن الفكرة">' + esc(d.description) + '</textarea></div>' +
      '<div class="row">' +
        '<div class="field"><label for="d-time">وقت النشر</label><input class="input" id="d-time" type="time" value="' + esc(d.time || '20:30') + '"></div>' +
        '<div class="field"><label for="d-duration">المدة</label><input class="input" id="d-duration" placeholder="58 ثانية" value="' + esc(d.duration) + '"></div>' +
        '<div class="field"><label for="d-format">الفور مات</label><input class="input" id="d-format" placeholder="9:16" value="' + esc(d.format) + '"></div>' +
      '</div>' +
      '<div class="field"><label>حالة المونتاج</label><div class="seg" id="d-montage">' +
        [['none', 'لم يبدأ'], ['progress', 'قيد المونتاج'], ['done', 'تم المونتاج']].map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (d.montage === v ? 'active' : '') + '">' + l + '</button>').join('') +
      '</div></div>' +
      '<div class="field"><label>النشر</label><div class="seg" id="d-publish">' +
        [['false', 'لسه ما اتنشرش'], ['true', 'تم النشر']].map(([v, l]) => '<button type="button" data-v="' + v + '" class="' + (String(!!d.published) === v ? 'active' : '') + '">' + l + '</button>').join('') +
      '</div></div>' +
      '<div class="field"><label for="d-progress">نسبة التقدم: <b id="d-progress-v">' + (d.progress || 0) + '%</b></label><input id="d-progress" type="range" min="0" max="100" step="5" value="' + (d.progress || 0) + '"></div>' +
      '<div class="field"><label for="d-materials">الخامات المفتاحية</label><input class="input" id="d-materials" placeholder="افصل بينهم بفاصلة" value="' + esc((d.materials || []).join('، ')) + '"></div>' +
      '<div class="field"><label>الخطوات المكتملة</label><div class="pipeline" id="d-steps">' +
        [['script', 'السكريبت'], ['voice', 'الصوت'], ['montage', 'المونتاج'], ['schedule', 'الجدولة']].map(([k, l]) =>
          '<button type="button" class="step' + (d.steps && d.steps[k] ? ' on' : '') + '" data-k="' + k + '"><span class="tick">' + I.check + '</span>' + l + '</button>').join('') +
      '</div></div>' +
    '</div>' +
    '<div class="modal-foot">' + (!isNew ? '<button class="btn danger" id="d-del">' + ic('delete', 'xs') + ' حذف اليوم</button>' : '') +
      '<div class="spacer"></div><button class="btn ghost" data-close>إلغاء</button><button class="btn primary" id="d-save">احفظ</button></div></div>');

  let montage = d.montage;
  let published = !!d.published;
  el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => el.remove()));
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
    if (ok) { await api.deleteDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index }); await refresh(true); toast('اتحذف'); }
  });
  el.querySelector('#d-save').addEventListener('click', async () => {
    const topic = el.querySelector('#d-topic').value.trim();
    if (!topic) return toast('اكتب الموضوع الأول', 'err');
    const steps = {};
    el.querySelectorAll('#d-steps [data-k]').forEach((b) => { steps[b.dataset.k] = b.classList.contains('on'); });
    const patch = {
      topic,
      description: el.querySelector('#d-desc').value.trim(),
      time: el.querySelector('#d-time').value || '20:30',
      duration: el.querySelector('#d-duration').value.trim(),
      format: el.querySelector('#d-format').value.trim(),
      montage,
      published,
      progress: Number(el.querySelector('#d-progress').value),
      materials: el.querySelector('#d-materials').value.split(/[,،]/).map((x) => x.trim()).filter(Boolean),
      steps
    };
    try {
      await api.setDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, patch });
      el.remove();
      S.selectedDay = index;
      await refresh(true);
      toast(isNew ? 'اتضاف الموضوع' : 'اتحفظ', 'ok');
    } catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
  });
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
