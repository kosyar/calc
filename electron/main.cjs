const path = require('node:path');
const { app, BrowserWindow, Menu, screen, session } = require('electron');

// Allow Web Audio playback immediately without blocking on first gesture in desktop mode
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createMainWindow() {
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([{ role: 'appMenu' }, { role: 'editMenu' }, { role: 'windowMenu' }])
    );
  } else {
    Menu.setApplicationMenu(null);
  }

  const { width: workW, height: workH } = screen.getPrimaryDisplay().workAreaSize;
  const width = Math.min(1220, workW);
  const height = Math.min(820, workH);

  const win = new BrowserWindow({
    width,
    height,
    minWidth: 760,
    minHeight: 600,
    useContentSize: true,
    show: false,
    backgroundColor: '#081542',
    icon: path.join(__dirname, 'icon.png'),
    title: '[tty1] 1С:ПОЗОР-КАЛЬКУЛЯТОР 7.7 (Electron)',
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      devTools: Boolean(process.env.VITE_DEV_SERVER_URL)
    }
  });

  win.once('ready-to-show', () => {
    // Maximize when screen height is tight so the full TTY layout is visible immediately
    if (workH < 900 || workW < 1260) {
      win.maximize();
    }
    win.show();
  });

  // Strict sandbox: forbid opening external windows or navigating away
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (event, targetUrl) => {
    const devUrl = process.env.VITE_DEV_SERVER_URL;
    if (devUrl && targetUrl.startsWith(devUrl)) return;
    if (targetUrl.startsWith('file://')) return;
    event.preventDefault();
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist-web', 'index.html'));
  }
}

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => {
    callback(false);
  });

  createMainWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
