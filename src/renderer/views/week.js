import { S, ctx, daysFor, esc, selectDay, saveDay, dayKind, kindTag } from '../app.js';
import Week from '../../shared/week.js';
import { I, ic, platformIcon, typeIcon, montageIcon } from '../icons.js';

const MONTAGE_LABEL = { none: 'لم يبدأ', progress: 'قيد المونتاج', done: 'تم المونتاج' };

function pillFor(day) {
  if (!day || !day.topic) return '<span class="pill empty">' + ic('another-idea', 'xs') + 'فاضي</span>';
  return '<span class="pill ' + day.montage + '">' + ic(montageIcon(day.montage), 'xs') + MONTAGE_LABEL[day.montage] + '</span>' +
    (day.published ? '<span class="pill published">' + ic('check', 'xs') + 'تم النشر</span>' : '');
}

// One-tap marks that sit in front of every topic in the week list.
function rowMarks(day, i) {
  if (!day || !day.topic) return '';
  const montageOn = day.montage === 'done';
  const pubOn = !!day.published;
  return '<span class="wacts">' +
    '<button class="wact' + (montageOn ? ' on' : '') + '" data-act="toggle-montage" data-num="' + i + '" title="علّم إن المونتاج خلص">' +
      '<span class="tick">' + I.tick + '</span>تم المونتاج</button>' +
    '<button class="wact pub' + (pubOn ? ' on' : '') + '" data-act="toggle-publish" data-num="' + i + '" title="علّم إن المنشور اتنشر">' +
      '<span class="tick">' + I.tick + '</span>تم النشر</button>' +
  '</span>';
}

export function renderWeek() {
  const wrap = document.getElementById('week-panel');
  const c = ctx();
  if (!c.channel) {
    wrap.innerHTML = '<div class="panel"><div class="panel-head"><h2>خطة الأسبوع</h2></div>' +
      '<div class="empty-state"><div class="empty-ico">' + ic(platformIcon(c.platform), 'lg') + '</div><div class="big">مفيش قناة بعد</div><p>أضف قناة للمنصة دي واختار لوجو، وبعدها الخطة الأسبوعية بتاعتها هتظهر هنا.</p></div></div>';
    return;
  }
  const days = daysFor(c.channel, c.type, S.weekKey);
  const filled = days.filter((d) => d && d.topic).length;
  const empty = 7 - filled;
  const prevList = wrap.querySelector('.week-list');
  const keepTop = prevList ? prevList.scrollTop : 0;
  wrap.innerHTML = '<div class="panel week-panel">' +
    '<div class="panel-head"><h2>خطة الأسبوع</h2><span class="sub">' + filled + ' منشورات' + (empty ? ' · ' + empty + ' فاضي' : '') + '</span></div>' +
    '<div class="week-list">' + days.map((d, i) => {
      const sd = Week.shortDay(S.weekKey, i);
      const state = !d || !d.topic ? 'empty' : d.montage;
      return '<div class="wrow' + (i === S.selectedDay ? ' selected' : '') + '" data-act="day" data-num="' + i + '" data-state="' + state + '" data-pub="' + (d && d.published ? '1' : '0') + '">' +
        '<span class="wrow-top"><span class="wday">' + esc(sd.name) + ' ' + sd.date + ' ' + esc(sd.month) + ' ' + sd.year + '</span></span>' +
        '<span class="wtitle' + (d && d.topic ? '' : ' empty') + '">' + (d && d.topic ? esc(d.topic) : 'لسه فاضي — محتاج موضوع') + '</span>' +
        (d && d.more && d.more.length ? d.more.map((m) => '<span class="wtitle extra">+ ' + esc(m.topic) + '</span>').join('') : '') +
        '<span class="wmeta-row">' +
          (d && d.topic ? '<span class="wmeta">' + esc(kindTag(c.platform, c.type)) + (d.videoType ? ' · ' + esc(videoTypeName(d.videoType)) : '') + (d.duration ? ' · ' + esc(d.duration) : '') + '</span>' : '<span class="wmeta">' + esc(kindTag(c.platform, c.type)) + '</span>') +
          rowMarks(d, i) +
        '</span>' +
        '<span class="wrow-side"><span class="wtime">' + ic('publish-time', 'xs') + (d ? esc(Week.formatTime(d.time)) : '—') + '</span>' + pillFor(d) + '</span>' +
        '</div>';
    }).join('') + '</div></div>';

  // Keep the list where he left it, and only show the "more below" fade while there is more.
  const list = wrap.querySelector('.week-list');
  const panel = wrap.querySelector('.week-panel');
  if (list && panel) {
    list.scrollTop = keepTop;
    const upd = () => panel.classList.toggle('at-end', list.scrollTop + list.clientHeight >= list.scrollHeight - 4);
    list.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd);
    upd();
    requestAnimationFrame(upd);
  }
}

