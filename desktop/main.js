const { app, BrowserWindow, shell, Menu, Tray, Notification, globalShortcut, powerMonitor, ipcMain, nativeImage, nativeTheme, screen, session, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const updater = require('./updater');

const LIVE = 'https://pomodoro.wondermayank.in';
const ICON = path.join(__dirname, 'app', 'icon.png');
const isMac = process.platform === 'darwin', isWin = process.platform === 'win32', isLinux = process.platform === 'linux';

// Ubuntu 24+ blocks Chromium's sandbox inside AppImages; this app only loads its own site.
if (isLinux) app.commandLine.appendSwitch('no-sandbox');
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
if (isWin) app.setAppUserModelId('com.thunderstudy.lofistudy.desktop');

/* ---------- desktop-only settings (kept in a small file next to the app data) ---------- */
const PREFS_FILE = path.join(app.getPath('userData'), 'desktop-prefs.json');
const DEFAULTS = { login: false, loginHidden: false, idle: false, idleMin: 5, strictMode: 'warn', mini: false, miniPos: null, miniTop: true, lastVersion: '' };
let prefs = { ...DEFAULTS };
try { prefs = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(PREFS_FILE, 'utf8')) }; } catch (e) {}
const savePrefs = () => { try { fs.writeFileSync(PREFS_FILE, JSON.stringify(prefs)); } catch (e) {} };

function cleanPrefs(p) {
  const o = {};
  if (!p || typeof p !== 'object') return o;
  for (const k of ['login', 'loginHidden', 'idle']) if (typeof p[k] === 'boolean') o[k] = p[k];
  if (Number.isFinite(p.idleMin)) o.idleMin = Math.min(60, Math.max(1, Math.round(p.idleMin)));
  if (['warn', 'top', 'full'].includes(p.strictMode)) o.strictMode = p.strictMode;
  return o;
}

// Launch at login. Off by default; the user turns it on in the app's Settings.
function applyLogin() {
  if (!app.isPackaged) return;
  try {
    if (isLinux) {
      const dir = path.join(os.homedir(), '.config', 'autostart'), file = path.join(dir, 'lofi-study-timer.desktop');
      if (prefs.login) {
        fs.mkdirSync(dir, { recursive: true });
        const exe = process.env.APPIMAGE || process.execPath;
        fs.writeFileSync(file, '[Desktop Entry]\nType=Application\nName=Lofi Study Timer\nExec="' + exe + '"' + (prefs.loginHidden ? ' --hidden' : '') + '\nTerminal=false\nX-GNOME-Autostart-enabled=true\n');
      } else fs.rmSync(file, { force: true });
    } else {
      app.setLoginItemSettings({ openAtLogin: prefs.login, openAsHidden: prefs.loginHidden, args: prefs.loginHidden ? ['--hidden'] : [] });
    }
  } catch (e) {}
}

const startHidden = process.argv.includes('--hidden') ||
  (isMac && prefs.login && prefs.loginHidden && app.getLoginItemSettings().wasOpenedAtLogin);

/* ---------- timer state, as last reported by the page ---------- */
let S = { ph: 'idle', run: false, rem: 0, dur: 1, endAt: 0, round: 1, rounds: 4, strict: false, label: '', sub: '' };
const active = () => S.ph !== 'idle' && S.ph !== 'done';
const remaining = () => (S.run && S.endAt ? Math.max(0, Math.ceil((S.endAt - Date.now()) / 1000)) : S.rem);
const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

let win = null, mini = null, tray = null, quitting = false, lockMode = 'off', lastMenuKey = '', tickTimer = null, healed = false;
const bg = () => (nativeTheme.shouldUseDarkColors ? '#1c2036' : '#e4e9f3');

// After an app update, drop anything cached from the old version so the website (tabs, wheel, timetable) loads fresh.
async function freshAfterUpdate() {
  const v = app.getVersion();
  if (prefs.lastVersion === v) return;
  try {
    await session.defaultSession.clearCache();
    await session.defaultSession.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] }); // keeps the user's saved data (localStorage)
  } catch (e) {}
  prefs.lastVersion = v; savePrefs();
}
const alive = (w) => w && !w.isDestroyed();
const trusted = (e) => { try { const u = (e.senderFrame && e.senderFrame.url) || ''; return u.startsWith(LIVE) || u.startsWith('file://'); } catch (e2) { return false; } };

