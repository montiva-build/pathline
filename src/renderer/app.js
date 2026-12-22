import { I, MARK, ic, platformIcon, typeIcon } from './icons.js';
import Week from '../shared/week.js';
import { renderWeek, renderDay } from './views/week.js';
import { renderAssistant, resetAssistant } from './views/assistant.js';
import { openChannelDialog, openDayEditor, openSettings, openFirstRun, confirmDialog, openTypesManager, openPlatformsManager, toast } from './views/modals.js';
import { renderAuth } from './views/auth.js';

const api = window.pathline;

export const S = {
  data: null, ai: null, apiState: null, info: null,
  weekOffset: 0, weekKey: '', selectedDay: 0, busy: {}, chat: []
};

export const $ = (sel, root) => (root || document).querySelector(sel);
export const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
export function errText(e) {
  const m = (e && e.message) || String(e || 'حصل خطأ');
  return m.replace(/^Error invoking remote method '[^']*':\s*/, '').replace(/^Error:\s*/, '');
}

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function ctx() {
  const d = S.data;
  const platform = d.platforms.find((p) => p.id === d.settings.activePlatform) || d.platforms[0];
  const channels = d.channels.filter((c) => c.platformId === platform.id);
  const channel = channels.find((c) => c.id === d.settings.activeChannelId) || channels[0] || null;
  const types = platform.types || [];
  const type = types.find((t) => t.id === d.settings.activeTypeId) || types[0] || null;
  return { platform, channels, channel, types, type };
}

// A slot is a video (script) or a post (post text plus its design image).
export function dayKind(platform, type) {
  const pid = (platform && platform.id) || '';
  const tid = (type && type.id) || '';
  const tname = String((type && type.name) || '');
  if (/بوست|post/i.test(tname) || tid === 'posts' || tid === 'community') return 'post';
  return 'video';
}
export function kindTag(platform, type) { return dayKind(platform, type) === 'post' ? 'بوست' : 'فيديو'; }

export function daysFor(channel, type, weekKey) {
  const week = (channel && type && S.data.plans[channel.id] && S.data.plans[channel.id][type.id] && S.data.plans[channel.id][type.id][weekKey]) || {};
  const out = [];
  for (let i = 0; i < 7; i++) out.push(week[String(i)] || null);
  return out;
}

export function logoUrl(logo) { return logo ? 'plogo://local/' + logo : ''; }

export async function refresh(keepScroll) {
  const scrollers = {};
  $$('.week-list, .day-body, .asst-log').forEach((el, i) => { scrollers[i] = el.scrollTop; });
  const st = await api.getState();
  S.data = st;
  S.ai = st.ai;
  S.apiState = st.api;
  S.info = st.info;
  applyTheme();
  renderAll();
  if (keepScroll) $$('.week-list, .day-body, .asst-log').forEach((el, i) => { if (scrollers[i] != null) el.scrollTop = scrollers[i]; });
}

export function applyTheme() {
  const theme = (S.data && S.data.settings.theme) || 'dark';
  document.documentElement.dataset.theme = theme;
  ['#tb-mark', '#brand-mark'].forEach((sel) => { const el = $(sel); if (el && !el.innerHTML) el.innerHTML = MARK; });
}

function renderPlatformTabs() {
  const d = S.data;
  const wrap = $('#platform-tabs');
  wrap.innerHTML = d.platforms.map((p) => {
    const n = d.channels.filter((c) => c.platformId === p.id).length;
    return '<button class="ptab' + (p.id === d.settings.activePlatform ? ' active' : '') + '" data-act="platform" data-id="' + esc(p.id) + '">' +
      ic(platformIcon(p), 'sm') + '<span class="ptab-name">' + esc(p.name) + '</span>' + (n ? '<span class="pcount">' + n + '</span>' : '') + '</button>';
  }).join('');
}

