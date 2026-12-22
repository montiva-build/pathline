'use strict';
const ai = require('./ai');

const SYSTEM_BASE = [
  'أنت مساعد تخطيط محتوى عربي لقناة/قنوات على يوتيوب وفيسبوك وإنستجرام وتيك توك.',
  'الجمهور عربي، والمواضيع لازم تكون محددة وقابلة للتنفيذ مش عامة.',
  'اكتب بالعربية الفصحى المبسطة، وبلاش حشو أو مقدمات.',
  'لما يُطلب منك JSON، ارجع JSON صالح فقط بدون أي شرح أو علامات كود.'
].join(' ');

function contextBlock(ctx) {
  const c = ctx || {};
  const lines = [];
  lines.push('المنصة: ' + (c.platform || 'غير محددة'));
  lines.push('القناة: ' + (c.channel || 'غير محددة'));
  lines.push('نوع المحتوى: ' + (c.type || 'غير محدد'));
  lines.push('الأسبوع: ' + (c.weekLabel || ''));
  if (Array.isArray(c.days)) {
    lines.push('أيام الأسبوع الحالي:');
    for (const d of c.days) {
      const state = d.topic ? (d.montage === 'done' ? 'خلص مونتاج' : d.montage === 'progress' ? 'تحت المونتاج' : 'لسه مبدأش') : 'فاضي';
      lines.push('- يوم ' + (d.index + 1) + ' (' + d.name + '): ' + (d.topic ? 'الموضوع "' + d.topic + '"' : 'مفيش موضوع') + '، الساعة ' + (d.time || 'غير محددة') + '، ' + state);
    }
  }
  if (Array.isArray(c.previous) && c.previous.length) {
    lines.push('مواضيع الأسبوع اللي فات (ما تكررهاش): ' + c.previous.slice(0, 14).join(' | '));
  }
  return lines.join('\n');
}