/* ---------- main window ---------- */
function create(hidden) {
  lockMode = 'off';
  win = new BrowserWindow({
    width: 1100, height: 760, minWidth: 360, minHeight: 560, show: false,
    backgroundColor: bg(), title: 'Lofi Study Timer', autoHideMenuBar: true, icon: ICON,
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'preload.js'),
      backgroundThrottling: false, autoplayPolicy: 'no-user-gesture-required' }
  });
  const w = win;
  // No internet: open the copy bundled inside the app.
  w.webContents.on('did-fail-load', (e, code, desc, url, isMain) => {
    if (isMain && code !== -3 && url.startsWith(LIVE)) w.loadFile(path.join(__dirname, 'app', 'index.html'));
  });
  w.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(LIVE) && !url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); }
  });
  if (!hidden) {
    w.once('ready-to-show', () => w.show());
    setTimeout(() => { if (alive(w) && !w.isVisible()) w.show(); }, 6000); // never stay invisible if the page is slow
  }
  // Closing keeps a running session alive in the tray. Strict lock blocks closing altogether.
  w.on('close', (e) => {
    if (quitting) return;
    if (lockMode !== 'off') { e.preventDefault(); toPage('blocked'); return; }
    if (active()) { e.preventDefault(); w.hide(); refresh(); }
  });
  w.on('minimize', () => { if (lockMode !== 'off') setImmediate(() => alive(w) && w.restore()); });
  w.on('leave-full-screen', () => { if (lockMode === 'full') setTimeout(() => alive(w) && w.setFullScreen(true), 50); });
  w.on('closed', () => { win = null; if (!isMac) app.quit(); });
  w.webContents.setUserAgent(w.webContents.getUserAgent() + ' LofiStudyDesktop/' + app.getVersion());
  // If the loaded page is missing the Timetable or Wheel tab (a stale cached copy), clear the cache and reload once.
  w.webContents.on('did-finish-load', async () => {
    if (healed || !alive(w) || !w.webContents.getURL().startsWith(LIVE)) return;
    let ok = true;
    try { ok = await w.webContents.executeJavaScript("!!(document.getElementById('v-time') && document.getElementById('v-wheel'))"); } catch (e) {}
    if (ok) return;
    healed = true;
    try { await session.defaultSession.clearCache(); await session.defaultSession.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] }); } catch (e) {}
    if (alive(w)) w.webContents.reloadIgnoringCache();
  });
  w.loadURL(LIVE, { extraHeaders: 'pragma: no-cache\n' });
}

function showMain() {
  if (!alive(win)) { create(false); return; }
  if (win.isMinimized()) win.restore();
  win.show(); win.focus();
}

// Bring the window up when a round ends (Windows only lets the foreground app steal focus, hence the toggle).
function bringToFront() {
  if (!alive(win)) { create(false); return; }
  showMain();
  if (isMac) app.focus({ steal: true });
  if (isWin && lockMode === 'off') { win.setAlwaysOnTop(true); win.focus(); win.setAlwaysOnTop(false); }
}

function toPage(cmd, arg) { if (alive(win)) win.webContents.send('timer:command', cmd, arg); }

// Start/pause/skip from the tray, the mini timer or a shortcut.
function command(cmd, arg) {
  if (cmd === 'toggle' && !active()) { // starting needs the "what are you studying with?" dialog
    if (!alive(win)) { create(false); win.webContents.once('did-finish-load', () => toPage('toggle')); return; }
    showMain();
  }
  toPage(cmd, arg);
}

/* ---------- strict mode: keep on top / lock fullscreen while a study round runs ---------- */
function applyStrict() {
  const want = S.strict && S.run && S.ph === 'study' && (prefs.strictMode === 'top' || prefs.strictMode === 'full') ? prefs.strictMode : 'off';
  if (want === lockMode || !alive(win)) return;
  const prev = lockMode;
  lockMode = want;
  if (want === 'off') {
    win.setAlwaysOnTop(false); win.setMinimizable(true);
    if (prev === 'full' && win.isFullScreen()) win.setFullScreen(false);
  } else {
    showMain();
    win.setMinimizable(false);
    win.setAlwaysOnTop(true, 'screen-saver');
    win.setFullScreen(want === 'full');
  }
}

/* ---------- tray / menu bar, progress, dock badge, mini timer ---------- */
function buildMenu() {
  const act = active();
  return Menu.buildFromTemplate([
    { label: act ? (S.run ? 'Pause' : 'Resume') : 'Start studying', click: () => command('toggle') },
    { label: 'Skip to next phase', enabled: act, click: () => command('skip') },
    { type: 'separator' },
    { label: 'Show Lofi Study Timer', click: showMain },
    { label: 'Mini timer', type: 'checkbox', checked: alive(mini), click: toggleMini },
    { label: 'Check for updates…', click: () => updater.check(true) },
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } }
  ]);
}

function createTray() {
  try {
    let img = nativeImage.createFromPath(ICON);
    if (img.isEmpty()) return;
    const size = isMac ? 18 : isWin ? 16 : 22;
    img = img.resize({ width: size, height: size });
    tray = new Tray(img);
    tray.setToolTip('Lofi Study Timer');
    tray.setContextMenu(buildMenu());
    if (!isMac) tray.on('click', () => (alive(win) && win.isVisible() && win.isFocused() ? win.hide() : showMain()));
  } catch (e) { tray = null; }
}