function renderToolbar() {
  const c = ctx();
  const chWrap = $('#channel-chips');
  chWrap.innerHTML = c.channels.map((ch) => {
    const logo = ch.logo ? '<img class="logo" src="' + logoUrl(ch.logo) + '" alt="">' : ic(platformIcon(c.platform), 'xs');
    return '<button class="chip' + (c.channel && ch.id === c.channel.id ? ' active' : '') + '" data-act="channel" data-id="' + esc(ch.id) + '">' + logo + '<span>' + esc(ch.name) + '</span></button>';
  }).join('') || '<span class="tb-label" style="color:var(--dim)">مفيش قنوات لسه</span>';
  const typeWrap = $('#type-chips');
  typeWrap.innerHTML = c.types.map((t) =>
    '<button class="chip' + (c.type && t.id === c.type.id ? ' active' : '') + '" data-act="type" data-id="' + esc(t.id) + '">' + ic(typeIcon(t), 'xs') + esc(t.name) + '</button>'
  ).join('');
  const sub = $('#brand-sub');
  if (sub) sub.textContent = c.channel ? (c.channel.name + ' · ' + (c.type ? c.type.name : '')) : 'خط أسبوعي لكل قناة';
}

function renderWho() {
  const p = (S.data && S.data.profile) || {};
  const name = String(p.username || '');
  const who = $('#who-name');
  if (who) who.textContent = name || '—';
  const img = $('#avatar-img');
  const ini = $('#avatar-initial');
  if (!img || !ini) return;
  if (p.photo) {
    img.src = 'plogo://local/' + p.photo;
    img.style.display = 'block';
    ini.style.display = 'none';
  } else {
    img.removeAttribute('src');
    img.style.display = 'none';
    ini.style.display = 'grid';
    ini.textContent = (name.trim().charAt(0) || 'و');
  }
}

export function renderAll() {
  if (!S.data) return;
  renderWho();
  renderPlatformTabs();
  renderToolbar();
  const label = $('#week-label');
  label.textContent = Week.weekLabel(S.weekKey);
  renderWeek();
  renderDay();
  renderAssistant();
}

export function selectPlatform(id) {
  const d = S.data;
  const ch = d.channels.find((c) => c.platformId === id);
  S.selectedDay = 0;
  api.setSettings({ activePlatform: id, activeChannelId: ch ? ch.id : null, activeTypeId: null }).then(() => refresh());
}
export function selectChannel(id) { S.selectedDay = 0; api.setSettings({ activeChannelId: id }).then(() => refresh()); }
export function selectType(id) { S.selectedDay = 0; api.setSettings({ activeTypeId: id }).then(() => refresh()); }
export function selectDay(i) { S.selectedDay = i; renderWeek(); renderDay(); }
export function shiftWeek(delta) {
  S.weekOffset += delta;
  S.weekKey = Week.shiftWeek(S.weekKey, delta);
  api.setSettings({ weekOffset: S.weekOffset }).then(() => refresh());
  renderAll();
}

export async function saveDay(index, patch, extraIndex) {
  const c = ctx();
  if (!c.channel || !c.type) return toast('أضف قناة الأول', 'err');
  await api.setDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, patch, extraIndex });
  await refresh(true);
}

export async function deleteDay(index, extraIndex) {
  const c = ctx();
  await api.deleteDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, day: index, extraIndex });
  await refresh(true);
}

export async function moveDay(from, to) {
  const c = ctx();
  await api.moveDay({ channelId: c.channel.id, typeId: c.type.id, week: S.weekKey, from, to });
  S.selectedDay = to;
  await refresh(true);
  toast('اتنقل لـ ' + Week.shortDay(S.weekKey, to).name);
}

