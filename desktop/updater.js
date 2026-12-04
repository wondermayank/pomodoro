// Self-update from the GitHub Release tagged "desktop" (see build.publish in package.json).
const { app, shell, BrowserWindow, ipcMain, nativeTheme } = require('electron');
const path = require('path');

const RELEASE_DL = 'https://github.com/wondermayank/pomodoro/releases/download/desktop/';
const isMac = process.platform === 'darwin';

let au = null, manual = false, promptedFor = '', uwin = null, lastState = null, currentAction = null;

function parent() {
  return BrowserWindow.getAllWindows().find((w) => w !== uwin && !w.isDestroyed() && w.isVisible()) || undefined;
}

function whatsNew(info) {
  let raw = info && info.releaseNotes;
  if (Array.isArray(raw)) raw = raw.map((x) => (x && x.note) || '').join('\n');
  const lines = String(raw || '').replace(/<[^>]+>/g, ' ').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  if (!lines.length) return "What's new:\n• Tiny sticker mini timer & mood reactions\n• Timetable reminders & Wheel-to-timer\n• Taskbar quick actions & offline fixes";
  return "What's new:\n" + lines.map((l) => (l.startsWith('•') || l.startsWith('-') ? l : '• ' + l)).join('\n');
}

function showUI(state) {
  lastState = state;
  if (uwin && !uwin.isDestroyed()) {
    uwin.webContents.send('updater:state', state);
    uwin.show();
    uwin.focus();
    return;
  }
  const bg = nativeTheme.shouldUseDarkColors ? '#1c2036' : '#e4e9f3';
  uwin = new BrowserWindow({
    width: 430, height: 320, resizable: false, minimizable: false, maximizable: false,
    parent: parent(), modal: !!parent(), show: false, backgroundColor: bg,
    title: 'Lofi Study Timer · Update', autoHideMenuBar: true,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'update-preload.js') }
  });
  uwin.loadFile(path.join(__dirname, 'update-ui.html'));
  uwin.once('ready-to-show', () => {
    if (uwin && !uwin.isDestroyed()) {
      uwin.webContents.send('updater:state', lastState);
      uwin.show();
    }
  });
  uwin.on('closed', () => { uwin = null; });
}

ipcMain.on('updater:action', (_e, act) => {
  if (act === 'restart' && au) {
    au.quitAndInstall(false, true);
  } else if (act === 'dmg') {
    shell.openExternal(RELEASE_DL + 'LofiStudy-Mac.dmg');
    if (uwin && !uwin.isDestroyed()) uwin.close();
  } else if (act === 'close') {
    if (uwin && !uwin.isDestroyed()) uwin.close();
  }
  if (currentAction) { currentAction(act); currentAction = null; }
});

function load() {
  if (au) return au;
  try { au = require('electron-updater').autoUpdater; } catch (e) { return null; }
  au.autoDownload = true;
  au.autoInstallOnAppQuit = true;

  au.on('update-available', (info) => {
    if (manual || !isMac) {
      if (isMac && !manual && promptedFor === info.version) return;
      promptedFor = info.version;
      showUI({
        badge: 'v' + info.version,
        sticker: 'excited',
        title: 'Downloading update…',
        sub: 'Current version: ' + app.getVersion(),
        notes: whatsNew(info),
        progress: 0,
        buttons: [{ label: 'Hide', action: 'close' }]
      });
    }
  });

  au.on('download-progress', (p) => {
    if (uwin && !uwin.isDestroyed() && lastState) {
      lastState.progress = p && typeof p.percent === 'number' ? p.percent : 0;
      uwin.webContents.send('updater:state', lastState);
    }
  });

  au.on('update-not-available', () => {
    if (manual) {
      showUI({
        badge: 'Up to date',
        sticker: 'smile',
        title: 'You are on the latest version',
        sub: 'Version ' + app.getVersion(),
        buttons: [{ label: 'OK', action: 'close', primary: true }]
      });
    }
    manual = false;
  });

  au.on('update-downloaded', (info) => {
    showUI({
      badge: 'Ready · v' + info.version,
      sticker: 'cheer',
      title: 'Update is ready to install',
      sub: 'Restart now to apply the update, or it installs when you quit.',
      notes: whatsNew(info),
      buttons: [
        { label: 'Later', action: 'close' },
        { label: 'Restart now', action: 'restart', primary: true }
      ]
    });
  });

  au.on('error', (err) => {
    const msg = String((err && err.message) || err);
    if (isMac && /code signature|signing|zip/i.test(msg)) {
      showUI({
        badge: 'Update available',
        sticker: 'wave',
        title: 'Download the new Mac build',
        sub: 'Open LofiStudy-Mac.dmg and drag it into Applications.',
        buttons: [
          { label: 'Later', action: 'close' },
          { label: 'Download .dmg', action: 'dmg', primary: true }
        ]
      });
    } else if (manual) {
      showUI({
        badge: 'Error',
        sticker: 'cry',
        title: 'Could not check for updates',
        sub: msg.slice(0, 160),
        buttons: [{ label: 'Close', action: 'close', primary: true }]
      });
    }
    manual = false;
  });
  return au;
}

function check(isManual) {
  manual = !!isManual;
  if (!app.isPackaged) {
    if (manual) {
      showUI({
        badge: 'Dev mode',
        sticker: 'wave',
        title: 'Updates work in the installed app',
        sub: 'Version ' + app.getVersion(),
        buttons: [{ label: 'OK', action: 'close', primary: true }]
      });
    }
    return Promise.resolve(false);
  }
  if (manual) {
    showUI({
      badge: 'Checking',
      sticker: 'idea',
      title: 'Checking for updates…',
      sub: 'Current version: ' + app.getVersion(),
      buttons: [{ label: 'Hide', action: 'close' }]
    });
  }
  const u = load();
  if (!u) return Promise.resolve(false);
  return u.checkForUpdates().then(() => true).catch(() => false);
}

function start() {
  if (!app.isPackaged) return;
  setTimeout(() => check(false), 15000);
  setInterval(() => check(false), 6 * 60 * 60 * 1000);
}

module.exports = { start, check };
