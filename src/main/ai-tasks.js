'use strict';
const ai = require('./ai');

const SYSTEM_BASE = [
  'أنت استراتيجي محتوى مصري شغال مع صاحب قناة واحدة، وعارف جمهورها ونبرتها.',
  'كل فكرة لازم تكون محددة وقابلة للتنفيذ النهاردة، مش نصيحة عامة.',
  'اكتب بالعامية المصرية زي ما الناس بتتكلم، بلاش فصحى ولا حشو ولا مقدمات.',
  'الفكرة لازم تخص القناة والجمهور والنبرة اللي في السياق، وما تكررش أي موضوع موجود في الخطة ولا في الأسبوع اللي فات.',
  'قاعدة أمانة صارمة: الفكرة موضوع وخطاف وزاوية بس، وممنوع فيها أي محتوى ديني تفصيلي.',
  'ممنوع في العنوان أو الخطاف أو الوصف: اسم سورة، آية، نبي، صحابي، حديث، واقعة دينية، أو رقم آية، وممنوع تأليف أي تفصيلة دينية أو نسبة كلام لحد.',
  'خلي الفكرة عن حياة الناس: عادة، مشكلة، سؤال بيتكرر، موقف، أو درس أخلاقي. لو الفكرة ليها بعد ديني، اكتبها كسؤال أو زاوية عامة من غير أسماء ولا تفاصيل، وسيب التحقق الشرعي لصاحب القناة.',
  'لما يُطلب منك JSON، ارجع JSON صالح فقط بدون أي شرح أو علامات كود.'
].join(' ');

// The format decides the craft rule: a Shorts hook is not a long-form promise.
function formatRule(type) {
  const t = String(type || '');
  if (/شورت|short|ريل|reel|تيك/i.test(t)) return 'شورتس/ريلز: الخطاف في أول ٣ ثواني، فكرة واحدة بس، ٤٥–٦٠ ثانية.';
  if (/طويل|long/i.test(t)) return 'فيديو طويل: وعد واضح في أول ٢٠ ثانية ومكسب حقيقي في الآخر، ٦–١٢ دقيقة.';
  return 'بوست: سؤال يجاوب عليه الناس، أو موقف بيتكلموا فيه، من غير خطبة.';
}

