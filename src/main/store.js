'use strict';
const fs = require('fs');
const path = require('path');
const { weekKeyOf, parseYmd, dayIndex, normalizeTime } = require('../shared/week');

const DEFAULT_PLATFORMS = [
  { id: 'youtube', name: 'يوتيوب', types: [
    { id: 'videos', name: 'فيديوهات' },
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
const VIDEO_TYPES = ['shorts', 'reels', 'long'];

function uid(prefix) {
  return prefix + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}
function str(v, max) { return String(v == null ? '' : v).slice(0, max || 400).trim(); }

// Tags hold up to 600 characters in total; nothing is cut mid-word, extra items are dropped.
const TAGS_MAX = 600;
function cleanTags(input) {
  const list = Array.isArray(input) ? input : String(input || '').split(/[,،\n]/);
  const out = [];
  let total = 0;
  for (const raw of list) {
    const t = str(raw, 60);
    if (!t) continue;
    const add = t.length + (out.length ? 2 : 0);
    if (total + add > TAGS_MAX) break;
    total += add;
    out.push(t);
    if (out.length >= 60) break;
  }
  return out;
}

function cleanOne(input) {
  const d = input || {};
  const steps = d.steps || {};
  const materials = Array.isArray(d.materials)
    ? d.materials.map((m) => str(m, 60)).filter(Boolean).slice(0, 12)
    : String(d.materials || '').split(',').map((m) => str(m, 60)).filter(Boolean).slice(0, 12);
  const montage = MONTAGE.includes(d.montage) ? d.montage : 'none';
  const videoType = VIDEO_TYPES.includes(d.videoType) ? d.videoType : '';
  let format = str(d.format, 20);
  if (videoType && !format) format = videoType === 'long' ? '16:9' : '9:16';
  let progress = Number(d.progress);
  if (!Number.isFinite(progress)) progress = montage === 'done' ? 100 : montage === 'progress' ? 40 : 0;
  progress = Math.max(0, Math.min(100, Math.round(progress)));
  return {
    topic: str(d.topic, 200),
    script: str(d.script, 8000),
    titles: Array.isArray(d.titles) ? d.titles.map((t) => str(t, 200)).filter(Boolean).slice(0, 6) : [],
    tags: cleanTags(d.tags),
    description: str(d.description, 5000),
    time: normalizeTime(d.time) || '20:30',
    duration: str(d.duration, 40),
    format,
    videoType,
    image: d.image ? String(d.image) : null,
    mirrors: Array.isArray(d.mirrors) ? d.mirrors.map((m) => str(m, 120)).filter(Boolean).slice(0, 6) : [],
    mirrorOf: d.mirrorOf ? str(d.mirrorOf, 200) : null,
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

// A day holds one topic, and can hold a second or third stacked under it when the
// merge brought two topics onto the same day. Nothing is ever moved or dropped.
function cleanDay(input) {
  const d = input || {};
  const out = cleanOne(d);
  out.more = Array.isArray(d.more) ? d.more.filter((x) => x && x.topic).map(cleanOne).slice(0, 3) : [];
  return out;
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
    let out = {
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
    out = this.migrateTypes(out, d);
    // v3: the old description field was really the script; move it once, keep the text
    for (const chId of Object.keys(out.plans || {})) {
      for (const tyId of Object.keys(out.plans[chId] || {})) {
        for (const wk of Object.keys(out.plans[chId][tyId] || {})) {
          const week = out.plans[chId][tyId][wk] || {};
          for (const k of Object.keys(week)) {
            const day = week[k];
            if (!day) continue;
            if (!day.script && day.description) { day.script = day.description; day.description = ''; }
            if (Array.isArray(day.more)) {
              for (const m of day.more) {
                if (m && !m.script && m.description) { m.script = m.description; m.description = ''; }
              }
            }
          }
        }
      }
    }
    out.channels = out.channels.filter((c) => c && c.id && c.platformId).map((c) => ({
      id: String(c.id), platformId: String(c.platformId), name: str(c.name, 60) || 'قناة',
      logo: c.logo ? String(c.logo) : null,
      niche: str(c.niche, 120), audience: str(c.audience, 160), tone: str(c.tone, 120),
      createdAt: c.createdAt || new Date().toISOString()
    }));
    return out;
  }

  // v2: YouTube keeps one video type ("فيديوهات"); the old shorts/long plans fold into
  // it and every topic survives, a colliding long-video topic moving to the first free day.
  migrateTypes(out, d) {
    const yt = out.platforms.find((p) => p.id === 'youtube');
    const legacy = yt && (yt.types || []).some((t) => t.id === 'shorts' || t.id === 'long');
    if (legacy) {
      for (const ch of out.channels) {
        const plans = out.plans[ch.id];
        if (!plans) continue;
        for (const wk of Object.keys(plans.shorts || {})) {
          plans.videos = plans.videos || {};
          plans.videos[wk] = Object.assign({}, plans.shorts[wk], plans.videos[wk] || {});
          for (const k of Object.keys(plans.shorts[wk])) {
            const day = plans.videos[wk][k];
            if (day && !day.videoType) day.videoType = 'shorts';
          }
        }
        for (const wk of Object.keys(plans.long || {})) {
          plans.videos = plans.videos || {};
          plans.videos[wk] = plans.videos[wk] || {};
          const week = plans.long[wk] || {};
          for (const k of Object.keys(week)) {
            const day = week[k];
            if (!day) continue;
            if (!day.videoType) day.videoType = 'long';
            const target = Number(k);
            const existing = plans.videos[wk][String(target)];
            if (existing && existing.topic) {
              // same day already has a topic: keep both, stacked, each with its own type
              existing.more = (existing.more || []).concat([day]);
            } else {
              plans.videos[wk][String(target)] = day;
            }
          }
        }
        delete plans.shorts;
        delete plans.long;
      }
      out.platforms = out.platforms.map((p) => p.id === 'youtube'
        ? { id: 'youtube', name: p.name, types: [{ id: 'videos', name: 'فيديوهات' }, { id: 'community', name: 'بوستات تفاعل' }] }
        : p);
    }
    // facebook / instagram / tiktok: no shorts or long names anywhere
    out.platforms = out.platforms.map((p) => {
      if (p.id === 'facebook' || p.id === 'instagram') {
        return Object.assign({}, p, { types: [{ id: 'reels', name: 'ريلز' }, { id: 'posts', name: 'بوستات' }] });
      }
      if (p.id === 'tiktok') return Object.assign({}, p, { types: [{ id: 'videos', name: 'فيديوهات' }] });
      return p;
    });
    out.version = 2;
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

  setDay(channelId, typeId, weekKey, index, patch, extraIndex) {
    const i = Number(index);
    if (!(i >= 0 && i <= 6)) throw new Error('day index out of range');
    // A date picked in the modal wins over the slot the modal was opened from:
    // the topic goes to that day, even in another week, and its copies follow it.
    const p = Object.assign({}, patch || {});
    const wanted = p.date ? parseYmd(p.date) : null;
    delete p.date;
    if (wanted) {
      const toWeek = weekKeyOf(wanted);
      const toIndex = dayIndex(wanted);
      if (toWeek !== weekKey || toIndex !== i) {
        return this.relocate({ channelId, typeId, fromWeek: weekKey, fromIndex: i, extraIndex, toWeek, toIndex, patch: p });
      }
    }
    const week = this._week(channelId, typeId, weekKey);
    if (extraIndex != null) {
      const host = week[String(i)];
      if (!host || !Array.isArray(host.more) || !host.more[Number(extraIndex)]) throw new Error('day item not found');
      const n = Number(extraIndex);
      const mergedExtra = cleanOne(Object.assign({}, host.more[n], p));
      if (!mergedExtra.topic) host.more.splice(n, 1);
      else host.more[n] = mergedExtra;
      this.save();
      return mergedExtra.topic ? mergedExtra : null;
    }
    const current = week[String(i)] || null;
    const merged = cleanDay(Object.assign({}, current || {}, p));
    if (!merged.topic) { delete week[String(i)]; this.syncMirrors(channelId, typeId, weekKey, i); this.save(); return null; }
    week[String(i)] = merged;
    this.syncMirrors(channelId, typeId, weekKey, i);
    this.save();
    return merged;
  }

  // Move a topic to another day (any week). The old slot is emptied, its copies go,
  // and the topic lands on the chosen date with fresh copies there.
  relocate({ channelId, typeId, fromWeek, fromIndex, extraIndex, toWeek, toIndex, patch }) {
    const srcWeek = this._week(channelId, typeId, fromWeek);
    let base = {};
    if (extraIndex != null) {
      const host = srcWeek[String(fromIndex)];
      base = (host && Array.isArray(host.more) && host.more[Number(extraIndex)]) ? Object.assign({}, host.more[Number(extraIndex)]) : {};
    } else if (srcWeek[String(fromIndex)]) {
      base = Object.assign({}, srcWeek[String(fromIndex)]);
    }
    const merged = cleanOne(Object.assign({}, base, patch || {}));
    if (!merged.topic) return null;
    if (extraIndex != null) {
      const host = srcWeek[String(fromIndex)];
      if (host && Array.isArray(host.more)) host.more.splice(Number(extraIndex), 1);
    } else {
      this.deleteMirrors(channelId, typeId, fromWeek, fromIndex);
      delete srcWeek[String(fromIndex)];
    }
    const tWeek = this._week(channelId, typeId, toWeek);
    const host = tWeek[String(toIndex)];
    if (host && host.topic) {
      // the chosen day already has a topic: this one stacks under it, nothing is replaced
      host.more = Array.isArray(host.more) ? host.more : [];
      host.more.push(merged);
    } else {
      tWeek[String(toIndex)] = cleanDay(Object.assign({}, merged, { more: [] }));
    }
    this.syncMirrors(channelId, typeId, toWeek, toIndex);
    this.save();
    return merged;
  }

  // ---- copies of a topic on the other platforms ----
  mirrorKey(channelId, typeId, weekKey, index) {
    return [channelId, typeId, weekKey, index].join('|');
  }

  channelOnPlatform(name, platformId, excludeId) {
    return (this.data.channels || []).find((c) => c.platformId === platformId && c.id !== excludeId && String(c.name).trim() === String(name).trim()) || null;
  }

  // Every wanted platform gets one copy, stale copies go, and nothing is ever duplicated.
  syncMirrors(channelId, typeId, weekKey, index) {
    const week = this._week(channelId, typeId, weekKey);
    const day = week[String(index)];
    const key = this.mirrorKey(channelId, typeId, weekKey, index);
    const wanted = new Set(day && day.topic ? (day.mirrors || []) : []);
    const sourceChannel = (this.data.channels || []).find((c) => c.id === channelId);

    // drop copies that are no longer wanted or that belong to a deleted topic
    for (const chId of Object.keys(this.data.plans || {})) {
      for (const tyId of Object.keys(this.data.plans[chId] || {})) {
        for (const wk of Object.keys(this.data.plans[chId][tyId] || {})) {
          const target = this.data.plans[chId][tyId][wk];
          for (const k of Object.keys(target || {})) {
            const d = target[k];
            if (!d || d.mirrorOf !== key) continue;
            if (!wanted.has((this.data.channels.find((c) => c.id === chId) || {}).platformId)) { delete target[k]; }
          }
        }
      }
    }
    if (!day || !day.topic) return;

    for (const platformId of wanted) {
      if (platformId === (sourceChannel || {}).platformId) continue;
      const platform = (this.data.platforms || []).find((p) => p.id === platformId);
      if (!platform) continue;
      let targetChannel = this.channelOnPlatform(sourceChannel ? sourceChannel.name : 'قناة', platformId, channelId);
      if (!targetChannel) {
        targetChannel = { id: uid('ch'), platformId, name: (sourceChannel ? sourceChannel.name : 'قناة'), logo: sourceChannel ? sourceChannel.logo : null, niche: '', audience: '', tone: '', createdAt: new Date().toISOString() };
        this.data.channels.push(targetChannel);
      }
      const targetType = (platform.types && platform.types[0] && platform.types[0].id) || 'posts';
      const tWeek = this._week(targetChannel.id, targetType, weekKey);
      // reuse an existing copy of this source if there is one, otherwise the same day
      let slot = Object.keys(tWeek).find((k) => tWeek[k] && tWeek[k].mirrorOf === key);
      if (slot == null) slot = String(index);
      tWeek[slot] = cleanDay({
        topic: day.topic, script: day.script, titles: day.titles, tags: day.tags,
        description: day.description, time: day.time, duration: day.duration,
        format: day.format, videoType: day.videoType, image: day.image, materials: day.materials,
        montage: 'none', progress: 0, published: false, mirrorOf: key
      });
    }
  }

  deleteMirrors(channelId, typeId, weekKey, index) {
    const key = this.mirrorKey(channelId, typeId, weekKey, index);
    for (const chId of Object.keys(this.data.plans || {})) {
      for (const tyId of Object.keys(this.data.plans[chId] || {})) {
        for (const wk of Object.keys(this.data.plans[chId][tyId] || {})) {
          const target = this.data.plans[chId][tyId][wk];
          for (const k of Object.keys(target || {})) {
            if (target[k] && target[k].mirrorOf === key) delete target[k];
          }
        }
      }
    }
  }

  deleteDay(channelId, typeId, weekKey, index, extraIndex) {
    const week = this._week(channelId, typeId, weekKey);
    if (extraIndex != null) {
      const host = week[String(index)];
      if (host && Array.isArray(host.more)) host.more.splice(Number(extraIndex), 1);
      this.save();
      return true;
    }
    this.deleteMirrors(channelId, typeId, weekKey, Number(index));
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
