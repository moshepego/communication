// מדברים וקוראים בקלות: the desktop program.
// The program itself is the page in app/index.html; this file gives it a window, a menu,
// files inside the program (fonts, the AI library), backups to a file, and updates.
const { app, BrowserWindow, Menu, protocol, net, shell, session, dialog, ipcMain, nativeTheme } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const NAME = 'מדברים וקוראים בקלות';
const SITE = 'https://github.com/moshepego/communication';
const APP_DIR = path.join(__dirname, 'app');
const HOME = 'app://app/index.html';

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

let win = null;
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

/* the window opens where it was last closed */
const BOUNDS = () => path.join(app.getPath('userData'), 'window.json');
function readBounds() { try { return JSON.parse(fs.readFileSync(BOUNDS(), 'utf8')); } catch { return null; } }
function keepBounds() {
  if (!win) return;
  try { fs.writeFileSync(BOUNDS(), JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized() })); } catch { /* not important */ }
}

/* only the program's own files, and the AI service when a key is set */
const ALLOWED = [/^app:/, /^file:/, /^data:/, /^blob:/, /^devtools:/, /^chrome-extension:/, /^https:\/\/api\.anthropic\.com\//];

function createWindow() {
  const b = readBounds();
  win = new BrowserWindow({
    width: b?.width || 1280, height: b?.height || 860, x: b?.x, y: b?.y,
    minWidth: 380, minHeight: 520, title: NAME, show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#131314' : '#F8FAFD',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, autoplayPolicy: 'no-user-gesture-required', spellcheck: false }
  });
  if (b?.max) win.maximize();
  win.once('ready-to-show', () => win.show());
  win.on('close', keepBounds);
  win.on('closed', () => { win = null; });

  /* a link to a site opens in the browser; a blank window (printing a letter) opens here */
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!url || url === 'about:blank') return { action: 'allow', overrideBrowserWindowOptions: { title: NAME, autoHideMenuBar: true, icon: path.join(__dirname, 'assets', 'icon.png') } };
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (url.startsWith('app://')) return;
    e.preventDefault();
    if (/^https?:\/\//.test(url)) shell.openExternal(url);
  });
  win.loadURL(HOME);
}

function go(hash) { if (win) win.webContents.executeJavaScript(`location.hash=${JSON.stringify(hash)}`).catch(() => {}); }

