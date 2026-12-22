import { S, esc, errText, refresh, api, applyTheme } from '../app.js';
import { I, ic } from '../icons.js';

function mount(html, sticky) {
  const wrap = document.createElement('div');
  wrap.className = 'backdrop';
  if (sticky) wrap.dataset.sticky = '1';
  wrap.innerHTML = html;
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap && !sticky) wrap.remove(); });
  document.getElementById('overlay-root').appendChild(wrap);
  return wrap;
}
function toast(msg, kind) {
  const root = document.getElementById('toast-root');
  const el = document.createElement('div');
  el.className = 'toast' + (kind ? ' ' + kind : '');
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, 2400);
  setTimeout(() => el.remove(), 2800);
}

const PRESETS = [
  { id: 'groq', name: 'Groq', base: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  { id: 'openrouter', name: 'OpenRouter', base: 'https://openrouter.ai/api/v1', model: 'meta-llama/llama-3.3-70b-instruct:free' },
  { id: 'nvidia', name: 'NVIDIA NIM', base: 'https://integrate.api.nvidia.com/v1', model: 'meta/llama-3.3-70b-instruct' },
  { id: 'together', name: 'Together', base: 'https://api.together.xyz/v1', model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo-Free' },
  { id: 'deepseek', name: 'DeepSeek', base: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { id: 'mistral', name: 'Mistral', base: 'https://api.mistral.ai/v1', model: 'mistral-large-latest' },
  { id: 'cohere', name: 'Cohere', base: 'https://api.cohere.ai/compatibility/v1', model: 'command-r-plus' },
  { id: 'custom', name: 'مخصص', base: '', model: '' }
];

function aiTab() {
  const ai = S.ai || { providers: [], provider: 'gemini' };
  const gem = ai.providers.find((p) => p.id === 'gemini') || {};
  const customs = ai.providers.filter((p) => p.id !== 'gemini');
  const row = (p) => '<div class="setting-row"><div class="txt"><b>' + esc(p.name) + (ai.provider === p.id ? ' <span class="badge" style="margin-inline-start:6px">المستخدم</span>' : '') + '</b>' +
    '<span>' + (p.hasKey ? 'مفتاح محفوظ ' + esc(p.keyMask || '') + (p.model ? ' · ' + esc(p.model) : '') : 'مفيش مفتاح') + (p.baseUrl ? '<br>' + esc(p.baseUrl) : '') + '</span></div>' +
    (ai.provider !== p.id ? '<button class="mini-btn plain" data-use="' + esc(p.id) + '">استخدمه</button>' : '') +
    (p.id !== 'gemini' ? '<button class="icon-mini danger" data-rm="' + esc(p.id) + '">' + ic('delete', 'xs') + '</button>' : '') + '</div>';

  return '<div class="modal-body">' +
    '<div class="field"><label>المزود الحالي</label><div class="badge' + (ai.connected ? ' wine' : ' off') + '">' + (ai.connected ? esc(ai.active.name) + ' متصل' : 'مفيش مزود متصل') + '</div></div>' +
    '<div class="section"><h3>Gemini</h3>' +
      '<div class="setting-row"><div class="txt"><b>' + (ai.geminiReady ? 'Gemini شغال وهو المزود الأساسي' : 'الصق مفتاح Gemini هنا') + '</b>' +
        '<span>' + (ai.geminiReady ? 'الاقتراحات والمساعد بيشتغلوا على Gemini، وGroq احتياطي لو حصل خطأ أو تجاوز حد.' : 'Groq شغال دلوقتي كاحتياطي. لما تحط مفتاح Gemini بيبقى هو الأساسي أوتوماتيك.') + '</span></div>' +
        '<div class="badge' + (ai.geminiReady ? ' wine' : ' off') + '">' + (ai.geminiReady ? 'Gemini' : 'Groq') + '</div></div>' +
      row(gem) + '</div>' +
    '<div class="field"><label for="set-gkey">مفتاح Gemini</label><div class="key-input">' +
      '<input class="input" id="set-gkey" placeholder="AIza..." autocomplete="off" spellcheck="false">' +
      '<button class="btn" id="set-gverify">اتأكد</button></div>' +
      '<span class="help" id="set-gmsg">مفتاح مجاني من https://aistudio.google.com/apikey — الصقه هنا مرة واحدة، بيتخزن مشفر على جهازك، ومش بيتبعت لأي حد غير Google.</span></div>' +
    (customs.length ? '<div class="section"><h3>مزودين متوافقين مع OpenAI</h3>' + customs.map(row).join('') + '</div>' : '') +
    '<div class="section"><h3>أضف مزود</h3>' +
      '<div class="row"><div class="field"><label>نوع المزود</label><select class="select" id="set-preset">' +
        PRESETS.map((p) => '<option value="' + p.id + '">' + p.name + '</option>').join('') + '</select></div>' +
        '<div class="field"><label>الاسم</label><input class="input" id="set-name" placeholder="Groq"></div></div>' +
      '<div class="field"><label>عنوان الـ API (Base URL)</label><input class="input mono" id="set-base" placeholder="https://api.groq.com/openai/v1"></div>' +
      '<div class="field"><label>اسم الموديل</label><input class="input mono" id="set-model" placeholder="llama-3.3-70b-versatile"></div>' +
      '<div class="field"><label>المفتاح</label><input class="input mono" id="set-key" placeholder="gsk_..." autocomplete="off" spellcheck="false"></div>' +
      '<div style="display:flex;gap:8px"><button class="btn" id="set-verify">تحقق</button><button class="btn primary" id="set-save">احفظ وربط</button></div>' +
      '<span class="help" id="set-msg">أي مزود بيشتغل بـ OpenAI-compatible API: Groq، OpenRouter، NVIDIA NIM، Together، DeepSeek، Mistral، Cohere وغيرهم.</span>' +
    '</div></div>';
}

function generalTab() {
  const s = S.data.settings;
  return '<div class="modal-body">' +
    '<div class="setting-row"><div class="txt"><b>المظهر</b><span>داكن فحمي افتراضيًا، والفاتح ثيم كامل منفصل.</span></div>' +
      '<div class="seg" id="set-theme"><button data-t="dark" class="' + (s.theme === 'dark' ? 'active' : '') + '">داكن</button><button data-t="light" class="' + (s.theme === 'light' ? 'active' : '') + '">فاتح</button></div></div>' +
    '<div class="setting-row"><div class="txt"><b>بداية الأسبوع</b><span>الأسبوع بيبدأ السبت وينتهي الجمعة.</span></div><div class="badge">السبت</div></div>' +
    '<div class="setting-row"><div class="txt"><b>أنواع المحتوى</b><span>عدّل الأنواع لكل منصة من زر "الأنواع" في الشريط.</span></div><div class="badge">' + S.data.platforms.reduce((n, p) => n + p.types.length, 0) + ' نوع</div></div>' +
    '<div class="section"><h3>صورتك واسمك</h3>' +
      '<div class="setting-row"><div class="txt"><b>الصورة</b><span>صورة من جهازك تظهر في الهيدر جانب اسمك. محلية بالكامل، مش بتترفع لأي مكان.</span></div>' +
        '<div style="display:flex;gap:6px">' +
        '<button class="btn" id="set-photo">' + (S.profile && S.profile.photo ? 'غيّر الصورة' : 'اختار صورة') + '</button>' +
        (S.profile && S.profile.photo ? '<button class="btn ghost" id="set-photo-clear">شيلها</button>' : '') +
        '</div></div>' +
      '<div class="setting-row"><div class="txt"><b>الاسم</b><span>الاسم اللي بيظهر في الهيدر.</span></div>' +
        '<div style="display:flex;gap:6px"><input class="input" id="set-uname" style="width:150px" value="' + esc((S.profile && S.profile.username) || '') + '">' +
        '<button class="btn" id="set-uname-save">احفظ</button></div></div>' +
    '</div>' +
    '<div class="section"><h3>القفل</h3>' +
      '<div class="field"><label for="set-cur">كلمة السر الحالية</label><input class="input" id="set-cur" type="password" autocomplete="current-password"></div>' +
      '<div class="row"><div class="field"><label for="set-new">كلمة سر جديدة</label><input class="input" id="set-new" type="password" autocomplete="new-password"></div>' +
        '<div class="field"><label for="set-new2">تأكيد</label><input class="input" id="set-new2" type="password" autocomplete="new-password"></div></div>' +
      '<div style="display:flex;gap:8px"><button class="btn" id="set-pass-save">غيّر كلمة السر</button>' +
        '<button class="btn ghost" data-act="lock-now">اقفل البرنامج دلوقتي</button></div>' +
      '<span class="help">لو نسيت كلمة السر: كود الاسترجاع اللي أخدته أول مرة، أو امسح auth.json من مجلد البيانات. خطتك مش بتتأثر.</span>' +
    '</div>' +
    '<div class="setting-row"><div class="txt"><b>مكان البيانات</b><span class="mono" style="direction:ltr;display:block;word-break:break-all">' + esc((S.info && S.info.storePath) || '') + '</span></div></div>' +
    '<div class="setting-row"><div class="txt"><b>الإصدار</b><span>Pathline ' + esc((S.info && S.info.version) || '1.0.0') + '</span></div></div>' +
  '</div>';
}

function accessTab() {
  const a = S.apiState || { enabled: false, running: false };
  return '<div class="modal-body">' +
    '<div class="setting-row"><div class="txt"><b>تشغيل واجهة الوصول المحلية</b><span>بتفتح API على 127.0.0.1 بس، محمي بتوكن، ومقفول افتراضيًا. مساعدك يقدر يقرأ الخطط ويعدّل الأيام.</span></div>' +
      '<button class="switch' + (a.enabled ? ' on' : '') + '" id="set-api-toggle"><i></i></button></div>' +
    '<div class="setting-row"><div class="txt"><b>البورت</b><span>غيّره لو فيه تعارض مع برنامج تاني.</span></div><input class="input mono" id="set-port" style="width:110px;text-align:center" value="' + (a.port || 47823) + '"></div>' +
    '<div class="field"><label>التوكن</label><div class="code-box"><span class="mono" id="set-token">' + esc(a.token || '—') + '</span>' +
      '<button class="icon-mini" id="set-copy-token" title="نسخ">' + I.copy + '</button>' +
      '<button class="icon-mini" id="set-regen" title="توكن جديد">↻</button></div>' +
      '<span class="help">كل طلب لازم يبعت <span class="mono">Authorization: Bearer &lt;token&gt;</span></span></div>' +
    '<div class="field"><label>العنوان</label><div class="code-box"><span class="mono">' + esc(a.baseUrl || ('http://127.0.0.1:' + (a.port || 47823))) + '</span></div></div>' +
    '<div class="field"><label>نقاط الوصول</label><div class="code-box" style="flex-direction:column;align-items:stretch;gap:4px">' +
      ['GET /api/health', 'GET /api/platforms', 'GET /api/channels', 'GET /api/week?channelId=&typeId=&week=', 'GET /api/day?channelId=&typeId=&day=', 'PATCH /api/day', 'DELETE /api/day'].map((x) => '<span class="mono">' + x + '</span>').join('') +
    '</div></div></div>';
}

function dataTab() {
  return '<div class="modal-body">' +
    '<div class="setting-row"><div class="txt"><b>تصدير الخطة</b><span>ملف JSON فيه كل القنوات والخطط والإعدادات (من غير المفاتيح).</span></div><button class="btn" id="set-export">تصدير</button></div>' +
    '<div class="setting-row"><div class="txt"><b>استيراد خطة</b><span>بيستبدل البيانات الحالية بالملف المختار.</span></div><button class="btn" id="set-import">استيراد</button></div>' +
    '<div class="setting-row"><div class="txt"><b>عدد القنوات</b><span>' + S.data.channels.length + ' قناة على ' + S.data.platforms.length + ' منصات</span></div></div>' +
  '</div>';
}

export function openSettings(tab) {
  let current = tab || 'general';
  const tabs = [['general', 'عام'], ['ai', 'الذكاء الاصطناعي'], ['access', 'الوصول'], ['data', 'البيانات']];
  const el = mount('', false);
  const draw = () => {
    const body = current === 'ai' ? aiTab() : current === 'access' ? accessTab() : current === 'data' ? dataTab() : generalTab();
    el.innerHTML = '<div class="modal wide">' +
      '<div class="modal-head">' + ic('settings', 'sm') + '<h2>الإعدادات</h2><button class="x" data-close>' + ic('close', 'xs') + '</button></div>' +
      '<div class="tabs-line">' + tabs.map(([k, l]) => '<button data-tab="' + k + '" class="' + (k === current ? 'active' : '') + '">' + l + '</button>').join('') + '</div>' +
      body +
      '<div class="modal-foot"><div class="spacer"></div><button class="btn ghost" data-close>إغلاق</button></div></div>';
    wire();
  };

  const wire = () => {
    el.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { el.remove(); refresh(); }));
    el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { current = b.dataset.tab; draw(); }));

    if (current === 'general') {
      const photoBtn = el.querySelector('#set-photo');
      if (photoBtn) photoBtn.addEventListener('click', async () => {
        try {
          const r = await api.profile.pickPhoto();
          if (r && r.canceled) return;
          await refresh();
          draw();
          toast('الصورة اتظبطت');
        } catch (e) { toast(errText(e), 'err'); }
      });
      const clearBtn = el.querySelector('#set-photo-clear');
      if (clearBtn) clearBtn.addEventListener('click', async () => {
        await api.profile.clearPhoto();
        await refresh();
        draw();
        toast('اتشالت');
      });
      const nameSave = el.querySelector('#set-uname-save');
      if (nameSave) nameSave.addEventListener('click', async () => {
        try {
          await api.auth.setUsername({ username: el.querySelector('#set-uname').value });
          await refresh();
          draw();
          toast('الاسم اتغير');
        } catch (e) { toast(errText(e), 'err'); }
      });
      const passSave = el.querySelector('#set-pass-save');
      if (passSave) passSave.addEventListener('click', async () => {
        const next = el.querySelector('#set-new').value;
        if (next !== el.querySelector('#set-new2').value) return toast('كلمتين السر مش زي بعض', 'err');
        try {
          await api.auth.change({ current: el.querySelector('#set-cur').value, next });
          el.querySelector('#set-cur').value = '';
          el.querySelector('#set-new').value = '';
          el.querySelector('#set-new2').value = '';
          toast('كلمة السر اتغيرت');
        } catch (e) { toast(errText(e), 'err'); }
      });
      el.querySelectorAll('#set-theme [data-t]').forEach((b) => b.addEventListener('click', async () => {
        await api.setSettings({ theme: b.dataset.t });
        S.data.settings.theme = b.dataset.t;
        applyTheme();
        draw();
      }));
    }
    if (current === 'ai') {
      el.querySelector('#set-preset').addEventListener('change', (e) => {
        const p = PRESETS.find((x) => x.id === e.target.value);
        if (!p) return;
        el.querySelector('#set-name').value = p.id === 'custom' ? '' : p.name;
        el.querySelector('#set-base').value = p.base;
        el.querySelector('#set-model').value = p.model;
      });
      const gmsg = el.querySelector('#set-gmsg');
      el.querySelector('#set-gverify').addEventListener('click', async () => {
        const key = el.querySelector('#set-gkey').value.trim();
        if (!key) return toast('الصق المفتاح الأول', 'err');
        gmsg.textContent = 'بنتحقق من المفتاح...';
        try {
          const r = await api.ai.verify({ providerId: 'gemini', key });
          await api.ai.save({ providerId: 'gemini', key, model: r.model });
          gmsg.textContent = '✓ المفتاح شغال — الموديل: ' + r.model;
          await refresh();
          setTimeout(draw, 400);
        } catch (e) { gmsg.textContent = '✕ ' + (errText(e) || 'المفتاح مش شغال'); }
      });
      el.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', async () => {
        await api.ai.setActive({ providerId: b.dataset.use }); await refresh(); draw();
      }));
      el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', async () => {
        await api.ai.remove({ providerId: b.dataset.rm }); await refresh(); draw();
      }));
      const smsg = el.querySelector('#set-msg');
      const readCustom = () => ({
        name: el.querySelector('#set-name').value.trim() || 'مزود',
        baseUrl: el.querySelector('#set-base').value.trim(),
        model: el.querySelector('#set-model').value.trim(),
        key: el.querySelector('#set-key').value.trim()
      });
      el.querySelector('#set-verify').addEventListener('click', async () => {
        const v = readCustom();
        if (!v.baseUrl || !v.key) return toast('العنوان والمفتاح مطلوبين', 'err');
        smsg.textContent = 'بنتحقق...';
        try {
          const id = 'p-' + Date.now().toString(36);
          const r = await api.ai.verify({ providerId: id, key: v.key, baseUrl: v.baseUrl, model: v.model });
          smsg.textContent = '✓ اتصال ناجح' + (r.models && r.models.length ? ' — أمثلة موديلات: ' + r.models.slice(0, 3).join('، ') : '');
        } catch (e) { smsg.textContent = '✕ ' + (errText(e) || 'فشل'); }
      });
      el.querySelector('#set-save').addEventListener('click', async () => {
        const v = readCustom();
        if (!v.baseUrl || !v.key || !v.model) return toast('العنوان والموديل والمفتاح مطلوبين', 'err');
        const id = 'p-' + Date.now().toString(36);
        try {
          await api.ai.save({ providerId: id, key: v.key, baseUrl: v.baseUrl, model: v.model, name: v.name });
          await refresh(); toast('اتربط ' + v.name, 'ok'); draw();
        } catch (e) { toast(errText(e) || 'حصل خطأ', 'err'); }
      });
    }
    if (current === 'access') {
      el.querySelector('#set-api-toggle').addEventListener('click', async () => {
        const on = !(S.apiState && S.apiState.enabled);
        try { S.apiState = await api.api.setEnabled(on); await refresh(); draw(); }
        catch (e) { toast(errText(e) || 'تعذر تشغيل الواجهة', 'err'); }
      });
      el.querySelector('#set-port').addEventListener('change', async (e) => {
        try { S.apiState = await api.api.setPort(Number(e.target.value)); toast('اتغير البورت', 'ok'); await refresh(); draw(); }
        catch (err) { toast(err.message || 'بورت غير صالح', 'err'); }
      });
      el.querySelector('#set-copy-token').addEventListener('click', async () => {
        const t = el.querySelector('#set-token').textContent;
        try { await navigator.clipboard.writeText(t); toast('اتنسخ التوكن', 'ok'); } catch (e) { toast('تعذر النسخ', 'err'); }
      });
      el.querySelector('#set-regen').addEventListener('click', async () => {
        S.apiState = await api.api.regenerateToken(); await refresh(); draw(); toast('توكن جديد', 'ok');
      });
    }
    if (current === 'data') {
      el.querySelector('#set-export').addEventListener('click', async () => {
        const r = await api.exportPlan();
        if (!r.canceled) toast('اتصدّر', 'ok');
      });
      el.querySelector('#set-import').addEventListener('click', async () => {
        try { const r = await api.importPlan(); if (!r.canceled) { await refresh(); toast('اتستورد', 'ok'); el.remove(); } }
        catch (e) { toast(errText(e) || 'ملف غير صالح', 'err'); }
      });
    }
  };
  draw();
}

