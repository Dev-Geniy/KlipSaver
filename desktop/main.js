/* KlipSaver для ПК: интерфейс из папки app, скачивание через yt-dlp и ffmpeg. */
'use strict';
const { app, BrowserWindow, protocol, shell, ipcMain, Menu, dialog, clipboard } = require('electron');
const { autoUpdater } = require('electron-updater');
const { spawn } = require('child_process');
const readline = require('readline');
const fs = require('fs');
const path = require('path');
const core = require('./core.js');
const engine = require('./engine.js');

const HOME = 'app://klipsaver/';
const ROOT = path.join(__dirname, 'app');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let win = null;
let job = null;
let pending = null;

app.setPath('userData', path.join(app.getPath('appData'), 'klipsaver'));
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

const bin = () => path.join(app.getPath('userData'), 'bin');
const settingsFile = () => path.join(app.getPath('userData'), 'settings.json');
const folder = () => {
  try { const d = JSON.parse(fs.readFileSync(settingsFile(), 'utf8')).dir; if (fs.existsSync(d)) return d; } catch (e) {}
  return app.getPath('downloads');
};
const ffmpegPath = () => require('ffmpeg-static').replace('app.asar', 'app.asar.unpacked');
const send = (channel, data) => { if (win) win.webContents.send(channel, data); };
const trusted = (e) => win && e.senderFrame === win.webContents.mainFrame && e.senderFrame.url.startsWith(HOME);
const handle = (name, fn) => ipcMain.handle(name, (e, ...a) => { if (!trusted(e)) throw new Error('Отказано'); return fn(...a); });

async function serve(request) {
  const url = new URL(request.url);
  const name = decodeURIComponent(url.pathname);
  const file = path.join(ROOT, name === '/' ? 'index.html' : name);
  if (url.host !== 'klipsaver' || !file.startsWith(ROOT + path.sep)) return new Response('', { status: 404 });
  try {
    return new Response(await fs.promises.readFile(file), { headers: { 'Content-Type': (TYPES[path.extname(file)] || 'text/plain') + '; charset=utf-8' } });
  } catch (e) { return new Response('', { status: 404 }); }
}

// Запускает yt-dlp без оболочки; Electron в режиме Node решает JS-задачи YouTube.
function run(list, onLine) {
  const child = spawn(engine.file(bin()), list, {
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' },
    detached: process.platform !== 'win32', windowsHide: true,
  });
  let errors = '';
  readline.createInterface({ input: child.stdout }).on('line', onLine);
  child.stderr.on('data', (d) => { errors = (errors + d).slice(-8000); });
  const done = new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(core.explain(errors)))));
  });
  return { child, done };
}

function kill(child) {
  if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true });
  else try { process.kill(-child.pid, 'SIGTERM'); } catch (e) {}
}

async function ready() {
  if (!fs.existsSync(engine.file(bin()))) { send('status', 'Первый запуск: загружаю движок (несколько десятков МБ)…'); await engine.install(bin()); }
}

async function download(options) {
  if (job) throw new Error('Дождитесь окончания текущей загрузки');
  const current = job = { child: null, cancelled: false };
  let file = '';
  try {
    const list = core.args({ ...options, dir: folder(), ffmpeg: ffmpegPath(), node: process.execPath });
    await ready();
    if (current.cancelled) return { cancelled: true };
    send('status', 'Получаю информацию о видео…');
    const started = run(list, (line) => {
      const event = core.parseLine(line);
      if (!event) return;
      if (event.type === 'file') file = event.file; else send('progress', event);
    });
    current.child = started.child;
    await started.done;
    current.file = file;
    lastFile = file;
    return { file, name: path.basename(file) };
  } catch (e) {
    if (current.cancelled) return { cancelled: true };
    return { error: e.message };
  } finally { job = null; }
}
let lastFile = '';

function openLink(url) { if (url) { pending = url; send('link', url); } }
const linkFrom = (argv) => argv.map(core.fromProtocol).find(Boolean);

function createWindow() {
  win = new BrowserWindow({
    width: 980, height: 760, minWidth: 380, minHeight: 480, backgroundColor: '#ffffff', title: 'KlipSaver', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const outside = (url) => { if (/^(https?|mailto):/i.test(url)) shell.openExternal(url); };
  win.webContents.setWindowOpenHandler(({ url }) => { outside(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(HOME)) { e.preventDefault(); outside(url); } });
  win.on('closed', () => { win = null; });
  win.loadURL(HOME);
}

function setup() {
  handle('download', download);
  handle('cancel', () => { if (job) { job.cancelled = true; if (job.child) kill(job.child); } });
  handle('folder', () => folder());
  handle('chooseFolder', async () => {
    const r = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'], defaultPath: folder() });
    if (!r.canceled) fs.writeFileSync(settingsFile(), JSON.stringify({ dir: r.filePaths[0] }));
    return folder();
  });
  // Открываем только то, что сами скачали: путь из окна не принимается.
  handle('showFile', () => { if (lastFile && fs.existsSync(lastFile)) shell.showItemInFolder(lastFile); else shell.openPath(folder()); });
  handle('paste', () => clipboard.readText().slice(0, 2000));
  handle('pending', () => { const url = pending; pending = null; return url; });
  handle('updateEngine', async () => {
    if (job) return 'Сначала дождитесь окончания загрузки';
    try { await engine.install(bin()); return 'Движок обновлён'; } catch (e) { return e.message; }
  });
  handle('installUpdate', () => autoUpdater.downloadUpdate().then(() => autoUpdater.quitAndInstall()));
  autoUpdater.autoDownload = false;
  autoUpdater.on('update-available', (u) => send('update', u.version));
  autoUpdater.on('error', () => {});
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (e, argv) => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
    openLink(linkFrom(argv));
  });
  app.whenReady().then(() => {
    protocol.handle('app', serve);
    app.setAsDefaultProtocolClient('klipsaver');
    Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }]) : null);
    pending = linkFrom(process.argv) || null;
    setup();
    createWindow();
    if (app.isPackaged && (process.platform === 'win32' || process.env.APPIMAGE)) autoUpdater.checkForUpdates().catch(() => {});
  });
  app.on('window-all-closed', () => { if (job && job.child) kill(job.child); app.quit(); });
}