function buildMenu() {
  const mac = process.platform === 'darwin';
  const tpl = [
    ...(mac ? [{ label: NAME, submenu: [{ role: 'about', label: 'אודות' }, { type: 'separator' }, { role: 'hide', label: 'הסתרה' }, { role: 'quit', label: 'יציאה' }] }] : []),
    { label: 'קובץ', submenu: [
      { label: 'דף הבית', accelerator: 'CmdOrCtrl+H', click: () => go('#/') },
      { label: 'תרגול היום', accelerator: 'CmdOrCtrl+T', click: () => go('#/today') },
      { label: 'התקדמות', accelerator: 'CmdOrCtrl+P', click: () => go('#/progress') },
      { label: 'הילדים, גיבוי ושחזור', accelerator: 'CmdOrCtrl+B', click: () => go('#/kids') },
      { type: 'separator' },
      mac ? { role: 'close', label: 'סגירת החלון' } : { role: 'quit', label: 'יציאה' }
    ] },
    { label: 'עריכה', submenu: [
      { role: 'undo', label: 'ביטול' }, { role: 'redo', label: 'חזרה' }, { type: 'separator' },
      { role: 'cut', label: 'גזירה' }, { role: 'copy', label: 'העתקה' }, { role: 'paste', label: 'הדבקה' }, { role: 'selectAll', label: 'בחירת הכול' }
    ] },
    { label: 'תצוגה', submenu: [
      { role: 'zoomIn', label: 'הגדלה' }, { role: 'zoomOut', label: 'הקטנה' }, { role: 'resetZoom', label: 'גודל רגיל' },
      { type: 'separator' }, { role: 'togglefullscreen', label: 'מסך מלא' }, { role: 'reload', label: 'טעינה מחדש' }
    ] },
    { label: 'עזרה', submenu: [
      { label: 'בדיקת עדכונים', click: () => checkUpdates(true) },
      { label: 'האתר של התוכנה', click: () => shell.openExternal(SITE) },
      { type: 'separator' },
      { label: 'אודות', click: () => dialog.showMessageBox(win, { type: 'info', title: 'אודות', message: NAME, detail: `גרסה ${app.getVersion()}\nתרגול דיבור, שפה וקריאה בעברית לילדים.\nהתוכנה מיועדת לתרגול בבית ובחדר, ואינה מחליפה אבחון או טיפול של קלינאי תקשורת.\n\nהקשבה: Ozen-v1 (Apache 2.0), ivrit.ai\nקריין: piper-he-noa מאת thewh1teagle, בהנמכת הגובה, ו־ReNikud (CC BY 4.0)`, buttons: ['סגירה'] }) }
    ] }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

/* updates: from the program's releases on GitHub (Windows and Linux AppImage) */
let updater = null;
function canAutoUpdate() { return app.isPackaged && (process.platform === 'win32' || (process.platform === 'linux' && process.env.APPIMAGE)); }
function checkUpdates(manual) {
  if (!canAutoUpdate()) {
    if (manual) dialog.showMessageBox(win, { type: 'info', title: 'עדכונים', message: 'בגרסה הזאת מעדכנים מהאתר.', detail: 'בדף "Releases" של התוכנה תמיד נמצאת הגרסה האחרונה.', buttons: ['לפתוח את האתר', 'סגירה'] })
      .then(r => { if (r.response === 0) shell.openExternal(SITE + '/releases/latest'); });
    return;
  }
  if (!updater) {
    updater = require('electron-updater').autoUpdater;
    updater.autoDownload = true;
    updater.autoInstallOnAppQuit = true;
    updater.on('update-downloaded', info => {
      dialog.showMessageBox(win, { type: 'info', title: 'עדכון', message: `גרסה ${info.version} מוכנה.`, detail: 'אפשר להפעיל מחדש עכשיו, או שהעדכון יותקן כשסוגרים את התוכנה.', buttons: ['להפעיל מחדש עכשיו', 'אחר כך'], defaultId: 0 })
        .then(r => { if (r.response === 0) updater.quitAndInstall(); });
    });
  }
  updater.removeAllListeners('update-not-available'); updater.removeAllListeners('update-available'); updater.removeAllListeners('error');
  if (manual) {
    updater.once('update-not-available', () => dialog.showMessageBox(win, { type: 'info', title: 'עדכונים', message: 'יש לכם את הגרסה האחרונה.', buttons: ['סגירה'] }));
    updater.once('update-available', i => dialog.showMessageBox(win, { type: 'info', title: 'עדכונים', message: `נמצאה גרסה ${i.version}. היא יורדת ברקע, ונודיע כשהיא מוכנה.`, buttons: ['סגירה'] }));
    updater.once('error', () => dialog.showMessageBox(win, { type: 'warning', title: 'עדכונים', message: 'לא הצלחנו לבדוק עדכונים.', detail: 'כנראה אין חיבור לאינטרנט. התוכנה עובדת גם בלי חיבור.', buttons: ['סגירה'] }));
  } else updater.on('error', () => {});
  updater.checkForUpdates().catch(() => {});
}

ipcMain.on('app-version', e => { e.returnValue = app.getVersion(); });
ipcMain.on('asr-ready', e => { e.returnValue = ['worker.mjs', 'model/onnx/encoder_model_fp16.onnx', 'model/onnx/decoder_model_merged.onnx'].every(f => fs.existsSync(path.join(APP_DIR, 'asr', f))); });
ipcMain.on('tts-ready', e => { e.returnValue = ['worker.mjs', 'voice.onnx', 'plain.onnx'].every(f => fs.existsSync(path.join(APP_DIR, 'tts', f))); });

/* the page is isolated (these headers), so the speech model may use several processor cores */
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const ISOLATED = { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin' };

app.whenReady().then(() => {
  protocol.handle('app', async req => {
    const u = new URL(req.url);
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(APP_DIR, p));
    if (!file.startsWith(APP_DIR + path.sep)) return new Response('not found', { status: 404 });
    if (!fs.existsSync(file)) return new Response('not found', { status: 404 });
    const res = await net.fetch(pathToFileURL(file).toString());
    return new Response(res.body, { status: res.status, headers: { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', ...ISOLATED } });
  });
  const ses = session.defaultSession;
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(['media', 'clipboard-sanitized-write', 'speaker-selection'].includes(perm)));
  ses.setPermissionCheckHandler((wc, perm) => ['media', 'clipboard-sanitized-write', 'speaker-selection'].includes(perm));
  ses.webRequest.onBeforeRequest((d, cb) => cb({ cancel: !ALLOWED.some(r => r.test(d.url)) }));
  ses.on('will-download', (e, item) => {
    item.setSaveDialogOptions({ title: 'שמירת גיבוי', defaultPath: path.join(app.getPath('documents'), item.getFilename()) });
    /* the page tells the person, and remembers the day of the last backup */
    item.once('done', (ev, state) => { if (win) win.webContents.executeJavaScript(`bkDone(${state === 'completed'})`).catch(() => {}); });
  });
  buildMenu();
  createWindow();
  setTimeout(() => checkUpdates(false), 8000);
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (!win) createWindow(); });
