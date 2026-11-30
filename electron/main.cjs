const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { resolveCustomerBase } = require('./lan.cjs');
ipcMain.handle('dekas:customer-base', (_event, value) => resolveCustomerBase(value));
const dev = process.argv.includes('--dev') && !app.isPackaged;
function createWindow() {
  const win = new BrowserWindow({ width: 1440, height: 940, minWidth: 1000, minHeight: 700, title: 'Dekas — Restoran yönetimi', backgroundColor: '#f7f8fa', autoHideMenuBar: true, show: false, icon: path.join(__dirname, '../assets/brand/dekas.ico'), webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, preload: path.join(__dirname, 'preload.cjs') } });
  const entry = dev ? 'http://127.0.0.1:5173/' : pathToFileURL(path.join(__dirname, '../dist/index.html')).href;
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, url) => { if (url !== entry) event.preventDefault(); });
  win.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  win.once('ready-to-show', () => win.show());
  win.loadURL(entry);
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
  });
  app.whenReady().then(createWindow);
}
app.on('window-all-closed', () => app.quit());
