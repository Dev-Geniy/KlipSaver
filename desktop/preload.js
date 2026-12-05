'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const call = (name) => (...a) => ipcRenderer.invoke(name, ...a);
const on = (name) => (cb) => ipcRenderer.on(name, (e, data) => cb(data));

contextBridge.exposeInMainWorld('klipDesktop', {
  download: call('download'), cancel: call('cancel'), folder: call('folder'), chooseFolder: call('chooseFolder'),
  showFile: call('showFile'), paste: call('paste'), pending: call('pending'), updateEngine: call('updateEngine'), installUpdate: call('installUpdate'),
  onStatus: on('status'), onProgress: on('progress'), onLink: on('link'), onUpdate: on('update'),
});
