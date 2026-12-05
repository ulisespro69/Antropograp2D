const { app, BrowserWindow, Menu, ipcMain, protocol, screen, shell } = require('electron');
const fs = require('fs');
const path = require('path');

const APP_SCHEME = 'app';
const APP_HOST = 'antropograp2d.local';
const DIST_DIR = path.resolve(__dirname, '..', 'dist');
const SPLASH_MIN_MS = 1400;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.wasm': 'application/wasm',
};

protocol.registerSchemesAsPrivileged([
  {
    scheme: APP_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);

function getAppIconPath() {
  const iconPath = path.resolve(
    __dirname,
    'resources',
    process.platform === 'win32' ? 'icon.ico' : 'icon.png'
  );
  return fs.existsSync(iconPath) ? iconPath : undefined;
}

function resolveDistFile(requestUrl) {
  const url = new URL(requestUrl);
  let relPath = decodeURIComponent(url.pathname || '/');
  if (relPath === '/' || relPath === '') {
    relPath = '/index.html';
  }
  const safePath = path.normalize(relPath).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(DIST_DIR, safePath);

  if (fullPath.startsWith(DIST_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return fullPath;
  }

  return path.join(DIST_DIR, 'index.html');
}

function buildAppMenu() {
  if (process.platform === 'darwin') {
    const template = [
      {
        label: app.name,
        submenu: [
          { role: 'about', label: 'Acerca de Antropograp2D' },
          { type: 'separator' },
          { role: 'hide', label: 'Ocultar' },
          { role: 'hideOthers', label: 'Ocultar otros' },
          { role: 'unhide', label: 'Mostrar todo' },
          { type: 'separator' },
          { role: 'quit', label: 'Salir' },
        ],
      },
      {
        label: 'Edición',
        submenu: [
          { role: 'undo', label: 'Deshacer' },
          { role: 'redo', label: 'Rehacer' },
          { type: 'separator' },
          { role: 'cut', label: 'Cortar' },
          { role: 'copy', label: 'Copiar' },
          { role: 'paste', label: 'Pegar' },
          { role: 'selectAll', label: 'Seleccionar todo' },
        ],
      },
      {
        label: 'Vista',
        submenu: [
          { role: 'reload', label: 'Recargar' },
          { role: 'resetZoom', label: 'Zoom normal' },
          { role: 'zoomIn', label: 'Acercar' },
          { role: 'zoomOut', label: 'Alejar' },
          { type: 'separator' },
          { role: 'togglefullscreen', label: 'Pantalla completa' },
        ],
      },
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  } else {
    Menu.setApplicationMenu(null);
  }
}

function createSplashWindow(iconPath) {
  const splashWin = new BrowserWindow({
    width: 620,
    height: 380,
    frame: false,
    resizable: false,
    movable: true,
    center: true,
    backgroundColor: '#ffffff',
    show: false,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, 'splash-preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  splashWin.loadFile(path.join(__dirname, 'splash.html'));
  splashWin.once('ready-to-show', () => {
    if (!splashWin.isDestroyed()) {
      splashWin.show();
    }
  });
  return splashWin;
}

function createMainWindow() {
  const workArea = screen.getPrimaryDisplay().workAreaSize;
  const targetWidth = Math.min(1360, workArea.width);
  const targetHeight = Math.min(860, workArea.height);
  const iconPath = getAppIconPath();

  const splashWin = createSplashWindow(iconPath);
  const splashOpenedAt = Date.now();
  let mainReady = false;
  let userSkipped = false;
  let revealed = false;

  const win = new BrowserWindow({
    width: targetWidth,
    height: targetHeight,
    minWidth: Math.min(960, workArea.width),
    minHeight: Math.min(640, workArea.height),
    title: 'Antropograp2D',
    backgroundColor: '#ffffff',
    autoHideMenuBar: true,
    show: false,
    icon: iconPath,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const revealMainWindow = () => {
    if (revealed || win.isDestroyed()) return;
    revealed = true;
    win.show();
    win.focus();
    if (splashWin && !splashWin.isDestroyed()) {
      splashWin.close();
    }
  };

  let minDelayTimer = null;

  const tryReveal = () => {
    if (revealed || !mainReady) return;
    const elapsed = Date.now() - splashOpenedAt;
    if (userSkipped || elapsed >= SPLASH_MIN_MS) {
      if (minDelayTimer) {
        clearTimeout(minDelayTimer);
        minDelayTimer = null;
      }
      revealMainWindow();
    } else if (!minDelayTimer) {
      minDelayTimer = setTimeout(revealMainWindow, SPLASH_MIN_MS - elapsed);
    }
  };

  const handleSkip = () => {
    userSkipped = true;
    tryReveal();
  };
  ipcMain.once('splash:skip', handleSkip);

  win.once('ready-to-show', () => {
    mainReady = true;
    tryReveal();
  });

  win.on('closed', () => {
    if (minDelayTimer) clearTimeout(minDelayTimer);
    ipcMain.removeListener('splash:skip', handleSkip);
    if (splashWin && !splashWin.isDestroyed()) {
      splashWin.close();
    }
  });

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://')) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  const devUrl = process.env.ELECTRON_START_URL;
  if (devUrl) {
    const separator = devUrl.includes('?') ? '&' : '?';
    win.loadURL(`${devUrl}${separator}desktopSplash=1`);
  } else {
    win.loadURL(`${APP_SCHEME}://${APP_HOST}/index.html?desktopSplash=1`);
  }
}

app.setName('Antropograp2D');
if (process.platform === 'win32') {
  app.setAppUserModelId('com.antropograp2d.isak');
}

app.whenReady().then(() => {
  protocol.handle(APP_SCHEME, (request) => {
    try {
      const reqUrl = new URL(request.url);
      if (reqUrl.pathname === '/registerSW.js' || reqUrl.pathname === '/sw.js') {
        return new Response('// Service worker disabled in desktop app\n', {
          status: 200,
          headers: { 'Content-Type': 'application/javascript; charset=utf-8' },
        });
      }

      const filePath = resolveDistFile(request.url);
      if (!fs.existsSync(filePath)) {
        return new Response('Not Found', { status: 404 });
      }
      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const data = fs.readFileSync(filePath);
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': String(data.byteLength),
        },
      });
    } catch {
      return new Response('Internal Error', { status: 500 });
    }
  });

  buildAppMenu();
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
