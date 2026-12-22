'use strict';
const { app, BrowserWindow, ipcMain, dialog, nativeImage, protocol, net, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { pathToFileURL } = require('url');

const { Store } = require('./store');
const { LocalApi } = require('./local-api');
const ai = require('./ai');
const aiTasks = require('./ai-tasks');
const { encrypt, decrypt, mask } = require('./secrets');
const { DEFAULT_PROVIDERS } = require('./defaults');

let win = null;
let store = null;
let localApi = null;

protocol.registerSchemesAsPrivileged([{ scheme: 'plogo', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function dataDir() { return app.getPath('userData'); }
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
  const active = list.find((p) => p.id === (s.provider || 'gemini')) || list[0];
  return { provider: s.provider || 'gemini', active, providers: list, connected: !!(active && active.hasKey) };
}

function publicState() {
  const d = store.data;
  return {
    platforms: d.platforms,
    channels: d.channels,
    plans: d.plans,
    settings: Object.assign({}, d.settings, { ai: undefined }),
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
ipcMain.handle('state:get', () => publicState());
ipcMain.handle('settings:set', (e, patch) => { store.setSettings(patch || {}); return { settings: store.settings }; });

ipcMain.handle('platform:types', (e, { platformId, types }) => {
  const p = store.setTypes(platformId, types);
  return { platform: p };
});

ipcMain.handle('platform:add', (e, { name }) => ({ platform: store.addPlatform(name) }));
ipcMain.handle('platform:update', (e, { id, name }) => ({ platform: store.updatePlatform(id, { name }) }));
ipcMain.handle('platform:delete', (e, { id }) => ({ ok: store.deletePlatform(id) }));

ipcMain.handle('channel:add', (e, payload) => {
  const { platformId, name, logoPath } = payload || {};
  const logo = logoPath ? saveLogoFromPath(logoPath) : null;
  const ch = store.addChannel(platformId, name, logo);
  return { channel: ch };
});

ipcMain.handle('channel:update', (e, payload) => {
  const { id, name, logoPath, clearLogo } = payload || {};
  const patch = {};
  if (name != null) patch.name = name;
  if (clearLogo) patch.logo = null;
  if (logoPath) patch.logo = saveLogoFromPath(logoPath);
  const ch = store.updateChannel(id, patch);
  return { channel: ch };
});

ipcMain.handle('channel:delete', (e, { id }) => { store.deleteChannel(id); return { ok: true }; });

ipcMain.handle('day:set', (e, payload) => {
  const { channelId, typeId, week, day, patch } = payload || {};
  const saved = store.setDay(channelId, typeId, week, Number(day), patch || {});
  return { day: saved };
});
ipcMain.handle('day:delete', (e, payload) => {
  const { channelId, typeId, week, day } = payload || {};
  store.deleteDay(channelId, typeId, week, Number(day));
  return { ok: true };
});
ipcMain.handle('day:move', (e, payload) => {
  const { channelId, typeId, week, from, to } = payload || {};
  const ok = store.moveDay(channelId, typeId, week, Number(from), Number(to));
  return { ok };
});

ipcMain.handle('dialog:pick-image', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'اختار لوجو القناة',
    properties: ['openFile'],
    filters: [{ name: 'صور', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  return { path: r.filePaths[0], name: path.basename(r.filePaths[0]) };
});

ipcMain.handle('plan:export', async () => {
  const r = await dialog.showSaveDialog(win, {
    title: 'تصدير الخطة',
    defaultPath: 'pathline-plan-' + new Date().toISOString().slice(0, 10) + '.json',
    filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (r.canceled || !r.filePath) return { canceled: true };
  fs.writeFileSync(r.filePath, JSON.stringify(store.exportPlan(), null, 2), 'utf8');
  return { path: r.filePath };
});

ipcMain.handle('plan:import', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'استيراد خطة', properties: ['openFile'], filters: [{ name: 'JSON', extensions: ['json'] }]
  });
  if (r.canceled || !r.filePaths[0]) return { canceled: true };
  const raw = JSON.parse(fs.readFileSync(r.filePaths[0], 'utf8'));
  store.importPlan(raw);
  return { ok: true, path: r.filePaths[0] };
});

// ---------- AI ----------
ipcMain.handle('ai:status', () => aiStatus());

ipcMain.handle('ai:verify', async (e, payload) => {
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

ipcMain.handle('ai:save', (e, payload) => {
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

ipcMain.handle('ai:remove', (e, { providerId }) => {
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

ipcMain.handle('ai:set-active', (e, { providerId }) => {
  const s = store.settings.ai;
  s.provider = providerId || 'gemini';
  store.setAI(s);
  return aiStatus();
});

ipcMain.handle('ai:suggest', async (e, { kind, ctx }) => {
  const settings = store.settings;
  if (kind === 'topic') return aiTasks.suggestTopic(settings, ctx || {});
  if (kind === 'week') return aiTasks.suggestWeek(settings, ctx || {});
  if (kind === 'times') return aiTasks.suggestTimes(settings, ctx || {});
  throw new Error('نوع اقتراح غير معروف');
});

ipcMain.handle('ai:chat', async (e, { ctx, history }) => aiTasks.chat(store.settings, ctx || {}, history || []));

// ---------- local API ----------
ipcMain.handle('api:status', () => (localApi ? localApi.status() : { enabled: false, running: false }));
ipcMain.handle('api:set-enabled', async (e, { enabled }) => (localApi ? localApi.apply(!!enabled) : null));
ipcMain.handle('api:set-port', async (e, { port }) => {
  const wasEnabled = store.settings.api.enabled;
  if (wasEnabled && localApi) await localApi.stop();
  store.setSettings({ api: { port } });
  if (wasEnabled && localApi) await localApi.start();
  return localApi.status();
});
ipcMain.handle('api:regenerate-token', async () => {
  const wasEnabled = store.settings.api.enabled;
  if (wasEnabled && localApi) await localApi.stop();
  store.settings.api.token = crypto.randomBytes(24).toString('hex');
  store.save();
  if (wasEnabled && localApi) await localApi.start();
  return localApi.status();
});

// ---------- window ----------
ipcMain.handle('win:minimize', () => { win.minimize(); });
ipcMain.handle('win:maximize', () => { if (win.isMaximized()) win.unmaximize(); else win.maximize(); return { maximized: win.isMaximized() }; });
ipcMain.handle('win:close', () => { win.close(); });
ipcMain.handle('app:info', () => ({ version: app.getVersion(), dataDir: dataDir(), storePath: storePath() }));
