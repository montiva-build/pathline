'use strict';
const fs = require('fs');
const path = require('path');
const { weekKeyOf, normalizeTime } = require('../shared/week');

const DEFAULT_PLATFORMS = [
  { id: 'youtube', name: 'يوتيوب', types: [
    { id: 'shorts', name: 'شورتس' },
    { id: 'long', name: 'فيديوهات طويلة' },
    { id: 'community', name: 'بوستات تفاعل' } ] },
  { id: 'facebook', name: 'فيسبوك', types: [
    { id: 'reels', name: 'ريلز' },
    { id: 'posts', name: 'بوستات' } ] },
  { id: 'instagram', name: 'إنستجرام', types: [
    { id: 'reels', name: 'ريلز' },
    { id: 'posts', name: 'بوستات' } ] },
  { id: 'tiktok', name: 'تيك توك', types: [
    { id: 'videos', name: 'فيديوهات' } ] }
];

const MONTAGE = ['none', 'progress', 'done'];

function uid(prefix) {
  return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function str(v, max) { return String(v == null ? '' : v).slice(0, max || 400).trim(); }

function cleanDay(input) {
  const d = input || {};
  const steps = d.steps || {};
  const materials = Array.isArray(d.materials)
    ? d.materials.map((m) => str(m, 60)).filter(Boolean).slice(0, 12)
    : String(d.materials || '').split(',').map((m) => str(m, 60)).filter(Boolean).slice(0, 12);
  const montage = MONTAGE.includes(d.montage) ? d.montage : 'none';
  let progress = Number(d.progress);
  if (!Number.isFinite(progress)) progress = montage === 'done' ? 100 : montage === 'progress' ? 40 : 0;
  progress = Math.max(0, Math.min(100, Math.round(progress)));
  return {
    topic: str(d.topic, 200),
    description: str(d.description, 1200),
    time: normalizeTime(d.time) || '20:30',
    duration: str(d.duration, 40),
    format: str(d.format, 20),
    montage,
    progress,
    published: !!d.published,
    steps: {
      script: !!steps.script,
      voice: !!steps.voice,
      montage: !!steps.montage,
      schedule: !!steps.schedule
    },
    materials,
    updatedAt: new Date().toISOString()
  };
}

class Store {
  constructor(file) {
    this.file = file;
    this.data = this.load();
  }

  defaults() {
    return {
      version: 1,
      platforms: JSON.parse(JSON.stringify(DEFAULT_PLATFORMS)),
      channels: [],
      plans: {},
      settings: {
        theme: 'dark',
        activePlatform: 'youtube',
        activeChannelId: null,
        activeTypeId: null,
        weekOffset: 0,
        onboardingDone: false,
        ai: {
          provider: 'groq-default',
          gemini: { key: null, model: '' },
          customs: [
            { id: 'groq-default', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'openai/gpt-oss-120b', key: null, verifiedAt: null },
            { id: 'cohere-default', name: 'Cohere', baseUrl: 'https://api.cohere.com/compatibility/v1', model: 'command-a-03-2025', key: null, verifiedAt: null }
          ]
        },
        api: { enabled: false, port: 47823, token: null },
        profile: { photo: null }
      }
    };
  }

  load() {
    let raw;
    try { raw = JSON.parse(fs.readFileSync(this.file, 'utf8')); }
    catch (e) { return this.defaults(); }
    return this.migrate(raw);
  }

  migrate(raw) {
    const d = this.defaults();
    if (!raw || typeof raw !== 'object') return d;
    const out = {
      version: 1,
      platforms: Array.isArray(raw.platforms) && raw.platforms.length ? raw.platforms : d.platforms,
      channels: Array.isArray(raw.channels) ? raw.channels : [],
      plans: raw.plans && typeof raw.plans === 'object' ? raw.plans : {},
      settings: Object.assign(d.settings, raw.settings || {})
    };
    out.settings.ai = Object.assign({ provider: 'gemini', gemini: { key: null, model: '' }, customs: [] }, raw.settings && raw.settings.ai || {});
    out.settings.api = Object.assign({ enabled: false, port: 47823, token: null }, raw.settings && raw.settings.api || {});
    out.settings.profile = Object.assign({ photo: null }, raw.settings && raw.settings.profile || {});
    out.platforms = out.platforms.map((p) => ({
      id: String(p.id || uid('p')),
      name: str(p.name, 40) || 'منصة',
      types: Array.isArray(p.types) && p.types.length ? p.types.map((t) => ({ id: String(t.id || uid('t')), name: str(t.name, 40) || 'نوع' })) : d.platforms[0].types
    }));
    out.channels = out.channels.filter((c) => c && c.id && c.platformId).map((c) => ({
      id: String(c.id), platformId: String(c.platformId), name: str(c.name, 60) || 'قناة',
      logo: c.logo ? String(c.logo) : null,
      niche: str(c.niche, 120), audience: str(c.audience, 160), tone: str(c.tone, 120),
      createdAt: c.createdAt || new Date().toISOString()
    }));
    return out;
  }

  save() {
    const tmp = this.file + '.tmp';
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  get settings() { return this.data.settings; }

  setSettings(patch) {
    const s = patch || {};
    if (s.theme === 'light' || s.theme === 'dark') this.data.settings.theme = s.theme;
    if (typeof s.activePlatform === 'string') this.data.settings.activePlatform = s.activePlatform;
    if ('activeChannelId' in s) this.data.settings.activeChannelId = s.activeChannelId || null;
    if ('activeTypeId' in s) this.data.settings.activeTypeId = s.activeTypeId || null;
    if (Number.isFinite(s.weekOffset)) this.data.settings.weekOffset = Math.max(-520, Math.min(520, Math.round(s.weekOffset)));
    if (typeof s.onboardingDone === 'boolean') this.data.settings.onboardingDone = s.onboardingDone;
    if (s.profile && typeof s.profile === 'object') {
      this.data.settings.profile = this.data.settings.profile || { photo: null };
      if ('photo' in s.profile) this.data.settings.profile.photo = s.profile.photo ? String(s.profile.photo) : null;
    }
    if (s.api && typeof s.api === 'object') {
      if (typeof s.api.enabled === 'boolean') this.data.settings.api.enabled = s.api.enabled;
      const port = Number(s.api.port);
      if (Number.isFinite(port) && port >= 1024 && port <= 65535) this.data.settings.api.port = Math.round(port);
    }
    this.save();
    return this.data.settings;
  }

  setAI(ai) {
    this.data.settings.ai = Object.assign(this.data.settings.ai || {}, ai || {});
    this.save();
    return this.data.settings.ai;
  }

  // ---- platforms & types ----
  platform(id) { return this.data.platforms.find((p) => p.id === id) || null; }

  setTypes(platformId, types) {
    const p = this.platform(platformId);
    if (!p) throw new Error('platform not found');
    const cleaned = (types || []).map((t) => ({ id: String(t.id || uid('t')), name: str(t.name, 40) })).filter((t) => t.name);
    if (!cleaned.length) throw new Error('نوع واحد على الأقل');
    const removed = p.types.filter((t) => !cleaned.some((c) => c.id === t.id)).map((t) => t.id);
    p.types = cleaned;
    // drop plans of removed types
    for (const chId of Object.keys(this.data.plans)) {
      for (const typeId of removed) if (this.data.plans[chId]) delete this.data.plans[chId][typeId];
    }
    this.save();
    return p;
  }

  addPlatform(name) {
    const n = str(name, 40);
    if (!n) throw new Error('اسم المنصة مطلوب');
    const p = { id: uid('plat'), name: n, types: [{ id: uid('t'), name: 'نوع جديد' }] };
    this.data.platforms.push(p);
    this.save();
    return p;
  }

  updatePlatform(id, patch) {
    const p = this.platform(id);
    if (!p) throw new Error('platform not found');
    if (patch && patch.name != null) { const n = str(patch.name, 40); if (!n) throw new Error('اسم المنصة مطلوب'); p.name = n; }
    this.save();
    return p;
  }

  deletePlatform(id) {
    if (this.data.platforms.length <= 1) throw new Error('لازم منصة واحدة على الأقل');
    const p = this.platform(id);
    if (!p) return false;
    const chIds = this.data.channels.filter((c) => c.platformId === id).map((c) => c.id);
    this.data.channels = this.data.channels.filter((c) => c.platformId !== id);
    for (const chId of chIds) delete this.data.plans[chId];
    this.data.platforms = this.data.platforms.filter((x) => x.id !== id);
    if (this.data.settings.activePlatform === id) {
      this.data.settings.activePlatform = this.data.platforms[0].id;
      this.data.settings.activeChannelId = null;
      this.data.settings.activeTypeId = null;
    }
    this.save();
    return true;
  }

  // ---- channels ----
  addChannel(platformId, name, logo) {
    if (!this.platform(platformId)) throw new Error('platform not found');
    const cleanName = str(name, 60);
    if (!cleanName) throw new Error('اسم القناة مطلوب');
    const ch = { id: uid('ch'), platformId, name: cleanName, logo: logo ? String(logo) : null, niche: '', audience: '', tone: '', createdAt: new Date().toISOString() };
    this.data.channels.push(ch);
    this.save();
    return ch;
  }

  updateChannel(id, patch) {
    const ch = this.data.channels.find((c) => c.id === id);
    if (!ch) throw new Error('channel not found');
    if (patch && patch.name != null) { const n = str(patch.name, 60); if (!n) throw new Error('اسم القناة مطلوب'); ch.name = n; }
    if (patch && 'logo' in patch) ch.logo = patch.logo ? String(patch.logo) : null;
    if (patch && 'niche' in patch) ch.niche = str(patch.niche, 120);
    if (patch && 'audience' in patch) ch.audience = str(patch.audience, 160);
    if (patch && 'tone' in patch) ch.tone = str(patch.tone, 120);
    this.save();
    return ch;
  }

  deleteChannel(id) {
    this.data.channels = this.data.channels.filter((c) => c.id !== id);
    delete this.data.plans[id];
    this.save();
    return true;
  }

  channelsOf(platformId) { return this.data.channels.filter((c) => c.platformId === platformId); }

  // ---- plans ----
  _week(channelId, typeId, weekKey) {
    if (!this.data.plans[channelId]) this.data.plans[channelId] = {};
    if (!this.data.plans[channelId][typeId]) this.data.plans[channelId][typeId] = {};
    if (!this.data.plans[channelId][typeId][weekKey]) this.data.plans[channelId][typeId][weekKey] = {};
    return this.data.plans[channelId][typeId][weekKey];
  }

  getWeek(channelId, typeId, weekKey) {
    const key = weekKey || weekKeyOf(new Date());
    const week = (this.data.plans[channelId] && this.data.plans[channelId][typeId] && this.data.plans[channelId][typeId][key]) || {};
    const out = [];
    for (let i = 0; i < 7; i++) out.push(week[String(i)] ? Object.assign({}, week[String(i)]) : null);
    return { weekKey: key, days: out };
  }

  setDay(channelId, typeId, weekKey, index, patch) {
    const i = Number(index);
    if (!(i >= 0 && i <= 6)) throw new Error('day index out of range');
    const week = this._week(channelId, typeId, weekKey);
    const current = week[String(i)] || null;
    const merged = cleanDay(Object.assign({}, current || {}, patch || {}));
    if (!merged.topic) { delete week[String(i)]; this.save(); return null; }
    week[String(i)] = merged;
    this.save();
    return merged;
  }

  deleteDay(channelId, typeId, weekKey, index) {
    const week = this._week(channelId, typeId, weekKey);
    delete week[String(index)];
    this.save();
    return true;
  }

  moveDay(channelId, typeId, weekKey, from, to) {
    const week = this._week(channelId, typeId, weekKey);
    const src = week[String(from)];
    if (!src) return false;
    const dst = week[String(to)] || null;
    week[String(to)] = Object.assign({}, src, { updatedAt: new Date().toISOString() });
    if (dst) week[String(from)] = dst; else delete week[String(from)];
    this.save();
    return true;
  }

  // ---- bulk ----
  exportPlan() {
    return { exportedAt: new Date().toISOString(), app: 'Pathline', version: 1, data: this.data };
  }

  importPlan(payload) {
    const data = payload && payload.data ? payload.data : payload;
    if (!data || !Array.isArray(data.channels) || !Array.isArray(data.platforms)) throw new Error('ملف غير صالح');
    const migrated = this.migrate(Object.assign({}, data, { settings: Object.assign({}, data.settings, { api: this.data.settings.api }) }));
    this.data = migrated;
    this.save();
    return true;
  }

  stats() {
    let days = 0, weeks = 0;
    for (const ch of Object.keys(this.data.plans)) {
      for (const t of Object.keys(this.data.plans[ch])) {
        for (const w of Object.keys(this.data.plans[ch][t])) {
          weeks++;
          days += Object.keys(this.data.plans[ch][t][w] || {}).length;
        }
      }
    }
    return { channels: this.data.channels.length, weeks, days };
  }
}

module.exports = { Store, cleanDay, DEFAULT_PLATFORMS, uid };
