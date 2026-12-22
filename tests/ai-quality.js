// The assistant: which provider answers, and does the idea come back usable and safe.
const { encrypt } = require('../src/main/secrets');
const tasks = require('../src/main/ai-tasks');
const { DEFAULT_PROVIDERS } = require('../src/main/defaults');
const fs = require('fs');

const keys = JSON.parse(fs.readFileSync(process.env.PATHLINE_KEYS || '/tmp/pathline/.keys.json', 'utf8'));
const results = [];
const check = (n, c, e) => { results.push({ n, ok: !!c }); console.log((c ? 'PASS ' : 'FAIL ') + n + (e ? ' — ' + String(e).slice(0, 200) : '')); };

const baseCustoms = DEFAULT_PROVIDERS.map((p) => ({ id: p.id, name: p.name, baseUrl: p.baseUrl, model: p.model, key: encrypt(p.key) }));
const ctx = {
  platform: 'يوتيوب', channel: 'طريق الإسلام',
  channelNiche: 'قصص القرآن والرقائق', channelAudience: 'شباب ٢٠–٣٥ مهتم بالدين', channelTone: 'عامية مصرية هادية، من غير خطبة',
  type: 'شورتس', weekLabel: '19 – 25 ديسمبر 2026', targetDayName: 'الخميس 24 ديسمبر 2026',
  days: [{ index: 0, name: 'السبت', topic: 'أصحاب الغار', time: '20:30', montage: 'done' }],
  previous: ['تأخير الدعاء', 'الرزق والتوكل']
};

(async () => {
  // 1. Groq answers when there is no Gemini key
  const groqOnly = { ai: { provider: 'groq-default', gemini: { key: null, model: '' }, customs: baseCustoms } };
  const r1 = await tasks.suggestTopic(groqOnly, ctx);
  check('a suggestion comes back', !!r1.topic, r1.topic);
  check('it carries a written hook', !!r1.hook && r1.hook.length > 10, r1.hook);
  check('it says why it fits the channel', !!r1.why, r1.why);
  check('it names the model that answered', /gpt-oss-120b/.test(r1.model) && /Groq/.test(r1.provider), r1.provider + ' / ' + r1.model);
  check('no religious attribution in the idea', !tasks.religionRisk(r1), r1.topic + ' | ' + r1.hook);
  console.log('   sample:', JSON.stringify({ topic: r1.topic, hook: r1.hook, why: r1.why }));

  // 2. A Gemini key that does not work must not break the suggestion: Groq answers
  const badGemini = { ai: { provider: 'groq-default', gemini: { key: encrypt('AIza-not-a-real-key-000'), model: '' }, customs: baseCustoms } };
  const r2 = await tasks.suggestTopic(badGemini, ctx);
  check('a broken Gemini key falls back to Groq', !!r2.topic && /Groq/.test(r2.provider), r2.provider + ' / ' + r2.model);

  // 3. The guard itself: a fabricated narration is recognised
  check('fabricated narration is flagged',
    tasks.religionRisk({ topic: 'قصة سيلوم في القرآن', hook: 'إيه السر اللي خلى سيلوم يختفي؟' }) === true);
  check('an ordinary life idea is not flagged',
    tasks.religionRisk({ topic: 'إزاي تنظم يومك', hook: 'صباحك بيتبدأ إزاي؟' }) === false);
  check('a hadith quote is flagged',
    tasks.religionRisk({ topic: 'حديث عن النية', hook: 'قال النبي صلى الله عليه وسلم' }) === true);

  // 4. The system prompt carries the honesty rule
  check('system prompt forbids religious narration', /ممنوع/.test(tasks.SYSTEM_BASE) && /نبي/.test(tasks.SYSTEM_BASE));

  const failed = results.filter((r) => !r.ok).length;
  console.log('SUMMARY ' + (results.length - failed) + '/' + results.length + ' passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('CRASH', e.message); process.exit(2); });
