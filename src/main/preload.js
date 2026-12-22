'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const invoke = (channel, payload) => ipcRenderer.invoke(channel, payload);

contextBridge.exposeInMainWorld('pathline', {
  auth: {
    state: () => invoke('auth:state'),
    setup: (payload) => invoke('auth:setup', payload),
    unlock: (payload) => invoke('auth:unlock', payload),
    recover: (payload) => invoke('auth:recover', payload),
    change: (payload) => invoke('auth:change', payload),
    setUsername: (payload) => invoke('auth:set-username', payload),
    lock: () => invoke('auth:lock')
  },
  profile: {
    pickPhoto: () => invoke('profile:pick-photo'),
    clearPhoto: () => invoke('profile:clear-photo')
  },
  getState: () => invoke('state:get'),
  setSettings: (patch) => invoke('settings:set', patch),
  setTypes: (platformId, types) => invoke('platform:types', { platformId, types }),
  addPlatform: (name) => invoke('platform:add', { name }),
  updatePlatform: (payload) => invoke('platform:update', payload),
  deletePlatform: (id) => invoke('platform:delete', { id }),
  addChannel: (payload) => invoke('channel:add', payload),
  updateChannel: (payload) => invoke('channel:update', payload),
  deleteChannel: (id) => invoke('channel:delete', { id }),
  setDay: (payload) => invoke('day:set', payload),
  deleteDay: (payload) => invoke('day:delete', payload),
  moveDay: (payload) => invoke('day:move', payload),
  pickImage: () => invoke('dialog:pick-image'),
  pickPostImage: () => invoke('day:pick-image'),
  clearPostImage: (payload) => invoke('day:clear-image', payload),
  exportPlan: () => invoke('plan:export'),
  importPlan: () => invoke('plan:import'),
  ai: {
    status: () => invoke('ai:status'),
    verify: (payload) => invoke('ai:verify', payload),
    save: (payload) => invoke('ai:save', payload),
    remove: (payload) => invoke('ai:remove', payload),
    setActive: (payload) => invoke('ai:set-active', payload),
    suggest: (payload) => invoke('ai:suggest', payload),
    chat: (payload) => invoke('ai:chat', payload)
  },
  api: {
    status: () => invoke('api:status'),
    setEnabled: (enabled) => invoke('api:set-enabled', { enabled }),
    setPort: (port) => invoke('api:set-port', { port }),
    regenerateToken: () => invoke('api:regenerate-token')
  },
  win: {
    minimize: () => invoke('win:minimize'),
    maximize: () => invoke('win:maximize'),
    close: () => invoke('win:close')
  },
  info: () => invoke('app:info'),
  onDataChanged: (cb) => { ipcRenderer.on('data:changed', () => cb()); }
});
