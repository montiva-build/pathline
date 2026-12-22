import { S, ctx, esc, errText, daysFor, aiContext, saveDay, api } from '../app.js';
import Week from '../../shared/week.js';
import { I, ic } from '../icons.js';
import { openSettings, toast } from './modals.js';

export function resetAssistant() { S.chat = []; renderAssistant(); }

function providerName() {
  const a = S.ai || {};
  if (a.active) return a.active.kind === 'gemini' ? 'Gemini' : (a.active.name || 'المزود');
  return 'Gemini';
}

function activeModel() {
  const a = (S.ai && S.ai.active) || {};
  return a.model || '';
}

function modelLine(r) {
  const who = (r && r.provider) || providerName();
  const model = (r && r.model) || (S.ai && S.ai.active && S.ai.active.model) || '';
  return who + (model ? ' · ' + model : '');
}

function msgHtml(m, idx) {
  const cls = m.role === 'user' ? 'user' : (m.error ? 'err' : 'bot');
  let extra = '';
  if (m.apply) {
    extra = '<div class="apply"><button class="mini-btn" data-act="apply-suggestion" data-idx="' + idx + '">طبّقه على الخطة</button>' +
      '<button class="mini-btn plain" data-act="dismiss-suggestion" data-idx="' + idx + '">سيبها</button></div>';
  }
  const text = String(m.content || '').replace(/\*\*(.+?)\*\*/g, '$1');
  const who = m.model ? '<div class="msg-model">رد من ' + esc(m.model) + '</div>' : '';
  return '<div class="msg ' + cls + '" dir="auto">' + esc(text) + who + extra + '</div>';
}

export function renderAssistant() {
  const wrap = document.getElementById('assistant');
  const connected = !!(S.ai && S.ai.connected);
  const pname = providerName();
  const busy = !!S.busy.chat;
  const quick = connected
    ? ['<button class="qbtn" data-act="ai-quick" data-kind="topic">' + ic('another-idea', 'xs') + 'فكرة ليوم فاضي</button>',
       '<button class="qbtn" data-act="ai-quick" data-kind="week">' + ic('ai-distribute', 'xs') + 'اقترح جدول الأسبوع</button>',
       '<button class="qbtn" data-act="ai-quick" data-kind="times">' + ic('publish-time', 'xs') + 'اقترح مواعيد النشر</button>'].join('')
    : '<button class="qbtn" data-act="connect-ai">اربط مفتاح ' + pname + '</button>';

  const log = S.chat.length
    ? S.chat.map(msgHtml).join('')
    : '<div class="msg bot" style="border-style:dashed;color:var(--muted)">اسألني عن أي حاجة في الخطة: فكرة ليوم فاضي، ترتيب الأسبوع، أو مواعيد النشر المناسبة.</div>';

  wrap.innerHTML = '<div class="panel asst">' +
    '<div class="asst-head"><div class="asst-avatar">' + ic('assistant', 'sm') + '</div>' +
      '<div><div class="asst-name">المساعد</div>' +
      '<div class="asst-status' + (connected ? '' : ' off') + '"><span class="dot"></span>' + (connected ? pname + ' متصل' : 'مش متصل') + '</div>' +
      (connected && activeModel() ? '<div class="asst-model" title="الموديل اللي بيرد">' + esc(activeModel()) + '</div>' : '') + '</div>' +
      '<button class="link" data-act="connect-ai">' + (connected ? ic('swap', 'xs') + 'تغيير' : 'اربط') + '</button></div>' +
    (connected ? '<div class="asst-note">مفتاح محفوظ على جهازك · الطلبات بتروح لـ ' + esc(pname) + ' مباشرة</div>' : '<div class="asst-note">من غير مفتاح، التخطيط والتعديل شغالين عادي — بس اقتراحات الذكاء الاصطناعي متوقفة.</div>') +
    '<div class="asst-log">' + log + (busy ? '<div class="msg bot"><span class="typing"><i></i><i></i><i></i></span></div>' : '') + '</div>' +
    '<div class="asst-quick">' + quick + '</div>' +
    '<form class="asst-form" id="asst-form"><div class="asst-input">' +
      '<textarea id="asst-text" rows="1" placeholder="اسأل عن الخطة..." ' + (connected ? '' : 'disabled') + '></textarea>' +
      '<button class="send" type="submit" ' + (connected && !busy ? '' : 'disabled') + '>' + I.send + '</button>' +
    '</div></form></div>';

  const form = document.getElementById('asst-form');
  if (form) {
    form.addEventListener('submit', (e) => { e.preventDefault(); const t = document.getElementById('asst-text'); const v = t.value.trim(); if (v) { t.value = ''; sendChat(v); } });
    const ta = document.getElementById('asst-text');
    ta.addEventListener('input', () => { ta.style.height = 'auto'; ta.style.height = Math.min(90, ta.scrollHeight) + 'px'; });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  }
  const logEl = wrap.querySelector('.asst-log');
  if (logEl) logEl.scrollTop = logEl.scrollHeight;
}

