const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  setWindowPosition: (x, y) => ipcRenderer.send('window:set-position', x, y),
  getWindowPosition: () => ipcRenderer.invoke('window:get-position'),
  setIgnoreMouseEvents: (ignore, options) => ipcRenderer.send('window:set-ignore-mouse-events', ignore, options),
  setAlwaysOnTop: (flag) => ipcRenderer.send('window:set-always-on-top', flag),
  resizeWindow: (width, height) => ipcRenderer.send('window:resize', width, height),
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  quitApp: () => ipcRenderer.send('app:quit'),
  openExternal: (url) => ipcRenderer.send('open:external', url),

  llmChat: (params) => ipcRenderer.invoke('llm:chat', params),
  onStreamToken: (callback) => {
    ipcRenderer.on('llm:stream-token', (event, token) => callback(token));
  },
  onStreamDone: (callback) => {
    ipcRenderer.on('llm:stream-done', () => callback());
  },
  onStreamError: (callback) => {
    ipcRenderer.on('llm:stream-error', (event, error) => callback(error));
  },
});
