'use strict';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TIMEOUT_MS = 75000;

function withTimeout() {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), TIMEOUT_MS);
  return { signal: c.signal, done: () => clearTimeout(t) };
}

function arabicError(status, body) {
  const text = String(body || '');
  if (status === 400 && /API key not valid/i.test(text)) return 'المفتاح غير صحيح — راجع المفتاح من Google AI Studio.';
  if (status === 400) return 'الطلب مرفوض من المزود (400).';
  if (status === 401 || status === 403) return 'المفتاح مرفوض أو غير مصرّح له (401/403).';
  if (status === 404) return 'الموديل غير موجود على المزود (404).';
  if (status === 429) return 'تجاوزت حد الاستخدام مؤقتًا (429) — جرّب بعد شوية.';
  if (status >= 500) return 'خدمة المزود مش متاحة دلوقتي (' + status + ').';
  return 'فشل الاتصال بالمزود (' + status + ').';
}

async function readJson(res) {
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) { /* keep raw */ }
  return { json, text };
}

// ---------- Gemini ----------
function pickGeminiModel(models) {
  const usable = (models || []).filter((m) => {
    const methods = m.supportedGenerationMethods || [];
    const name = String(m.name || '');
    if (!methods.includes('generateContent')) return false;
    if (/embedding|aqa|imagen|veo|tts|image|live|vision-only/i.test(name)) return false;
    return true;
  }).map((m) => String(m.name).replace(/^models\//, ''));
  const score = (n) => {
    let s = 0;
    if (/flash/i.test(n)) s += 100;
    if (/pro/i.test(n)) s += 40;
    if (/lite/i.test(n)) s += 10;
    if (/thinking|exp|preview/i.test(n)) s -= 15;
    const v = /(\d+)(?:\.(\d+))?/.exec(n);
    if (v) s += Math.min(30, Number(v[1]) * 3 + Number(v[2] || 0));
    return s;
  };
  usable.sort((a, b) => score(b) - score(a));
  return usable;
}

async function geminiListModels(key) {
  const t = withTimeout();
  try {
    const res = await fetch(GEMINI_BASE + '/models?pageSize=200&key=' + encodeURIComponent(key), { signal: t.signal });
    const { json, text } = await readJson(res);
    if (!res.ok) throw new Error(arabicError(res.status, text));
    const names = pickGeminiModel((json && json.models) || []);
    if (!names.length) throw new Error('المفتاح شغال لكن مفيش موديل نصي متاح عليه.');
    return names;
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بـ Gemini.');
    if (e instanceof TypeError) throw new Error('تعذر الاتصال بالإنترنت للوصول لـ Gemini.');
    throw e;
  } finally { t.done(); }
}

async function geminiGenerate(cfg, opts) {
  const key = cfg.key;
  const model = cfg.model || (await geminiListModels(key))[0];
  const body = {
    contents: (opts.messages || []).map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
    generationConfig: { temperature: opts.temperature == null ? 0.7 : opts.temperature, maxOutputTokens: opts.maxTokens || 2048 }
  };
  if (opts.system) body.systemInstruction = { parts: [{ text: opts.system }] };
  if (opts.json) body.generationConfig.responseMimeType = 'application/json';
  const t = withTimeout();
  try {
    const res = await fetch(GEMINI_BASE + '/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key), {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: t.signal
    });
    const { json, text } = await readJson(res);
    if (!res.ok) {
      const err = new Error(arabicError(res.status, text));
      err.status = res.status;
      throw err;
    }
    const cand = json && json.candidates && json.candidates[0];
    const parts = (cand && cand.content && cand.content.parts) || [];
    const out = parts.map((p) => p.text || '').join('').trim();
    if (!out) throw new Error('رد فاضي من Gemini — جرّب تاني.');
    return { text: out, model };
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بـ Gemini.');
    if (e instanceof TypeError) throw new Error('تعذر الاتصال بالإنترنت للوصول لـ Gemini.');
    throw e;
  } finally { t.done(); }
}

// ---------- OpenAI-compatible ----------
function normalizeBase(baseUrl) {
  let b = String(baseUrl || '').trim();
  if (!b) throw new Error('عنوان الـ API مطلوب');
  if (!/^https?:\/\//i.test(b)) b = 'https://' + b;
  return b.replace(/\/+$/, '');
}
function completionUrls(base) {
  if (/\/(chat\/completions)$/i.test(base)) return [base];
  if (/\/v\d+$/i.test(base)) return [base + '/chat/completions'];
  return [base + '/v1/chat/completions', base + '/chat/completions'];
}
function modelsUrls(base) {
  if (/\/v\d+$/i.test(base)) return [base + '/models'];
  return [base + '/v1/models', base + '/models'];
}

async function openaiVerify(cfg) {
  const base = normalizeBase(cfg.baseUrl);
  const t = withTimeout();
  try {
    let last = null;
    for (const url of modelsUrls(base)) {
      const res = await fetch(url, { headers: { authorization: 'Bearer ' + cfg.key }, signal: t.signal });
      const { json, text } = await readJson(res);
      if (res.ok) {
        const list = ((json && (json.data || json.models)) || []).map((m) => String(m.id || m.name || '')).filter(Boolean);
        return { ok: true, models: list };
      }
      last = arabicError(res.status, text);
      if (res.status !== 404) break;
    }
    throw new Error(last || 'تعذر التحقق من المزود.');
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بالمزود.');
    if (e instanceof TypeError) throw new Error('تعذر الاتصال بالمزود — راجع العنوان والإنترنت.');
    throw e;
  } finally { t.done(); }
}

function isReasoningModel(model) { return /gpt-oss|qwen3|deepseek-r|^o[134]/i.test(String(model || '')); }

async function openaiGenerate(cfg, opts) {
  const base = normalizeBase(cfg.baseUrl);
  if (!cfg.model) throw new Error('اسم الموديل مطلوب لهذا المزود');
  const messages = [];
  if (opts.system) messages.push({ role: 'system', content: opts.system });
  for (const m of opts.messages || []) messages.push({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content });
  const payload = { model: cfg.model, messages, temperature: opts.temperature == null ? 0.7 : opts.temperature, max_tokens: opts.maxTokens || 2048 };
  if (opts.json) payload.response_format = { type: 'json_object' };
  if (isReasoningModel(cfg.model)) payload.reasoning_effort = 'low';
  const urls = completionUrls(base);
  const t = withTimeout();
  try {
    let lastErr = null;
    for (const url of urls) {
      let res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.key },
        body: JSON.stringify(payload), signal: t.signal
      });
      let { json, text } = await readJson(res);
      if (!res.ok && res.status === 400 && (payload.response_format || payload.reasoning_effort)) {
        // some OpenAI-compatible servers reject these fields: drop them and retry once
        delete payload.response_format;
        delete payload.reasoning_effort;
        res = await fetch(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', authorization: 'Bearer ' + cfg.key },
          body: JSON.stringify(payload), signal: t.signal
        });
        const again = await readJson(res);
        json = again.json; text = again.text;
      }
      if (res.ok) {
        const choice = json && json.choices && json.choices[0];
        const out = String((choice && choice.message && choice.message.content) || '').trim();
        if (!out) throw new Error('رد فاضي من المزود — جرّب تاني.');
        return { text: out, model: cfg.model };
      }
      lastErr = arabicError(res.status, text);
      if (res.status !== 404) break;
    }
    throw new Error(lastErr || 'فشل الاتصال بالمزود.');
  } catch (e) {
    if (e.name === 'AbortError') throw new Error('انتهت مهلة الاتصال بالمزود.');
    if (e instanceof TypeError) throw new Error('تعذر الاتصال بالمزود — راجع العنوان والإنترنت.');
    throw e;
  } finally { t.done(); }
}