function refresh() {
  const rem = remaining(), act = active(), txt = fmt(rem);
  const progress = act && S.dur ? Math.min(1, Math.max(0, 1 - rem / S.dur)) : 0;
  if (tray) {
    tray.setToolTip(act ? (S.label || 'Lofi Study Timer') + ' · ' + txt + (S.run ? '' : ' (paused)') : 'Lofi Study Timer');
    if (isMac) tray.setTitle(act ? ' ' + txt : '');
    const key = [S.run, act, alive(mini)].join();
    if (key !== lastMenuKey) { lastMenuKey = key; tray.setContextMenu(buildMenu()); }
  }
  if (alive(win)) { // Windows/Linux taskbar progress bar
    if (!act) win.setProgressBar(-1);
    else if (isWin) win.setProgressBar(progress, { mode: S.run ? 'normal' : 'paused' });
    else win.setProgressBar(progress);
  }
  if (isMac && app.dock) app.dock.setBadge(act ? Math.ceil(rem / 60) + 'm' : ''); // minutes left on the dock icon
  if (alive(mini)) mini.webContents.send('mini:state', { txt, label: S.label || 'Studying', run: S.run, active: act, progress, mood: moodNow() });
  applyStrict();
  // keep a 1-second clock while running, independent of the page
  if (S.run && !tickTimer) tickTimer = setInterval(refresh, 1000);
  else if (!S.run && tickTimer) { clearInterval(tickTimer); tickTimer = null; }
}

function createMini() {
  const W = 200, H = 270, wa = screen.getPrimaryDisplay().workArea;
  let x = wa.x + wa.width - W - 24, y = wa.y + 24;
  if (prefs.miniPos && Number.isFinite(prefs.miniPos.x) && Number.isFinite(prefs.miniPos.y)) {
    const d = screen.getDisplayMatching({ x: prefs.miniPos.x, y: prefs.miniPos.y, width: W, height: H }).workArea;
    x = Math.min(Math.max(prefs.miniPos.x, d.x), d.x + d.width - W);
    y = Math.min(Math.max(prefs.miniPos.y, d.y), d.y + d.height - H);
  }
  const m = new BrowserWindow({
    width: W, height: H, x, y, show: false, frame: false, transparent: true, hasShadow: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false,
    skipTaskbar: true, alwaysOnTop: prefs.miniTop !== false, backgroundColor: '#00000000', title: 'Lofi mini timer',
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, preload: path.join(__dirname, 'mini-preload.js'), backgroundThrottling: false }
  });
  mini = m;
  if (prefs.miniTop !== false) m.setAlwaysOnTop(true, 'floating');
  if (isMac) m.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  m.webContents.on('will-navigate', (e) => e.preventDefault());
  m.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  m.loadFile(path.join(__dirname, 'mini.html'));
  m.once('ready-to-show', () => { m.showInactive(); refresh(); });
  let t = null;
  m.on('move', () => { clearTimeout(t); t = setTimeout(() => { if (alive(m)) { const [px, py] = m.getPosition(); prefs.miniPos = { x: px, y: py }; savePrefs(); } }, 400); });
  m.on('closed', () => { mini = null; clearTimeout(t); refresh(); });
}

// Which sticker Tiny shows in the mini timer.
function moodNow() {
  if (!active()) return S.ph === 'done' ? 'cheer' : 'wave';
  if (!S.run) return 'sleep';
  if (S.ph === 'study') return 'type';
  if (S.ph === 'break') return 'cheer';
  if (S.ph === 'long') return 'sleep';
  return 'smile';
}

// The three-line button: all options in the system's own menu.
function miniMenu() {
  if (!alive(mini)) return;
  const act = active();
  Menu.buildFromTemplate([
    { label: act ? (S.run ? 'Pause' : 'Resume') : 'Start studying', click: () => command('toggle') },
    { label: 'Skip to next phase', enabled: act, click: () => command('skip') },
    { type: 'separator' },
    { label: 'Open Lofi Study Timer', click: showMain },
    { label: 'Keep on top', type: 'checkbox', checked: prefs.miniTop !== false, click: (i) => { prefs.miniTop = i.checked; savePrefs(); if (alive(mini)) mini.setAlwaysOnTop(i.checked, 'floating'); } },
    { type: 'separator' },
    { label: 'Close mini timer', click: () => { if (alive(mini)) toggleMini(); } }
  ]).popup({ window: mini });
}

function toggleMini() {
  if (alive(mini)) { prefs.mini = false; mini.close(); } else { prefs.mini = true; createMini(); }
  savePrefs(); lastMenuKey = ''; refresh();
}