const VT_LABEL = { shorts: 'شورتس', reels: 'ريلز', long: 'فيديو طويل' };
function videoTypeName(v) { return VT_LABEL[v] || ''; }

function stepBtn(day, key, label, index) {
  const on = !!(day.steps && day.steps[key]);
  return '<button class="step' + (on ? ' on' : '') + '" data-act="toggle-step" data-step="' + key + '" data-num="' + index + '">' +
    '<span class="tick">' + I.tick + '</span>' + label + '</button>';
}

export function renderDay() {
  const wrap = document.getElementById('day-panel');
  const c = ctx();
  if (!c.channel) {
    wrap.innerHTML = '<div class="panel"><div class="empty-state"><div class="empty-ico">' + ic('add-channel', 'lg') + '</div>' +
      '<div class="big">ابدأ بقناة</div><p>كل قناة ليها خطة أسبوعية مستقلة. أضف اسم القناة والوجو بتاعها، وبعدها نقدر نظبط الأسبوع.</p>' +
      '<button class="btn primary" data-act="add-channel">' + ic('add-channel', 'sm') + ' أضف قناة</button></div></div>';
    return;
  }
  const days = daysFor(c.channel, c.type, S.weekKey);
  const d = days[S.selectedDay];
  const i = S.selectedDay;
  const sd = Week.shortDay(S.weekKey, i);
  const crumb = esc(c.platform.name) + ' <span style="opacity:.5">›</span> <b>' + esc(c.channel.name) + '</b> <span style="opacity:.5">›</span> <b>' + esc((c.type && c.type.name) || '') + '</b>';
  const dateLine = '<div class="day-date">' + esc(sd.name) + ' ' + sd.date + ' ' + esc(sd.month) + ' ' + sd.year + '</div>';

  if (!d || !d.topic) {
    wrap.innerHTML = '<div class="panel day-card">' +
      '<div class="day-head"><div style="flex:1"><div class="day-crumb">' + crumb + '</div>' + dateLine + '</div></div>' +
      '<div class="day-body"><div class="empty-state">' +
      '<div class="empty-ico">' + ic('assistant', 'lg') + '</div><div class="big">اليوم ده محتاج موضوع</div>' +
      '<p>اكتب موضوع بنفسك، أو اسأل المساعد يقترح فكرة مناسبة للقناة والنوع ده.</p>' +
      '<div style="display:flex;gap:8px"><button class="btn primary" data-act="add-day" data-num="' + i + '">' + ic('add-channel', 'sm') + ' أضف موضوع</button>' +
      '<button class="btn ghost" data-act="ask-ai-topic" data-num="' + i + '">' + ic('assistant', 'sm') + ' اقترح بالمساعد</button></div>' +
      '</div></div></div>';
    return;
  }

  const kind = dayKind(c.platform, c.type);
  const scriptLabel = kind === 'video' ? 'الإسكريبت' : 'النص الخاص بالمنشور';
  const montageClass = d.montage === 'done' ? 'mint' : d.montage === 'progress' ? 'amber' : 'small';
  const stacked = (d.more || []).map((m, n) => extraCard(m, i, n)).join('');
  wrap.innerHTML = '<div class="panel day-card">' +
    '<div class="day-head"><div style="flex:1"><div class="day-crumb">' + crumb + '</div>' + dateLine + '</div>' +
    '<span class="day-head-tools">' +
    '<button class="icon-btn" data-act="edit-day" data-num="' + i + '" title="تعديل">' + ic('edit', 'sm') + '</button>' +
    '<button class="icon-btn danger" data-act="del-day" data-num="' + i + '" title="حذف">' + ic('delete', 'sm') + '</button></span></div>' +
    '<div class="day-body">' +
      '<div class="day-hero">' +
        '<div class="poster"><div class="play">' + I.play + '</div>' + (d.format ? '<span class="fmt">' + esc(d.format) + '</span>' : '') + '</div>' +
        '<div class="day-title-wrap"><h2 class="day-title">' + esc(d.topic) + '</h2>' +
          '<div class="day-tags"><span class="tag">' + esc(kindTag(c.platform, c.type)) + '</span>' +
          (d.videoType ? '<span class="tag ghost">' + esc(videoTypeName(d.videoType)) + '</span>' : '') +
          (d.format ? '<span class="tag ghost">' + esc(d.format) + '</span>' : '') +
          '<span class="tag ' + (d.published ? 'mint' : montageClass) + '">' + (d.published ? 'تم النشر' : MONTAGE_LABEL[d.montage]) + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="script-section">' +
        '<div class="script-head"><h3>' + scriptLabel + '</h3><span class="script-time">' + ic('publish-time', 'xs') + esc(Week.formatTime(d.time)) + '</span></div>' +
        '<div class="script-body">' + (d.script ? esc(d.script) : '<span class="script-empty">لسه مفيش ' + scriptLabel + ' — اكتبه من تعديل الموضوع.</span>') + '</div>' +
        (kind === 'post' && d.image ? '<div class="post-image"><img src="plogo://local/' + esc(d.image) + '" alt=""></div>' : '') +
      '</div>' +
      (d.description ? '<div class="section day-desc"><h3>الوصف</h3><div class="desc-box">' + esc(d.description) + '</div></div>' : '') +
      (d.titles && d.titles.length ? '<div class="section"><h3>عناوين مقترحة</h3><div class="materials">' + d.titles.map((t) => '<span class="mat title-mat">' + esc(t) + '</span>').join('') + '</div></div>' : '') +
      (d.tags && d.tags.length ? '<div class="section"><h3>التاجز</h3><div class="materials">' + d.tags.map((t) => '<span class="mat tag-mat">#' + esc(t) + '</span>').join('') + '</div></div>' : '') +
      '<div class="progress-wrap"><div class="progress-top"><span>تقدم المونتاج</span><b>' + d.progress + '%</b></div><div class="bar"><i style="width:' + d.progress + '%"></i></div></div>' +
      '<div class="section steps-section"><h3>الخطوات</h3><div class="pipeline">' +
        stepBtn(d, 'script', 'السكريبت', i) + '<span class="step-sep"></span>' +
        stepBtn(d, 'voice', 'الصوت', i) + '<span class="step-sep"></span>' +
        stepBtn(d, 'montage', 'المونتاج', i) + '<span class="step-sep"></span>' +
        stepBtn(d, 'schedule', 'الجدولة', i) + '</div></div>' +
      stacked +
    '</div>' +
    '<div class="day-actions">' +
      (d.montage !== 'done' ? '<button class="btn' + (d.published ? '' : ' primary') + '" data-act="set-montage" data-state="done" data-num="' + i + '">' + ic('check', 'sm') + ' اعتمد المونتاج</button>' : '<button class="btn ghost" data-act="set-montage" data-state="progress" data-num="' + i + '">رجّع لقيد المونتاج</button>') +
      '<button class="btn' + (d.published ? ' on' : d.montage === 'done' ? ' primary' : ' ghost') + '" data-act="set-publish" data-state="' + (d.published ? 'false' : 'true') + '" data-num="' + i + '" title="' + (d.published ? 'الغي علامة النشر' : 'علّم إن المنشور اتنشر') + '">' + ic(d.published ? 'check' : 'publish-time', 'sm') + ' تم النشر</button>' +
      '<button class="btn ghost" data-act="edit-day" data-num="' + i + '">' + ic('edit', 'sm') + ' تعديل</button>' +
      '<button class="btn ghost" data-act="move-day" data-num="' + i + '">' + ic('postpone', 'sm') + ' تأجيل</button>' +
    '</div></div>';
}

