'use strict';
const { app, BrowserWindow, ipcMain, dialog, nativeImage, protocol, net, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const { Store } = require('./store');
const { Auth } = require('./auth');
const { LocalApi } = require('./local-api');
const ai = require('./ai');
const aiTasks = require('./ai-tasks');
const { encrypt, decrypt, mask } = require('./secrets');
const { DEFAULT_PROVIDERS } = require('./defaults');

let win = null;
let store = null;
let localApi = null;
let auth = null;
let unlocked = false;

protocol.registerSchemesAsPrivileged([{ scheme: 'plogo', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function dataDir() { return app.getPath('userData'); }
function authPath() { return path.join(dataDir(), 'auth.json'); }
function profileDir() { return path.join(dataDir(), 'profile'); }
function postsDir() { return path.join(dataDir(), 'posts'); }
function logosDir() { return path.join(dataDir(), 'logos'); }
function storePath() { return path.join(dataDir(), 'pathline.json'); }

function broadcast() {
  if (win && !win.isDestroyed()) win.webContents.send('data:changed');
}

function aiStatus() {
  const s = store.settings.ai || { provider: 'gemini', gemini: {}, customs: [] };
  const list = [];
  const g = s.gemini || {};
  list.push({ id: 'gemini', kind: 'gemini', name: 'Gemini', hasKey: !!g.key, model: g.model || '', keyMask: g.key ? mask(decrypt(g.key)) : '', verifiedAt: g.verifiedAt || null });
  for (const c of s.customs || []) {
    list.push({ id: c.id, kind: 'openai', name: c.name || 'مزود', hasKey: !!c.key, model: c.model || '', baseUrl: c.baseUrl || '', keyMask: c.key ? mask(decrypt(c.key)) : '', verifiedAt: c.verifiedAt || null });
  }
  // Gemini drives the suggestions whenever he has pasted his own key; Groq is the fallback.
  const geminiReady = !!g.key;
  const wanted = geminiReady ? 'gemini' : (s.provider || 'groq-default');
  const active = list.find((p) => p.id === wanted) || list.find((p) => p.hasKey) || list[0];
  return { provider: wanted, active, providers: list, geminiReady, connected: !!(active && active.hasKey) };
}

function publicState() {
  const d = store.data;
  return {
    platforms: d.platforms,
    channels: d.channels,
    plans: d.plans,
    settings: Object.assign({}, d.settings, { ai: undefined }),
    profile: { photo: (d.settings.profile && d.settings.profile.photo) || null, username: auth ? auth.username() : '' },
    ai: aiStatus(),
    api: localApi ? localApi.status() : { enabled: false, running: false },
    info: { version: app.getVersion(), dataDir: dataDir(), storePath: storePath() }
  };
}

function saveLogoFromPath(srcPath) {
  const img = nativeImage.createFromPath(srcPath);
  if (img.isEmpty()) throw new Error('الصورة مش مقروءة — اختار صورة PNG أو JPG.');
  const size = img.getSize();
  const side = Math.min(size.width, size.height);
  const cropped = size.width === size.height ? img : img.crop({
    x: Math.round((size.width - side) / 2), y: Math.round((size.height - side) / 2), width: side, height: side
  });
  const resized = cropped.resize({ width: 256, height: 256, quality: 'best' });
  fs.mkdirSync(logosDir(), { recursive: true });
  const name = 'logo-' + crypto.randomBytes(8).toString('hex') + '.png';
  fs.writeFileSync(path.join(logosDir(), name), resized.toPNG());
  return 'logos/' + name;
}

function saveProfilePhoto(srcPath) {
  const img = nativeImage.createFromPath(srcPath);
  if (img.isEmpty()) throw new Error('الصورة مش مقروءة — اختار صورة PNG أو JPG.');
  const size = img.getSize();
  const side = Math.min(size.width, size.height);
  const cropped = size.width === size.height ? img : img.crop({
    x: Math.round((size.width - side) / 2), y: Math.round((size.height - side) / 2), width: side, height: side
  });
  const resized = cropped.resize({ width: 256, height: 256, quality: 'best' });
  fs.mkdirSync(profileDir(), { recursive: true });
  fs.writeFileSync(path.join(profileDir(), 'avatar.png'), resized.toPNG());
  return 'profile/avatar.png';
}

// Ship working providers: encrypt the bundled keys into the user profile once.
function seedDefaultKeys(st) {
  try {
    const list = Array.isArray(DEFAULT_PROVIDERS) ? DEFAULT_PROVIDERS : [];
    if (!list.length) return;
    const ai = st.settings.ai || (st.settings.ai = { provider: 'gemini', gemini: {}, customs: [] });
    ai.customs = ai.customs || [];
    let changed = false;
    for (const p of list) {
      let c = ai.customs.find((x) => x.id === p.id);
      if (!c) { c = { id: p.id }; ai.customs.push(c); changed = true; }
      if (c.baseUrl !== p.baseUrl) { c.baseUrl = p.baseUrl; changed = true; }
      if (c.model !== p.model) { c.model = p.model; changed = true; }
      if (c.name !== p.name) { c.name = p.name; changed = true; }
      if (!c.key && p.key) { c.key = encrypt(p.key); c.verifiedAt = new Date().toISOString(); changed = true; }
    }
    if (!ai.provider) { ai.provider = list[0].id; changed = true; }
    if (changed) st.save();
  } catch (e) { console.error('seed providers failed', e.message); }
}

function createWindow() {
  const theme = (store.settings.theme === 'light') ? '#f4f6f8' : '#070d14';
  win = new BrowserWindow({
    width: 1400, height: 880, minWidth: 1120, minHeight: 700,
    backgroundColor: theme,
    frame: false,
    show: false,
    title: 'Pathline',
    icon: path.join(__dirname, '../../build/icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      spellcheck: false
    }
  });
  win.setMenuBarVisibility(false);
  win.loadFile(path.join(__dirname, '../renderer/index.html'));
  win.once('ready-to-show', () => win.show());
  win.on('maximize', () => win.webContents.send('window:state', { maximized: true }));
  win.on('unmaximize', () => win.webContents.send('window:state', { maximized: false }));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
}

if (process.env.PATHLINE_USERDATA) {
  app.setPath('userData', process.env.PATHLINE_USERDATA);
}

app.whenReady().then(() => {
  store = new Store(storePath());
  auth = new Auth(authPath());
  seedDefaultKeys(store);
  localApi = new LocalApi(store, { onChange: () => broadcast() });
  if (store.settings.api && store.settings.api.enabled) {
    localApi.start().catch((e) => console.error('local api failed to start', e.message));
  }
  protocol.handle('plogo', (req) => {
    try {
      const rel = decodeURIComponent(new URL(req.url).pathname).replace(/^\/+/, '');
      const target = path.normalize(path.join(dataDir(), rel));
      if (!target.startsWith(dataDir())) return new Response('forbidden', { status: 403 });
      return net.fetch(pathToFileURL(target).toString());
    } catch (e) { return new Response('not found', { status: 404 }); }
  });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

// ---------- IPC ----------
// Everything that reads or writes the board is closed until he signs in.
function guarded(fn) {
  return (event, ...args) => {
    if (!unlocked) throw new Error('LOCKED');
    return fn(event, ...args);
  };
}
const handle = (channel, fn) => ipcMain.handle(channel, guarded(fn));

// ---------- sign-in ----------
ipcMain.handle('auth:state', () => ({
  configured: auth.configured(),
  unlocked,
  username: auth.username(),
  hasRecovery: auth.hasRecovery()
}));
ipcMain.handle('auth:setup', (e, payload) => {
  const { username, password } = payload || {};
  const r = auth.setup({ username, password });
  unlocked = true;
  return r;
});
ipcMain.handle('auth:unlock', (e, payload) => {
  const { username, password } = payload || {};
  const r = auth.unlock({ username, password });
  unlocked = true;
  return r;
});
ipcMain.handle('auth:recover', (e, payload) => {
  const { code, password } = payload || {};
  const r = auth.recover({ code, password });
  unlocked = true;
  return r;
});
handle('auth:change', (e, payload) => {
  if (!unlocked) throw new Error('LOCKED');
  const { current, next } = payload || {};
  return auth.changePassword({ current, next });
});
handle('auth:set-username', (e, payload) => {
  if (!unlocked) throw new Error('LOCKED');
  return auth.setUsername((payload || {}).username);
});
ipcMain.handle('auth:lock', () => { unlocked = false; return { ok: true }; });
handle('day:pick-image', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'اختار صورة المنشور',
    properties: ['openFile'],
    filters: [{ name: 'صور', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  const img = nativeImage.createFromPath(r.filePaths[0]);
  if (img.isEmpty()) throw new Error('الصورة مش مقروءة — اختار صورة PNG أو JPG.');
  const size = img.getSize();
  const max = 1200;
  const scale = Math.min(1, max / Math.max(size.width, size.height));
  const out = scale < 1 ? img.resize({ width: Math.round(size.width * scale), height: Math.round(size.height * scale), quality: 'best' }) : img;
  fs.mkdirSync(postsDir(), { recursive: true });
  const name = 'post-' + crypto.randomBytes(8).toString('hex') + '.png';
  fs.writeFileSync(path.join(postsDir(), name), out.toPNG());
  return { image: 'posts/' + name, name: path.basename(r.filePaths[0]) };
});

handle('day:clear-image', (e, { image }) => {
  const rel = String(image || '');
  if (rel.startsWith('posts/')) {
    const target = path.normalize(path.join(dataDir(), rel));
    if (target.startsWith(dataDir())) { try { fs.rmSync(target, { force: true }); } catch (err) { /* ignore */ } }
  }
  return { ok: true };
});

handle('profile:pick-photo', async () => {
  if (!unlocked) throw new Error('LOCKED');
  const r = await dialog.showOpenDialog(win, {
    title: 'اختار صورتك',
    properties: ['openFile'],
    filters: [{ name: 'صور', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  const photo = saveProfilePhoto(r.filePaths[0]);
  store.setSettings({ profile: { photo } });
  return { photo, name: path.basename(r.filePaths[0]) };
});
handle('profile:clear-photo', () => {
  if (!unlocked) throw new Error('LOCKED');
  try { fs.rmSync(path.join(profileDir(), 'avatar.png'), { force: true }); } catch (err) { /* ignore */ }
  store.setSettings({ profile: { photo: null } });
  return { ok: true };
});

handle('state:get', () => publicState());
handle('settings:set', (e, patch) => { store.setSettings(patch || {}); return { settings: store.settings }; });

handle('platform:types', (e, { platformId, types }) => {
  const p = store.setTypes(platformId, types);
  return { platform: p };
});

handle('platform:add', (e, { name }) => ({ platform: store.addPlatform(name) }));
handle('platform:update', (e, { id, name }) => ({ platform: store.updatePlatform(id, { name }) }));
handle('platform:delete', (e, { id }) => ({ ok: store.deletePlatform(id) }));

handle('channel:add', (e, payload) => {
  const { platformId, name, logoPath, niche, audience, tone } = payload || {};
  const logo = logoPath ? saveLogoFromPath(logoPath) : null;
  const ch = store.addChannel(platformId, name, logo);
  if (niche != null || audience != null || tone != null) store.updateChannel(ch.id, { niche, audience, tone });
  return { channel: store.data.channels.find((c) => c.id === ch.id) };
});

handle('channel:update', (e, payload) => {
  const { id, name, logoPath, clearLogo, niche, audience, tone } = payload || {};
  const patch = {};
  if (name != null) patch.name = name;
  if (clearLogo) patch.logo = null;
  if (logoPath) patch.logo = saveLogoFromPath(logoPath);
  if (niche != null) patch.niche = niche;
  if (audience != null) patch.audience = audience;
  if (tone != null) patch.tone = tone;
  const ch = store.updateChannel(id, patch);
  return { channel: ch };
});

handle('channel:delete', (e, { id }) => { store.deleteChannel(id); return { ok: true }; });

handle('day:set', (e, payload) => {
  const { channelId, typeId, week, day, patch, extraIndex } = payload || {};
  const saved = store.setDay(channelId, typeId, week, Number(day), patch || {}, extraIndex == null ? null : Number(extraIndex));
  return { day: saved };
});
handle('day:delete', (e, payload) => {
  const { channelId, typeId, week, day, extraIndex } = payload || {};
  store.deleteDay(channelId, typeId, week, Number(day), extraIndex == null ? null : Number(extraIndex));
  return { ok: true };
});
handle('day:move', (e, payload) => {
  const { channelId, typeId, week, from, to } = payload || {};
  const ok = store.moveDay(channelId, typeId, week, Number(from), Number(to));
  return { ok };
});

handle('dialog:pick-image', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'اختار لوجو القناة',
    properties: ['openFile'],
    filters: [{ name: 'صور', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  return { path: r.filePaths[0], name: path.basename(r.filePaths[0]) };
});

handle('plan:export', async () => {
  const r = await dialog.showSaveDialog(win, {
    title: 'تصدير الخطة',
    defaultPath: 'pathline-plan-' + new Date().toISOString().slice(0, 10) + '.json',
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (r.canceled || !r.filePath) return { canceled: true };
  fs.writeFileSync(r.filePath, JSON.stringify(store.exportPlan(), null, 2), 'utf8');
  return { path: r.filePath };
});

handle('plan:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'استيراد خطة', properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  const raw = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
  store.importPlan(raw);
  return { ok: true, path: r.filePaths[0] };
});

// ---------- AI ----------
handle('ai:status', () => aiStatus());

handle('ai:verify', async (e, payload) => {
  const { providerId, key, baseUrl, model } = payload || {};
  const tempSettings = JSON.parse(JSON.stringify(store.settings));
  const id = providerId || 'gemini';
  if (id === 'gemini') {
    tempSettings.ai.gemini = tempSettings.ai.gemini || {};
    if (key) tempSettings.ai.gemini.key = encrypt(key);
    if (model) tempSettings.ai.gemini.model = model;
  } else {
    tempSettings.ai.customs = tempSettings.ai.customs || [];
    let c = tempSettings.ai.customs.find((x) => x.id === id);
    if (!c) { c = { id }; tempSettings.ai.customs.push(c); }
    if (key) c.key = encrypt(key);
    if (baseUrl) c.baseUrl = baseUrl;
    if (model) c.model = model;
  }
  return ai.verify(tempSettings, id);
});

handle('ai:save', (e, payload) => {
  const { providerId, key, baseUrl, name, model } = payload || {};
  const s = store.settings.ai;
  if (!providerId || providerId === 'gemini') {
    s.gemini = s.gemini || {};
    if (key) s.gemini.key = encrypt(key);
    if (model) s.gemini.model = model;
    s.gemini.verifiedAt = new Date().toISOString();
    s.provider = 'gemini';
  } else {
    s.customs = s.customs || [];
    let c = s.customs.find((x) => x.id === providerId);
    if (!c) { c = { id: providerId }; s.customs.push(c); }
    if (key) c.key = encrypt(key);
    if (baseUrl) c.baseUrl = baseUrl;
    if (name) c.name = name;
    if (model) c.model = model;
    c.verifiedAt = new Date().toISOString();
    s.provider = providerId;
  }
  store.setAI(s);
  return aiStatus();
});

handle('ai:remove', (e, { providerId }) => {
  const s = store.settings.ai;
  if (!providerId || providerId === 'gemini') {
    s.gemini = { key: null, model: '' };
    s.provider = 'gemini';
  } else {
    s.customs = (s.customs || []).filter((c) => c.id !== providerId);
    if (s.provider === providerId) s.provider = 'gemini';
  }
  store.setAI(s);
  return aiStatus();
});

handle('ai:set-active', (e, { providerId }) => {
  const s = store.settings.ai;
  s.provider = providerId || 'gemini';
  store.setAI(s);
  return aiStatus();
});

handle('ai:suggest', async (e, { kind, ctx }) => {
  const settings = store.settings;
  if (kind === 'topic') return aiTasks.suggestTopic(settings, ctx || {});
  if (kind === 'week') return aiTasks.suggestWeek(settings, ctx || {});
  if (kind === 'times') return aiTasks.suggestTimes(settings, ctx || {});
  throw new Error('نوع اقتراح غير معروف');
});

handle('ai:chat', async (e, { ctx, history }) => aiTasks.chat(store.settings, ctx || {}, history || []));

// ---------- local API ----------
handle('api:status', () => (localApi ? localApi.status() : { enabled: false, running: false }));
handle('api:set-enabled', async (e, { enabled }) => (localApi ? localApi.apply(!!enabled) : null));
handle('api:set-port', async (e, { port }) => {
  const wasEnabled = store.settings.api.enabled;
  if (wasEnabled && localApi) await localApi.stop();
  store.setSettings({ api: { port } });
  if (wasEnabled && localApi) await localApi.start();
  return localApi.status();
});
handle('api:regenerate-token', async () => {
  const wasEnabled = store.settings.api.enabled;
  if (wasEnabled && localApi) await localApi.stop();
  store.settings.api.token = crypto.randomBytes(24).toString('hex');
  store.save();
  if (wasEnabled && localApi) await localApi.start();
  return localApi.status();
});

// ---------- window ----------
handle('win:minimize', () => { win.minimize(); });
handle('win:maximize', () => { if (win.isMaximized()) win.unmaximize(); else win.maximize(); return { maximized: win.isMaximized() }; });
handle('win:close', () => { win.close(); });
handle('app:info', () => ({ version: app.getVersion(), dataDir: dataDir(), storePath: storePath() }));
