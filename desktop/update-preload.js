const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lofiUpdater', {
  onState: (cb) => ipcRenderer.on('updater:state', (_e, s) => { try { cb(s); } catch (err) {} }),
  action: (act) => ipcRenderer.send('updater:action', act)
});