// ---------- assistant context ----------
export function aiContext(extra) {
  const c = ctx();
  const days = daysFor(c.channel, c.type, S.weekKey);
  const prevKey = Week.shiftWeek(S.weekKey, -1);
  const prev = daysFor(c.channel, c.type, prevKey).filter(Boolean).map((d) => d.topic);
  return Object.assign({
    platform: c.platform ? c.platform.name : '',
    channel: c.channel ? c.channel.name : '',
    channelNiche: (c.channel && c.channel.niche) || '',
    channelAudience: (c.channel && c.channel.audience) || '',
    channelTone: (c.channel && c.channel.tone) || '',
    type: c.type ? c.type.name : '',
    weekLabel: Week.weekLabel(S.weekKey),
    weekKey: S.weekKey,
    days: days.map((d, i) => ({
      index: i, name: Week.dayLabel(S.weekKey, i),
      topic: d ? d.topic : '', time: d ? d.time : '', montage: d ? d.montage : 'none'
    })),
    previous: prev
  }, extra || {});
}

// ---------- events ----------
document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  const act = t.dataset.act;
  const id = t.dataset.id;
  const num = Number(t.dataset.num);
  try {
    if (act === 'platform') return selectPlatform(id);
    if (act === 'channel') return selectChannel(id);
    if (act === 'type') return selectType(id);
    if (act === 'day') return selectDay(num);
    if (act === 'week-prev') return shiftWeek(-1);
    if (act === 'week-next') return shiftWeek(1);
    if (act === 'week-today') { S.weekOffset = 0; S.weekKey = Week.weekKeyOf(new Date()); renderAll(); return api.setSettings({ weekOffset: 0 }); }
    if (act === 'add-channel') return openChannelDialog(null);
    if (act === 'edit-channel') return openChannelDialog(ctx().channel);
    if (act === 'delete-channel') {
      const c = ctx();
      if (!c.channel) return;
      const ok = await confirmDialog({ title: 'حذف القناة', body: 'هتحذف "' + esc(c.channel.name) + '" وكل خططها. مفيش رجوع.', confirm: 'احذف' });
      if (ok) { await api.deleteChannel(c.channel.id); await refresh(); toast('اتحذفت القناة'); }
      return;
    }
    if (act === 'settings') return openSettings();
    if (act === 'manage-types') return openPlatformsManager();
    if (act === 'edit-day') return openDayEditor(num, false);
    if (act === 'edit-extra') return openDayEditor(num, false, null, Number(t.dataset.extra));
    if (act === 'del-extra') {
      const ok = await confirmDialog({ title: 'حذف الموضوع', body: 'هتشيل الموضوع الإضافي ده من اليوم.', confirm: 'احذف' });
      if (ok) { await deleteDay(num, Number(t.dataset.extra)); toast('اتحذف'); }
      return;
    }
    if (act === 'toggle-extra-montage' || act === 'toggle-extra-publish') {
      const c0 = ctx(); const d0 = daysFor(c0.channel, c0.type, S.weekKey)[num];
      const ex = d0 && d0.more && d0.more[Number(t.dataset.extra)];
      if (!ex) return;
      const patch = act === 'toggle-extra-montage'
        ? (ex.montage === 'done' ? { montage: 'progress', progress: ex.progress } : { montage: 'done', progress: 100 })
        : (ex.published ? { published: false } : { published: true, montage: 'done', progress: 100 });
      await saveDay(num, patch, Number(t.dataset.extra));
      return;
    }
    if (act === 'add-day') return openDayEditor(num, true);
    if (act === 'del-day') {
      const ok = await confirmDialog({ title: 'حذف اليوم', body: 'هتشيل موضوع اليوم ده من الخطة.', confirm: 'احذف' });
      if (ok) { await deleteDay(num); toast('اتحذف'); }
      return;
    }
    if (act === 'move-day') return openDayEditor(num, false, 'move');
    if (act === 'set-montage') { await saveDay(num, { montage: t.dataset.state }); return; }
    if (act === 'toggle-montage') {
      const c0 = ctx(); const d0 = daysFor(c0.channel, c0.type, S.weekKey)[num];
      if (!d0) return;
      const done = d0.montage === 'done';
      await saveDay(num, done ? { montage: 'progress', progress: d0.progress } : { montage: 'done', progress: 100 });
      return;
    }
    if (act === 'toggle-publish' || act === 'set-publish') {
      const c0 = ctx(); const d0 = daysFor(c0.channel, c0.type, S.weekKey)[num];
      if (!d0) return;
      const on = act === 'set-publish' ? t.dataset.state === 'true' : !d0.published;
      await saveDay(num, on ? { published: true, montage: 'done', progress: 100 } : { published: false });
      return;
    }
    if (act === 'toggle-step') {
      const c = ctx(); const d = daysFor(c.channel, c.type, S.weekKey)[num];
      if (!d) return;
      const steps = Object.assign({}, d.steps, { [t.dataset.step]: !d.steps[t.dataset.step] });
      const patch = { steps };
      if (t.dataset.step === 'montage' && steps.montage && d.montage !== 'done') { patch.montage = 'done'; patch.progress = 100; }
      await saveDay(num, patch);
      return;
    }
    if (act === 'close-modal') { const b = t.closest('.backdrop'); if (b) b.remove(); return; }
    if (act === 'lock-now') {
      await api.auth.lock();
      S.data = null;
      ['#week-panel', '#day-panel', '#assistant', '#channel-chips', '#type-chips', '#platform-tabs', '#overlay-root', '#lock-root'].forEach((sel) => {
        const el = document.querySelector(sel);
        if (el) el.innerHTML = '';
      });
      renderAuth('lock');
      return;
    }
  } catch (err) { toast(err.message || 'حصل خطأ', 'err'); }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { const b = $('.backdrop'); if (b && !b.dataset.sticky) b.remove(); }
  if (e.key === 'ArrowLeft' && (e.ctrlKey || e.metaKey)) shiftWeek(1);
  if (e.key === 'ArrowRight' && (e.ctrlKey || e.metaKey)) shiftWeek(-1);
});