function tidy(text) {
  return String(text == null ? '' : text)
    .replace(/\\n/g, '\n')
    .replace(/\\t/g, ' ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|\s)\*(\S[^*]*?)\*(?=\s|$)/g, '$1$2')
    .replace(/^#{1,4}\s*/gm, '')
    .replace(/^\s*[-–—]\s+/gm, '• ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseJson(text) {
  let t = String(text || '').trim();
  t = t.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  try { return JSON.parse(t); } catch (e) { throw new Error('الرد مش JSON مفهوم — جرّب تاني.'); }
}
function cleanStr(v, max) { return tidy(String(v == null ? '' : v)).replace(/\s+/g, ' ').trim().slice(0, max || 300); }
function cleanMaterials(v) {
  if (Array.isArray(v)) return v.map((x) => cleanStr(x, 60)).filter(Boolean).slice(0, 8);
  return String(v || '').split(/[,،]/).map((x) => cleanStr(x, 60)).filter(Boolean).slice(0, 8);
}
function normalizeTime(v) {
  const m = /^(\d{1,2})[:.](\d{2})\s*(ص|م|am|pm)?$/i.exec(cleanStr(v, 12));
  if (!m) return '';
  let h = Number(m[1]); const mm = Number(m[2]);
  const suffix = (m[3] || '').toLowerCase();
  if ((suffix === 'م' || suffix === 'pm') && h < 12) h += 12;
  if ((suffix === 'ص' || suffix === 'am') && h === 12) h = 0;
  if (h > 23 || mm > 59) return '';
  return String(h).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}

async function suggestTopic(settings, ctx) {
  const dayName = ctx && ctx.targetDayName ? ctx.targetDayName : 'اليوم الفاضي';
  const prompt = [
    'اقترح موضوع واحد لمنشور على ' + (ctx.type || 'محتوى') + ' في ' + dayName + '.',
    contextBlock(ctx),
    '',
    'المطلوب JSON بالشكل ده بالظبط:',
    '{"topic":"عنوان محدد جذاب","description":"سطرين شرح للفكرة","duration":"مثال 58 ثانية أو 8 دقائق","time":"موعد النشر المقترح 24 ساعة مثل 20:30","materials":["خامة أو محور","خامة تانية"]}'
  ].join('\n');
  const r = await ai.generate(settings, { system: SYSTEM_BASE, messages: [{ role: 'user', content: prompt }], json: true, temperature: 0.9, maxTokens: 900 });
  const o = parseJson(r.text);
  return {
    topic: cleanStr(o.topic, 200), description: cleanStr(o.description, 800),
    duration: cleanStr(o.duration, 40), time: normalizeTime(o.time), materials: cleanMaterials(o.materials), model: r.model
  };
}

async function suggestWeek(settings, ctx) {
  const prompt = [
    'اقترح خطة أسبوع كاملة (7 أيام) لمحتوى ' + (ctx.type || '') + ' على ' + (ctx.platform || '') + '.',
    'سيب الأيام اللي فيها مواضيع موجودة زي ما هي، واقترح بس للأيام الفاضية أو الضعيفة.',
    contextBlock(ctx),
    '',
    'المطلوب JSON:',
    '{"days":[{"day":1,"topic":"...","description":"...","duration":"...","time":"20:30","materials":["..."]}, ... 7 عناصر] }',
    'رقم اليوم من 1 (السبت) إلى 7 (الجمعة).'
  ].join('\n');
  const r = await ai.generate(settings, { system: SYSTEM_BASE, messages: [{ role: 'user', content: prompt }], json: true, temperature: 0.85, maxTokens: 2600 });
  const o = parseJson(r.text);
  const days = (Array.isArray(o.days) ? o.days : []).map((d) => {
    const idx = Math.max(1, Math.min(7, Number(d.day) || 1)) - 1;
    return {
      index: idx, topic: cleanStr(d.topic, 200), description: cleanStr(d.description, 800),
      duration: cleanStr(d.duration, 40), time: normalizeTime(d.time), materials: cleanMaterials(d.materials)
    };
  }).filter((d) => d.topic);
  if (!days.length) throw new Error('مفيش خطة واضحة في الرد — جرّب تاني.');
  return { days, model: r.model };
}

async function suggestTimes(settings, ctx) {
  const prompt = [
    'اقترح مواعيد نشر لأيام الأسبوع دي حسب نوع المحتوى والمنصة.',
    contextBlock(ctx),
    '',
    'المطلوب JSON: {"times":[{"day":1,"time":"20:30","reason":"سطر قصير"}]} لكل الأيام السبعة، والتوقيت 24 ساعة بتوقيت القاهرة.'
  ].join('\n');
  const r = await ai.generate(settings, { system: SYSTEM_BASE, messages: [{ role: 'user', content: prompt }], json: true, temperature: 0.4, maxTokens: 1200 });
  const o = parseJson(r.text);
  const times = (Array.isArray(o.times) ? o.times : []).map((t) => ({
    index: Math.max(0, Math.min(6, (Number(t.day) || 1) - 1)),
    time: normalizeTime(t.time),
    reason: cleanStr(t.reason, 120)
  })).filter((t) => t.time);
  if (!times.length) throw new Error('مفيش مواعيد واضحة في الرد — جرّب تاني.');
  return { times, model: r.model };
}

async function chat(settings, ctx, history) {
  const msgs = (Array.isArray(history) ? history : []).slice(-12).map((m) => ({
    role: m.role === 'assistant' ? 'assistant' : 'user',
    content: String(m.content || '').slice(0, 4000)
  }));
  const system = [
    SYSTEM_BASE,
    'أنت مساعد جوه تطبيق تخطيط محتوى اسمه Pathline. ساعد صاحب القناة في الأفكار والجدولة وتنظيم الأسبوع.',
    'ردودك قصيرة ومباشرة (٣–٦ أسطر) إلا لو طلب تفصيل. متكتبش مقدمات ولا اعتذارات.',
    '',
    'سياق الخطة الحالية:',
    contextBlock(ctx)
  ].join('\n');
  const r = await ai.generate(settings, { system, messages: msgs, temperature: 0.8, maxTokens: 1400 });
  return { text: tidy(r.text), model: r.model };
}

module.exports = { suggestTopic, suggestWeek, suggestTimes, chat, parseJson, normalizeTime };
