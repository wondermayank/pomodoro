const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lofiMini', {
  onState: (cb) => { ipcRenderer.on('mini:state', (_e, s) => { try { cb(s); } catch (e) {} }); },
  send: (cmd) => ipcRenderer.send('mini:cmd', cmd)
});
