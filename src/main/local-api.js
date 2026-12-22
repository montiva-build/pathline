'use strict';
const http = require('http');
const { weekKeyOf } = require('../shared/week');

function json(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(payload) });
  res.end(payload);
}
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > (limit || 256 * 1024)) { reject(new Error('body too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (e) { reject(new Error('invalid json')); }
    });
    req.on('error', reject);
  });
}

class LocalApi {
  constructor(store, opts) {
    this.store = store;
    this.onChange = (opts && opts.onChange) || (() => {});
    this.server = null;
    this.port = null;
  }

  status() {
    const s = this.store.settings.api || {};
    return { enabled: !!s.enabled, running: !!(this.server && this.server.listening), port: this.port || s.port, token: s.token || null, baseUrl: 'http://127.0.0.1:' + (this.port || s.port) };
  }

  ensureToken() {
    const s = this.store.settings.api;
    if (!s.token) {
      s.token = require('crypto').randomBytes(24).toString('hex');
      this.store.save();
    }
    return s.token;
  }

  async start() {
    const cfg = this.store.settings.api;
    if (this.server) return this.status();
    const token = this.ensureToken();
    const server = http.createServer((req, res) => this.handle(req, res, token));
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(cfg.port, '127.0.0.1', () => resolve());
    });
    this.server = server;
    this.port = cfg.port;
    return this.status();
  }

  async stop() {
    if (!this.server) return this.status();
    await new Promise((resolve) => this.server.close(() => resolve()));
    this.server = null;
    this.port = null;
    return this.status();
  }

  async apply(enabled) {
    this.store.setSettings({ api: { enabled: !!enabled } });
    if (enabled) await this.start(); else await this.stop();
    return this.status();
  }

  handle(req, res, token) {
    const url = new URL(req.url, 'http://127.0.0.1');
    const auth = String(req.headers.authorization || '');
    const bearer = auth.toLowerCase().startsWith('bearer ') ? auth.slice(7).trim() : '';
    const given = bearer || String(req.headers['x-pathline-token'] || '');
    if (!given || given !== token) return json(res, 401, { error: 'unauthorized', message: 'توكن غير صحيح أو ناقص.' });
    if (req.method === 'GET' && url.pathname === '/api/health') {
      return json(res, 200, { ok: true, app: 'Pathline', version: require('../../package.json').version });
    }
    if (req.method === 'GET' && url.pathname === '/api/platforms') {
      return json(res, 200, { platforms: this.store.data.platforms });
    }
    if (req.method === 'GET' && url.pathname === '/api/channels') {
      const platformId = url.searchParams.get('platformId');
      const list = this.store.data.channels.filter((c) => !platformId || c.platformId === platformId);
      return json(res, 200, { channels: list });
    }
    if (req.method === 'GET' && url.pathname === '/api/week') {
      const channelId = url.searchParams.get('channelId');
      const typeId = url.searchParams.get('typeId');
      const weekKey = url.searchParams.get('week') || weekKeyOf(new Date());
      if (!channelId || !typeId) return json(res, 400, { error: 'channelId و typeId مطلوبين' });
      const week = this.store.getWeek(channelId, typeId, weekKey);
      return json(res, 200, Object.assign({ channelId, typeId }, week));
    }
    if (req.method === 'GET' && url.pathname === '/api/day') {
      const { channelId, typeId, week, day } = Object.fromEntries(url.searchParams);
      if (!channelId || !typeId || day == null) return json(res, 400, { error: 'channelId و typeId و day مطلوبين' });
      const w = this.store.getWeek(channelId, typeId, week || weekKeyOf(new Date()));
      return json(res, 200, { day: w.days[Number(day)] || null });
    }
    if ((req.method === 'PATCH' || req.method === 'POST') && url.pathname === '/api/day') {
      return readBody(req).then((body) => {
        const { channelId, typeId, week, day, fields } = body || {};
        if (!channelId || !typeId || day == null) return json(res, 400, { error: 'channelId و typeId و day مطلوبين' });
        const saved = this.store.setDay(channelId, typeId, week || weekKeyOf(new Date()), Number(day), fields || body.fields || {});
        this.onChange();
        return json(res, 200, { day: saved });
      }).catch((e) => json(res, 400, { error: e.message }));
    }
    if (req.method === 'DELETE' && url.pathname === '/api/day') {
      const { channelId, typeId, week, day } = Object.fromEntries(url.searchParams);
      if (!channelId || !typeId || day == null) return json(res, 400, { error: 'channelId و typeId و day مطلوبين' });
      this.store.deleteDay(channelId, typeId, week || weekKeyOf(new Date()), Number(day));
      this.onChange();
      return json(res, 200, { ok: true });
    }
    return json(res, 404, { error: 'not found', endpoints: ['/api/health', '/api/platforms', '/api/channels', '/api/week', '/api/day'] });
  }
}

module.exports = { LocalApi };
