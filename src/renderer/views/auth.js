// The way in: first-run setup, the lock screen, and the recovery path.
import { api, esc, errText, startApp } from '../app.js';
import { MARK } from '../icons.js';

function mount() {
  const root = document.getElementById('lock-root');
  root.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'lock-screen';
  root.appendChild(el);
  return el;
}

function shell(inner, note) {
  return '<div class="lock-card">' +
    '<div class="lock-mark">' + MARK + '</div>' +
    '<h2 class="lock-title">Pathline</h2>' +
    (note ? '<p class="lock-note">' + note + '</p>' : '') +
    inner +
    '</div>';
}

function footer() {
  return '<div class="lock-foot">تخطيط المحتوى · نسخة محلية على جهازك</div>';
}

export function renderAuth(mode) {
  if (mode === 'setup') return renderSetup();
  return renderLock();
}

function renderSetup() {
  const el = mount();
  el.innerHTML = shell(
    '<div class="lock-body">' +
      '<div class="field"><label for="lk-user">اسم المستخدم</label><input class="input" id="lk-user" autocomplete="username" placeholder="اسمك"></div>' +
      '<div class="field"><label for="lk-pass">كلمة السر</label><input class="input" id="lk-pass" type="password" autocomplete="new-password" placeholder="٦ حروف أو أرقام على الأقل"></div>' +
      '<div class="field"><label for="lk-pass2">تأكيد كلمة السر</label><input class="input" id="lk-pass2" type="password" autocomplete="new-password"></div>' +
      '<div class="lock-err" id="lk-err"></div>' +
      '<button class="btn primary lock-btn" id="lk-go">افتح البرنامج</button>' +
      '<p class="lock-help">كلمة السر بتتخزن مشفرة (هاش) على جهازك، ومفيش حد يقدر يقراها. بيانات خطتك مش بتتقفل بكلمة السر، فلو نسيتها مفيش يوم بيضيع.</p>' +
    '</div>',
    'أول مرة تفتح البرنامج. اعمل اسم وكلمة سر لنفسك.'
  ) + footer();
  const err = el.querySelector('#lk-err');
  const go = async () => {
    const username = el.querySelector('#lk-user').value.trim();
    const password = el.querySelector('#lk-pass').value;
    const again = el.querySelector('#lk-pass2').value;
    err.textContent = '';
    if (password !== again) { err.textContent = 'كلمتين السر مش زي بعض.'; return; }
    try {
      const r = await api.auth.setup({ username, password });
      showRecoveryCode(r.recoveryCode);
    } catch (e) { err.textContent = errText(e); }
  };
  el.querySelector('#lk-go').addEventListener('click', go);
  el.querySelectorAll('#lk-user,#lk-pass,#lk-pass2').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }));
  el.querySelector('#lk-user').focus();
}

function showRecoveryCode(code) {
  const el = mount();
  el.innerHTML = shell(
    '<div class="lock-body">' +
      '<div class="lock-note-strong">كود الاسترجاع</div>' +
      '<div class="recovery-code" id="rc-code">' + esc(code) + '</div>' +
      '<p class="lock-help">اكتب الكود ده في مكان آمن (ورقة أو مدير كلمات سر). لو نسيت كلمة السر، الكود ده بيرجعك للبرنامج من غير ما تلمس أي يوم من خطتك.</p>' +
      '<button class="btn" id="rc-copy">انسخ الكود</button>' +
      '<button class="btn primary lock-btn" id="rc-done">دخلني على البرنامج</button>' +
    '</div>',
    'الخطوة الأخيرة'
  ) + footer();
  el.querySelector('#rc-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(code); el.querySelector('#rc-copy').textContent = 'اتنسخ'; } catch (e) { /* clipboard can be refused */ }
  });
  el.querySelector('#rc-done').addEventListener('click', () => startApp());
}

function renderLock(info) {
  const el = mount();
  el.innerHTML = shell(
    '<div class="lock-body">' +
      '<div class="field"><label for="lk-user">اسم المستخدم</label><input class="input" id="lk-user" autocomplete="username" placeholder="اسم المستخدم"></div>' +
      '<div class="field"><label for="lk-pass">كلمة السر</label><input class="input" id="lk-pass" type="password" autocomplete="current-password" placeholder="كلمة السر"></div>' +
      '<div class="lock-err" id="lk-err"></div>' +
      '<button class="btn primary lock-btn" id="lk-go">افتح</button>' +
      '<button class="link-btn" id="lk-forgot">نسيت كلمة السر؟</button>' +
    '</div>',
    'البرنامج مقفول. ادخل اسمك وكلمة السر.'
  ) + footer();
  const err = el.querySelector('#lk-err');
  const go = async () => {
    err.textContent = '';
    try {
      await api.auth.unlock({ username: el.querySelector('#lk-user').value.trim(), password: el.querySelector('#lk-pass').value });
      startApp();
    } catch (e) { err.textContent = errText(e); }
  };
  el.querySelector('#lk-go').addEventListener('click', go);
  el.querySelectorAll('#lk-user,#lk-pass').forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }));
  el.querySelector('#lk-forgot').addEventListener('click', () => renderRecover());
  el.querySelector('#lk-pass').focus();
}

function renderRecover() {
  const el = mount();
  el.innerHTML = shell(
    '<div class="lock-body">' +
      '<div class="field"><label for="lk-code">كود الاسترجاع</label><input class="input mono" id="lk-code" placeholder="XXXX-XXXX-XXXX-XXXX" spellcheck="false"></div>' +
      '<div class="field"><label for="lk-pass">كلمة سر جديدة</label><input class="input" id="lk-pass" type="password" autocomplete="new-password" placeholder="٦ حروف أو أرقام على الأقل"></div>' +
      '<div class="field"><label for="lk-pass2">تأكيد كلمة السر</label><input class="input" id="lk-pass2" type="password" autocomplete="new-password"></div>' +
      '<div class="lock-err" id="lk-err"></div>' +
      '<button class="btn primary lock-btn" id="lk-go">رجّعني للبرنامج</button>' +
      '<button class="link-btn" id="lk-back">رجوع</button>' +
      '<p class="lock-help">لو الكود نفسه ضاع منك: اقفل البرنامج، وفي مجلد بياناته امسح ملف <span class="mono">auth.json</span> بس، وهيفتحلك شاشة كلمة سر جديدة. ملف خطتك <span class="mono">pathline.json</span> مش بيتلمس.</p>' +
    '</div>',
    'الاسترجاع بكود الاسترجاع اللي أخدته أول مرة'
  ) + footer();
  const err = el.querySelector('#lk-err');
  const go = async () => {
    err.textContent = '';
    const password = el.querySelector('#lk-pass').value;
    if (password !== el.querySelector('#lk-pass2').value) { err.textContent = 'كلمتين السر مش زي بعض.'; return; }
    try {
      await api.auth.recover({ code: el.querySelector('#lk-code').value, password });
      startApp();
    } catch (e) { err.textContent = errText(e); }
  };
  el.querySelector('#lk-go').addEventListener('click', go);
  el.querySelector('#lk-back').addEventListener('click', () => renderLock());
  el.querySelector('#lk-code').focus();
}