// ---------- dispatch ----------
function resolveProvider(settings, providerId) {
  const ai = (settings && settings.ai) || {};
  const id = providerId || ai.provider || 'gemini';
  const { decrypt } = require('./secrets');
  if (id === 'gemini') {
    const g = ai.gemini || {};
    return { kind: 'gemini', id: 'gemini', name: 'Gemini', key: decrypt(g.key), model: g.model || '', hasKey: !!g.key };
  }
  const custom = (ai.customs || []).find((c) => c.id === id);
  if (!custom) return { kind: 'openai', id, name: 'غير معروف', key: '', model: '', hasKey: false, missing: true };
  return { kind: 'openai', id, name: custom.name || 'مزود', key: decrypt(custom.key), model: custom.model || '', baseUrl: custom.baseUrl, hasKey: !!custom.key };
}

async function verify(settings, providerId) {
  const p = resolveProvider(settings, providerId);
  if (!p.hasKey) throw new Error('مفيش مفتاح محفوظ لهذا المزود.');
  if (p.kind === 'gemini') {
    const models = await geminiListModels(p.key);
    return { provider: p.id, models, model: p.model && models.includes(p.model) ? p.model : models[0] };
  }
  const r = await openaiVerify(p);
  return { provider: p.id, models: r.models, model: p.model || r.models[0] || '' };
}

// Gemini drives the suggestions whenever he has pasted a key; Groq is the fast
// fallback when Gemini is missing, rate limited or failing.
function providerOrder(settings, preferred) {
  const ai = (settings && settings.ai) || {};
  const ids = [];
  const geminiReady = !!(ai.gemini && ai.gemini.key);
  if (geminiReady) ids.push('gemini');
  const primary = preferred || ai.provider || 'groq-default';
  ids.push(primary);
  for (const c of ai.customs || []) if (c.key) ids.push(c.id);
  if (!geminiReady) ids.push('gemini');
  return Array.from(new Set(ids));
}

async function generate(settings, opts) {
  const order = providerOrder(settings, opts.providerId);
  const errors = [];
  for (const id of order) {
    const p = resolveProvider(settings, id);
    if (!p.hasKey) continue;
    try {
      const r = p.kind === 'gemini' ? await geminiGenerate(p, opts) : await openaiGenerate(p, opts);
      return Object.assign({}, r, { providerId: p.id, providerName: p.kind === 'gemini' ? 'Gemini' : (p.name || 'Groq') });
    } catch (e) {
      errors.push((p.kind === 'gemini' ? 'Gemini' : p.name) + ': ' + e.message);
    }
  }
  if (errors.length) throw new Error(errors[0]);
  throw new Error('مفيش مفتاح محفوظ — اربط مزود من الإعدادات.');
}

module.exports = { verify, generate, resolveProvider, providerOrder, geminiListModels, openaiVerify, normalizeBase, arabicError, isReasoningModel };