/* ---------- idle detection ---------- */
function idlePause(idleSec) {
  if (!(prefs.idle && S.run && S.ph === 'study')) return;
  S.run = false; // stop re-triggering until the page reports its new state
  toPage('pause', { idle: Math.round(idleSec) });
  if (Notification.isSupported()) {
    const n = new Notification({ title: 'Timer paused', body: 'You were away, so the study timer paused. Press start when you are back.', icon: ICON, silent: true });
    n.on('click', showMain); n.show();
  }
  refresh();
}

/* ---------- IPC from the page and the mini timer ---------- */
ipcMain.on('timer:update', (e, s) => {
  if (!trusted(e) || !s || typeof s !== 'object') return;
  const n = (v, d = 0) => (Number.isFinite(v) ? v : d);
  S = {
    ph: String(s.ph || 'idle').slice(0, 12), run: !!s.run, rem: Math.max(0, n(s.rem)), dur: Math.max(1, n(s.dur, 1)), endAt: n(s.endAt),
    round: n(s.round, 1), rounds: n(s.rounds, 1), strict: !!s.strict, label: String(s.label || '').slice(0, 60), sub: String(s.sub || '').slice(0, 60)
  };
  refresh();
});

ipcMain.on('timer:notify', (e, m) => {
  if (!trusted(e) || !m || typeof m !== 'object') return;
  if (Notification.isSupported()) {
    const n = new Notification({ title: String(m.title || 'Lofi Study Timer').slice(0, 80), body: String(m.body || '').slice(0, 200), icon: ICON, silent: true });
    n.on('click', showMain); n.show();
  }
  bringToFront();
});

ipcMain.handle('prefs:get', (e) => {
  if (!trusted(e)) return null;
  return { ...prefs, version: app.getVersion(), platform: process.platform, packaged: app.isPackaged };
});
ipcMain.handle('prefs:set', (e, p) => {
  if (!trusted(e)) return null;
  const c = cleanPrefs(p), loginChanged = 'login' in c || 'loginHidden' in c;
  Object.assign(prefs, c); savePrefs();
  if (loginChanged) applyLogin();
  refresh();
  return { ...prefs };
});
ipcMain.on('mini:toggle', (e) => { if (trusted(e)) toggleMini(); });
// Questions from the page are shown as the operating system's own dialog.
ipcMain.handle('dialog:confirm', async (e, d) => {
  if (!trusted(e) || !d || typeof d !== 'object') return false;
  const opts = { type: 'question', buttons: ['Continue', 'Cancel'], defaultId: 0, cancelId: 1, noLink: true, title: 'Lofi Study Timer',
    message: String(d.title || 'Are you sure?').slice(0, 120), detail: String(d.message || '').slice(0, 400) };
  const r = alive(win) ? await dialog.showMessageBox(win, opts) : await dialog.showMessageBox(opts);
  return r.response === 0;
});
// Make the system title bar, menus and dialogs follow the app's light / dark choice.
ipcMain.on('theme:set', (e, m) => { if (trusted(e) && ['light', 'dark', 'system'].includes(m)) { nativeTheme.themeSource = m; if (alive(win)) win.setBackgroundColor(bg()); } });
ipcMain.handle('update:check', (e) => (trusted(e) ? updater.check(true) : false));
ipcMain.on('mini:cmd', (e, c) => {
  if (!trusted(e)) return;
  if (c === 'toggle' || c === 'skip') command(c);
  else if (c === 'menu') miniMenu();
  else if (c === 'show') showMain();
  else if (c === 'close' && alive(mini)) toggleMini();
});

/* ---------- app lifecycle ---------- */
app.whenReady().then(async () => {
  if (!gotLock) return;
  if (!isMac) Menu.setApplicationMenu(null);
  await freshAfterUpdate();
  create(startHidden);
  createTray();
  if (prefs.mini) createMini();
  if (prefs.login) applyLogin(); // refresh the stored path after an update or move

  // Global shortcuts: work from any app.
  const reg = (acc, fn) => { try { globalShortcut.register(acc, fn); } catch (e) {} };
  reg('CommandOrControl+Shift+P', () => command('toggle'));
  reg('CommandOrControl+Shift+M', toggleMini);

  setInterval(() => { // idle detection
    if (!prefs.idle || !S.run || S.ph !== 'study') return;
    const idle = powerMonitor.getSystemIdleTime();
    if (idle >= prefs.idleMin * 60) idlePause(idle);
  }, 5000);
  powerMonitor.on('lock-screen', () => idlePause(0));

  updater.start();
  app.on('activate', () => showMain());
});
app.on('second-instance', () => showMain());
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => globalShortcut.unregisterAll());
// The window can be hidden in the tray, so closing it must not end the app by itself (see 'closed' above).
app.on('window-all-closed', () => {});
