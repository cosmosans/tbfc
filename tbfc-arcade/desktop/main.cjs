const { app, BrowserWindow, dialog, Menu, net, protocol, session } = require('electron');
const path = require('node:path');
const { entry, assetURL } = require('./assets.cjs');

app.setName('Turf Burners Arcade');
// Keep Chromium storage independent of the install path, title and build number.
app.setPath('userData', path.join(app.getPath('appData'), 'TBFCArcade'));
protocol.registerSchemesAsPrivileged([{
  scheme: 'tbfc',
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true },
}]);

let game;
async function launch() {
  const root = path.join(app.isPackaged ? process.resourcesPath : __dirname, 'game');
  protocol.handle('tbfc', request => {
    const file = assetURL(root, request.url);
    if (!file || request.method !== 'GET') return new Response(null, { status: 404 });
    const range = request.headers.get('range');
    return net.fetch(file, range ? { headers: { Range: range } } : {});
  });
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, respond) => respond(false));
  Menu.setApplicationMenu(null);
  // Development launches use Electron's own executable and bundle icon.
  const devIcon = path.join(__dirname, process.platform === 'darwin' ? 'build/dock.png' : '../src/art/ground/crest.png');
  if (!app.isPackaged) app.dock?.setIcon(devIcon);
  game = new BrowserWindow({
    ...(!app.isPackaged && { icon: devIcon }),
    title: 'Turf Burners Arcade',
    width: 1280, height: 720, useContentSize: true,
    backgroundColor: '#000000', fullscreen: !process.argv.includes('--windowed'),
    webPreferences: {
      sandbox: true, contextIsolation: true, nodeIntegration: false,
      devTools: !app.isPackaged, autoplayPolicy: 'no-user-gesture-required',
    },
  });
  game.on('page-title-updated', event => event.preventDefault());
  const page = game.webContents;
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('will-frame-navigate', event => {
    // The game reloads itself between modes. Only the menu feed needs a subframe.
    const allowed = event.isMainFrame ? entry : entry + '?broadcast=1';
    if (event.url !== allowed) event.preventDefault();
  });
  page.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.isAutoRepeat) return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) {
      event.preventDefault();
      game.setFullScreen(!game.isFullScreen());
    } else if (process.platform === 'darwin' && input.meta && input.key.toLowerCase() === 'q') {
      app.quit();
    }
  });
  await game.loadURL(entry);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (!game || game.isDestroyed()) return;
    if (game.isMinimized()) game.restore();
    game.focus();
  });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(launch).catch(error => {
    dialog.showErrorBox('Could not start Turf Burners Arcade', error.message);
    app.quit();
  });
}