function contextBlock(ctx) {
  const c = ctx || {};
  const lines = [];
  lines.push('المنصة: ' + (c.platform || 'غير محددة'));
  lines.push('القناة: ' + (c.channel || 'غير محددة'));
  if (c.channelNiche) lines.push('تخصص القناة: ' + c.channelNiche);
  if (c.channelAudience) lines.push('جمهور القناة: ' + c.channelAudience);
  if (c.channelTone) lines.push('نبرة القناة: ' + c.channelTone);
  lines.push('نوع المحتوى: ' + (c.type || 'غير محدد') + ' — ' + formatRule(c.type));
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
// Anything that reads like a religious attribution or a retold narration goes back
// to the model once; if it comes back again the idea is flagged for review instead
// of being handed over as if it were checked.
const RISK = /(القرآن|القرآن\s+الكريم|سورة|آية|آيات|حديث|قال\s+تعالى|قال\s+(النبي|الرسول|رسول\s+الله)|صلى\s+الله\s+عليه|روى|رواه|تفسير|جبريل|صحابي|الصحابة|نبي|النبي|الأنبياء|رسول|محمد|عيسى|موسى|إبراهيم|نوح|يوسف|يونس|سليمان|داود|آدم|يحيى|زكريا|أيوب|هود|صالح|لوط|شعيب|هارون|إلياس|اليسع|ذو\s+الکفل|الكفل)/;
function religionRisk(obj) {
  const text = [obj && obj.topic, obj && obj.hook, obj && obj.description, obj && obj.why].filter(Boolean).join(' ');
  return RISK.test(text);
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
  const channel = (ctx && ctx.channel) || 'القناة';
  const prompt = [
    'اقترح فكرة منشور واحدة ليوم ' + dayName + ' على ' + ((ctx && ctx.type) || 'محتوى') + ' لقناة "' + channel + '".',
    'الفكرة تكون من صميم القناة دي ومناسبة للجمهور اللي في السياق، وماشية على قاعدة الفورمة: ' + formatRule(ctx && ctx.type),
    'الخطاف (hook) اكتبه بالعامية المصرية، جملة واحدة، كأنها أول حاجة بتتقال على الكاميرا، وتخلي الناس تكمل.',
    'الوصف سطرين: الفكرة بتتناول إيه، وإيه اللي المشاهد هيطلع بيه.',
    'ممنوع أي اقتباس ديني أو حديث أو آية أو نسبة كلام للنبي أو القرآن. الفكرة موضوع وخطاف بس.',
    contextBlock(ctx),
    '',
    'المطلوب JSON بالشكل ده بالظبط:',
    '{"topic":"عنوان محدد جذاب من غير أي اسم أو مرجع ديني","hook":"أول جملة بالعامية المصرية","description":"سطرين شرح للفكرة","duration":"مثال 58 ثانية أو 8 دقائق","time":"موعد النشر المقترح 24 ساعة مثل 20:30","materials":["خامة أو محور","خامة تانية"],"why":"سطر واحد ليه الفكرة دي مناسبة للقناة دي","needsEvidence":false}'
  ].join('\n');
  const ask = async (extra) => {
    const r = await ai.generate(settings, {
      system: SYSTEM_BASE,
      messages: [{ role: 'user', content: prompt + (extra ? '\n\n' + extra : '') }],
      json: true, temperature: 0.85, maxTokens: 1600
    });
    return { r, o: parseJson(r.text) };
  };
  let { r, o } = await ask('');
  let review = false;
  for (let attempt = 0; attempt < 2 && religionRisk(o); attempt++) {
    ({ r, o } = await ask('الاقتراح اللي فات فيه إشارة دينية تفصيلية (اسم سورة أو آية أو نبي أو حديث أو واقعة). اعمله تاني: فكرة عن حياة الناس أو سؤال أو درس أخلاقي، من غير أي اسم أو تفصيلة دينية، ومن غير نسبة كلام لحد.'));
  }
  review = religionRisk(o);
  return {
    topic: cleanStr(o.topic, 200), hook: cleanStr(o.hook, 400), description: cleanStr(o.description, 800),
    why: cleanStr(o.why, 200), duration: cleanStr(o.duration, 40), time: normalizeTime(o.time),
    materials: cleanMaterials(o.materials), review, model: r.model, provider: r.providerName || ''
  };
}

async function suggestWeek(settings, ctx) {
  const prompt = [
    'اقترح خطة أسبوع كاملة (7 أيام) لمحتوى ' + (ctx.type || '') + ' على ' + (ctx.platform || '') + '.',
    'سيب الأيام اللي فيها مواضيع موجودة زي ما هي، واقترح بس للأيام الفاضية أو الضعيفة.',
    contextBlock(ctx),
    '',
    'كل يوم: موضوع محدد + خطاف بالعامية المصرية زي ما هيتقال على الكاميرا.',
    'ممنوع أي اقتباس ديني أو حديث أو آية أو نسبة كلام للنبي أو القرآن.',
    '',
    'المطلوب JSON:',
    '{"days":[{"day":1,"topic":"...","hook":"...","description":"...","duration":"...","time":"20:30","materials":["..."]}, ... 7 عناصر] }',
    'رقم اليوم من 1 (السبت) إلى 7 (الجمعة).'
  ].join('\n');
  const askWeek = async (extra) => {
    const rr = await ai.generate(settings, { system: SYSTEM_BASE, messages: [{ role: 'user', content: prompt + (extra ? '\n\n' + extra : '') }], json: true, temperature: 0.8, maxTokens: 4200 });
    return { rr, oo: parseJson(rr.text) };
  };
  let { rr: r, oo: o } = await askWeek('');
  if (Array.isArray(o.days) && o.days.some(religionRisk)) {
    ({ rr: r, oo: o } = await askWeek('الخطة اللي فاتت فيها إشارات دينية تفصيلية. اكتبها تاني كمواضيع حياة وأسئلة ودروس أخلاقية، من غير أي اسم سورة أو آية أو نبي أو حديث.'));
  }
  const days = (Array.isArray(o.days) ? o.days : []).map((d) => {
    const idx = Math.max(1, Math.min(7, Number(d.day) || 1)) - 1;
    return {
      index: idx, topic: cleanStr(d.topic, 200), hook: cleanStr(d.hook, 400), description: cleanStr(d.description, 800),
      duration: cleanStr(d.duration, 40), time: normalizeTime(d.time), materials: cleanMaterials(d.materials)
    };
  }).filter((d) => d.topic);
  if (!days.length) throw new Error('مفيش خطة واضحة في الرد — جرّب تاني.');
  return { days, model: r.model, provider: r.providerName || '' };
}

async function suggestTimes(settings, ctx) {
  const prompt = [
    'اقترح مواعيد نشر لأيام الأسبوع دي حسب نوع المحتوى والمنصة.',
    contextBlock(ctx),
    '',
    'المطلوب JSON: {"times":[{"day":1,"time":"20:30","reason":"سطر قصير"}]} لكل الأيام السبعة، والتوقيت 24 ساعة بتوقيت القاهرة.'
  ].join('\n');
  const r = await ai.generate(settings, { system: SYSTEM_BASE, messages: [{ role: 'user', content: prompt }], json: true, temperature: 0.4, maxTokens: 1600 });
  const o = parseJson(r.text);
  const times = (Array.isArray(o.times) ? o.times : []).map((t) => ({
    index: Math.max(0, Math.min(6, (Number(t.day) || 1) - 1)),
    time: normalizeTime(t.time),
    reason: cleanStr(t.reason, 120)
  })).filter((t) => t.time);
  if (!times.length) throw new Error('مفيش مواعيد واضحة في الرد — جرّب تاني.');
  return { times, model: r.model, provider: r.providerName || '' };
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
  const r = await ai.generate(settings, { system, messages: msgs, temperature: 0.75, maxTokens: 1600 });
  return { text: tidy(r.text), model: r.model, provider: r.providerName || '' };
}

module.exports = { suggestTopic, suggestWeek, suggestTimes, chat, parseJson, normalizeTime, religionRisk, SYSTEM_BASE };
