// Bridge between the web page and the desktop shell. Only our own pages get it.
const { contextBridge, ipcRenderer } = require('electron');

if (location.origin === 'https://pomodoro.wondermayank.in' || location.protocol === 'file:') {
  contextBridge.exposeInMainWorld('lofiDesktop', {
    // page -> app: the timer state (phase, running, seconds left, ...)
    update: (s) => ipcRenderer.send('timer:update', s),
    // page -> app: native "round finished" alert, brings the window to the front
    notify: (title, body) => ipcRenderer.send('timer:notify', { title, body }),
    // app -> page: 'toggle' | 'skip' | 'pause' | 'blocked'
    onCommand: (cb) => { ipcRenderer.on('timer:command', (_e, cmd, arg) => { try { cb(cmd, arg); } catch (e) {} }); },
    // desktop-only settings (launch at login, strict level, idle detection, ...)
    getPrefs: () => ipcRenderer.invoke('prefs:get'),
    setPrefs: (p) => ipcRenderer.invoke('prefs:set', p),
    toggleMini: () => ipcRenderer.send('mini:toggle'),
    checkUpdates: () => ipcRenderer.invoke('update:check'),
    // page -> app: ask with the system's own dialog instead of an in-page popup
    confirm: (title, message) => ipcRenderer.invoke('dialog:confirm', { title, message }),
    // page -> app: 'light' | 'dark' | 'system', so native windows and dialogs match the app theme
    setTheme: (mode) => ipcRenderer.send('theme:set', mode)
  });
}
