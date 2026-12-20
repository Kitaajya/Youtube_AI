const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktopAPI', {
  onStatus: (callback) => ipcRenderer.on('status', (_event, data) => callback(data)),
  openExternal: (url) => ipcRenderer.send('open-external', url),
});