// ---------------- first run ----------------
export function openFirstRun() {
  const el = mount('', true);
  el.innerHTML = '<div class="fr-card">' +
    '<div class="fr-head"><div class="fr-ico">' + ic('assistant', 'lg') + '</div>' +
      '<div><h2>اربط مفتاح Gemini</h2><p>المساعد بيشتغل على Gemini بمفتاحك انت. المفتاح بيتخزن على جهازك بس — مفيش سيرفر بيعدّي عليه.</p></div></div>' +
    '<div class="fr-body">' +
      '<div class="field"><label for="fr-key">مفتاح API</label><div class="key-input">' +
        '<input class="input" id="fr-key" placeholder="AIzaSy..." autocomplete="off" spellcheck="false" autofocus>' +
        '<button class="btn ghost" id="fr-paste" title="لصق">' + I.copy + '</button></div>' +
        '<span class="help">المفتاح بيبدأ بـ AIza وطوله 39 حرف.</span></div>' +
      '<div id="fr-msg"></div>' +
      '<div class="fr-actions"><button class="btn primary" id="fr-verify">اتأكد وابدأ</button>' +
        '<button class="btn ghost" id="fr-skip">كمل من غير المساعد</button></div>' +
      '<div class="fr-foot">من غير مفتاح: التخطيط والأسابيع والتعديل شغالين عادي — بس اقتراحات المساعد متوقفة. تقدر تضيف المفتاح في أي وقت من الإعدادات.' +
        '<div class="fr-steps"><b>١</b> افتح الصفحة <span class="mono">aistudio.google.com/apikey</span> — <b>٢</b> اعمل مفتاح جديد — <b>٣</b> الصقه هنا</div>' +
        '<div style="margin-top:8px"><button class="mini-btn plain" id="fr-open-studio">افتح Google AI Studio</button></div>' +
      '</div>' +
    '</div></div>';

  const msg = el.querySelector('#fr-msg');
  const finish = async () => { await api.setSettings({ onboardingDone: true }); el.remove(); await refresh(); };
  el.querySelector('#fr-open-studio').addEventListener('click', () => window.open('https://aistudio.google.com/apikey'));
  el.querySelector('#fr-paste').addEventListener('click', async () => {
    try { const t = await navigator.clipboard.readText(); if (t) el.querySelector('#fr-key').value = t.trim(); } catch (e) { toast('استخدم Ctrl+V', 'err'); }
  });
  el.querySelector('#fr-skip').addEventListener('click', async () => { await finish(); toast('تقدر تربط المفتاح بعدين من الإعدادات'); });
  el.querySelector('#fr-verify').addEventListener('click', async () => {
    const key = el.querySelector('#fr-key').value.trim();
    if (!key) { msg.innerHTML = '<div class="msg-inline err">الصق المفتاح الأول.</div>'; return; }
    const btn = el.querySelector('#fr-verify');
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> بنتحقق...';
    msg.innerHTML = '';
    try {
      const r = await api.ai.verify({ providerId: 'gemini', key });
      await api.ai.save({ providerId: 'gemini', key, model: r.model });
      msg.innerHTML = '<div class="msg-inline ok">✓ المفتاح شغال — Gemini متصل (' + esc(r.model) + ')</div>';
      await refresh();
      setTimeout(() => { el.remove(); }, 700);
      await api.setSettings({ onboardingDone: true });
    } catch (e) {
      msg.innerHTML = '<div class="msg-inline err">' + esc(errText(e) || 'المفتاح مش شغال') + '</div>';
      btn.disabled = false; btn.textContent = 'اتأكد وابدأ';
    }
  });
}