export async function sendChat(text) {
  if (!S.ai || !S.ai.connected) return toast('اربط مفتاح مزود الأول', 'err');
  S.chat.push({ role: 'user', content: text });
  S.busy.chat = true;
  renderAssistant();
  try {
    const r = await api.ai.chat({ ctx: aiContext(), history: S.chat.map((m) => ({ role: m.role, content: m.content })) });
    S.chat.push({ role: 'assistant', content: r.text, model: modelLine(r) });
  } catch (e) {
    S.chat.push({ role: 'assistant', content: errText(e) || 'تعذر الوصول للمساعد.', error: true });
  }
  S.busy.chat = false;
  renderAssistant();
}

export async function runQuick(kind) {
  if (!S.ai || !S.ai.connected) return toast('اربط مفتاح مزود الأول', 'err');
  const c = ctx();
  if (!c.channel || !c.type) return toast('أضف قناة الأول', 'err');
  S.busy.chat = true;
  renderAssistant();
  try {
    if (kind === 'topic') {
      const emptyIdx = (() => {
        const days = daysFor(c.channel, c.type, S.weekKey);
        const i = days.findIndex((d) => !d || !d.topic);
        return i === -1 ? S.selectedDay : i;
      })();
      const r = await api.ai.suggest({ kind: 'topic', ctx: aiContext({ targetDayName: Week.dayLabel(S.weekKey, emptyIdx) }) });
      S.chat.push({
        role: 'assistant',
        content: 'فكرة ليوم ' + Week.shortDay(S.weekKey, emptyIdx).name + ':\n' + r.topic +
          (r.hook ? '\nالخطاف: ' + r.hook : '') +
          (r.description ? '\n' + r.description : '') +
          (r.why ? '\nليه للقناة دي: ' + r.why : '') +
          (r.time ? '\nموعد مقترح: ' + Week.formatTime(r.time) : ''),
        model: modelLine(r),
        apply: { kind: 'topic', index: emptyIdx, data: r }
      });
    } else if (kind === 'week') {
      const r = await api.ai.suggest({ kind: 'week', ctx: aiContext() });
      const lines = r.days.map((d) => Week.shortDay(S.weekKey, d.index).name + ': ' + d.topic + (d.time ? ' — ' + Week.formatTime(d.time) : '')).join('\n');
      S.chat.push({ role: 'assistant', content: 'خطة مقترحة للأسبوع:\n' + lines, model: modelLine(r), apply: { kind: 'week', data: r } });
    } else if (kind === 'times') {
      const r = await api.ai.suggest({ kind: 'times', ctx: aiContext() });
      const lines = r.times.map((t) => Week.shortDay(S.weekKey, t.index).name + ': ' + Week.formatTime(t.time)).join('\n');
      S.chat.push({ role: 'assistant', content: 'مواعيد نشر مقترحة:\n' + lines, model: modelLine(r), apply: { kind: 'times', data: r } });
    }
  } catch (e) {
    S.chat.push({ role: 'assistant', content: errText(e) || 'تعذر الوصول للمساعد.', error: true });
  }
  S.busy.chat = false;
  renderAssistant();
}

export async function applySuggestion(idx) {
  const m = S.chat[idx];
  if (!m || !m.apply) return;
  const c = ctx();
  if (!c.channel || !c.type) return toast('أضف قناة الأول', 'err');
  const a = m.apply;
  try {
    if (a.kind === 'topic') {
      const hook = a.data.hook ? 'الخطاف: ' + a.data.hook + '\n' : '';
      await saveDay(a.index, { topic: a.data.topic, description: hook + (a.data.description || ''), duration: a.data.duration, time: a.data.time || undefined, materials: a.data.materials });
      S.selectedDay = a.index;
    } else if (a.kind === 'week') {
      for (const d of a.data.days) {
        const existing = daysFor(c.channel, c.type, S.weekKey)[d.index];
        if (existing && existing.topic) continue;
        await saveDay(d.index, { topic: d.topic, description: (d.hook ? 'الخطاف: ' + d.hook + '\n' : '') + (d.description || ''), duration: d.duration, time: d.time || undefined, materials: d.materials });
      }
    } else if (a.kind === 'times') {
      for (const t of a.data.times) {
        const existing = daysFor(c.channel, c.type, S.weekKey)[t.index];
        if (!existing || !existing.topic) continue;
        await saveDay(t.index, { time: t.time });
      }
    }
    m.apply = null;
    m.content += '\n\n✓ اتطبّق على الخطة';
    renderAssistant();
    toast('اتطبّق على الخطة');
  } catch (e) { toast(errText(e) || 'تعذر التطبيق', 'err'); }
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-act]');
  if (!t) return;
  if (t.dataset.act === 'ai-quick') runQuick(t.dataset.kind);
  if (t.dataset.act === 'apply-suggestion') applySuggestion(Number(t.dataset.idx));
  if (t.dataset.act === 'dismiss-suggestion') { const m = S.chat[Number(t.dataset.idx)]; if (m) m.apply = null; renderAssistant(); }
  if (t.dataset.act === 'connect-ai') openSettings('ai');
  if (t.dataset.act === 'ask-ai-topic') runQuick('topic');
});