let wired = false;
function wireWindow() {
  if (wired) return;
  wired = true;
  $('#tb-min').onclick = () => api.win.minimize();
  $('#tb-max').onclick = () => api.win.maximize();
  $('#tb-close').onclick = () => api.win.close();
  $('#week-prev').onclick = () => shiftWeek(-1);
  $('#week-next').onclick = () => shiftWeek(1);
  $('#week-today').onclick = () => { S.weekOffset = 0; S.weekKey = Week.weekKeyOf(new Date()); renderAll(); api.setSettings({ weekOffset: 0 }); };
  $('#btn-add-channel').onclick = () => openChannelDialog(null);
  $('#btn-settings').onclick = () => openSettings();
  $('#btn-manage-types').onclick = () => openPlatformsManager();
  api.onDataChanged(() => refresh(true));
}

export async function startApp() {
  const st = await api.getState();
  S.data = st; S.ai = st.ai; S.apiState = st.api; S.info = st.info;
  S.weekOffset = st.settings.weekOffset || 0;
  S.weekKey = S.weekOffset ? Week.shiftWeek(Week.weekKeyOf(new Date()), S.weekOffset) : Week.weekKeyOf(new Date());
  const lock = document.getElementById('lock-root');
  if (lock) lock.innerHTML = '';
  applyTheme();
  wireWindow();
  renderAll();
  if (!st.settings.onboardingDone) {
    if (st.ai && st.ai.connected) api.setSettings({ onboardingDone: true });
    else openFirstRun();
  }
}

async function boot() {
  const a = await api.auth.state();
  if (!a.configured || !a.unlocked) { renderAuth(a.configured ? 'lock' : 'setup'); return; }
  await startApp();
}

boot().catch((e) => { document.body.innerHTML = '<pre style="color:#f88;padding:20px">' + esc(e.stack || e.message) + '</pre>'; });

export { api };