// A second (or third) topic that landed on the same day: shown stacked, with its own type and marks.
function extraCard(m, i, n) {
  return '<div class="day-extra">' +
    '<div class="extra-head"><span class="tag">' + (m.videoType ? esc(videoTypeName(m.videoType)) : 'موضوع') + '</span>' +
      '<h3 class="extra-title">' + esc(m.topic) + '</h3>' +
      '<span class="extra-tools">' +
        '<button class="icon-btn" data-act="edit-extra" data-num="' + i + '" data-extra="' + n + '" title="تعديل">' + ic('edit', 'xs') + '</button>' +
        '<button class="icon-btn danger" data-act="del-extra" data-num="' + i + '" data-extra="' + n + '" title="حذف">' + ic('delete', 'xs') + '</button>' +
      '</span></div>' +
    '<div class="extra-script">' + (m.description ? esc(m.description) : '<span class="script-empty">مفيش إسكريبت لسه.</span>') + '</div>' +
    '<div class="extra-marks">' +
      '<button class="wact' + (m.montage === 'done' ? ' on' : '') + '" data-act="toggle-extra-montage" data-num="' + i + '" data-extra="' + n + '"><span class="tick">' + I.tick + '</span>تم المونتاج</button>' +
      '<button class="wact' + (m.published ? ' on' : '') + '" data-act="toggle-extra-publish" data-num="' + i + '" data-extra="' + n + '"><span class="tick">' + I.tick + '</span>تم النشر</button>' +
    '</div></div>';
}
