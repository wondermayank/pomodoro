// Self-update from the GitHub Release tagged "desktop" (see build.publish in package.json).
// Windows (installer) and Linux (AppImage) download and install in place.
// macOS cannot swap an UNSIGNED app in place, so there it only tells you and opens the download.
const { app, dialog, shell, BrowserWindow } = require('electron');
const isWin = process.platform === 'win32';

const RELEASE_DL = 'https://github.com/wondermayank/pomodoro/releases/download/desktop/';
const isMac = process.platform === 'darwin';

let au = null, manual = false, promptedFor = '';

function parent() { return BrowserWindow.getFocusedWindow() || BrowserWindow.getAllWindows().find((w) => w.isVisible()) || undefined; }
// Every message here is the operating system's own dialog.
function box(opts) { opts = Object.assign({ title: 'Lofi Study Timer', noLink: true }, opts); const p = parent(); return p ? dialog.showMessageBox(p, opts) : dialog.showMessageBox(opts); }
function whatsNew(info) {
  let raw = info && info.releaseNotes;
  if (Array.isArray(raw)) raw = raw.map((x) => (x && x.note) || '').join('\n');
  const lines = String(raw || '').replace(/<[^>]+>/g, ' ').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 3);
  if (!lines.length) return "What's new:\n• Tiny sticker mini timer & mood reactions\n• Timetable reminders & Wheel-to-timer\n• Taskbar quick actions & offline fixes";
  return "What's new:\n" + lines.map((l) => (l.startsWith('•') || l.startsWith('-') ? l : '• ' + l)).join('\n');
}

function load() {
  if (au) return au;
  try { au = require('electron-updater').autoUpdater; } catch (e) { return null; }
  au.autoDownload = true;
  au.autoInstallOnAppQuit = true;
  au.on('update-available', (info) => {
    if (manual) {
      box({ type: 'info', message: 'Downloading version ' + info.version, detail: 'You can keep studying. You will be asked to restart when it is ready.\n\n' + whatsNew(info) });
    }
  });
  au.on('update-not-available', () => {
    if (manual) box({ type: 'info', message: 'You are up to date', detail: 'Version ' + app.getVersion() });
    manual = false;
  });
  au.on('update-downloaded', (info) => {
    box({ type: 'info', buttons: ['Restart now', 'Later'], defaultId: 0, cancelId: 1, message: 'Version ' + info.version + ' is ready',
      detail: (isWin ? 'Restart to finish updating. Windows will show its own setup window. If you pick Later, it installs the next time you quit.' : 'Restart to finish updating. If you pick Later, it installs the next time you quit.') + '\n\n' + whatsNew(info) })
      // Windows: not silent, so the standard Windows setup window is shown while it updates.
      .then((r) => { if (r.response === 0) au.quitAndInstall(false, true); });
  });
  au.on('error', (err) => {
    const msg = String((err && err.message) || err);
    if (isMac && /code signature|signing|zip/i.test(msg)) {
      box({ type: 'info', buttons: ['Download', 'Later'], defaultId: 0, cancelId: 1, message: 'A new Mac version is available',
        detail: 'Download LofiStudy-Mac.dmg and drag it over the old app in Applications.' })
        .then((r) => { if (r.response === 0) shell.openExternal(RELEASE_DL + 'LofiStudy-Mac.dmg'); });
    } else if (manual) box({ type: 'warning', message: 'Could not check for updates', detail: msg.slice(0, 300) });
    manual = false;
  });
  return au;
}

function check(isManual) {
  manual = !!isManual;
  if (!app.isPackaged) {
    if (manual) box({ type: 'info', message: 'Updates only work in the installed app.' });
    return Promise.resolve(false);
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
