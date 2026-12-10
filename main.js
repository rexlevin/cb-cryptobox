const { app, BrowserWindow, Menu, ipcMain, screen, shell } = require('electron');
const path = require('path');
const taskbar = require('./lib/taskbar');

if (process.platform === 'win32') {
    app.setAppUserModelId(taskbar.appUserModelId());
}

const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.1;

let mainWindow = null;
let rendererExitReady = false;
let forceClose = false;
let winStateStore = null;
let saveBoundsTimer = null;

function memoryStore() {
    const data = new Map();
    return {
        get: (key) => data.get(key),
        set: (key, value) => data.set(key, value)
    };
}

function loadWinStateStore() {
    if (!global.__CANBOX_CORE_PATH__ || !global.__CANBOX_ENV__) {
        console.error('[cb-cryptobox] canbox-core 未加载，窗口状态使用内存存储');
        return memoryStore();
    }
    const store = require(path.join(global.__CANBOX_CORE_PATH__, 'lib', 'store'));
    return store.getStore(
        global.__CANBOX_ENV__.appId,
        'winState',
        path.join(global.__CANBOX_ENV__.usersPath, 'data')
    );
}

function clampZoom(factor) {
    const value = Math.round(Number(factor) * 10) / 10;
    if (!Number.isFinite(value)) return 1;
    return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, value));
}

function currentZoom() {
    if (!mainWindow || mainWindow.isDestroyed()) return 1;
    return mainWindow.webContents.getZoomFactor();
}

function applyZoom(factor, persist) {
    if (!mainWindow || mainWindow.isDestroyed()) return 1;
    const zoom = clampZoom(factor);
    mainWindow.webContents.setZoomFactor(zoom);
    if (persist && winStateStore) winStateStore.set('zoom', zoom);
    mainWindow.webContents.send('cryptobox.zoom', zoom);
    return zoom;
}

function visibleBounds(saved) {
    if (!saved || !Number.isFinite(saved.width) || !Number.isFinite(saved.height)) return null;
    if (!Number.isFinite(saved.x) || !Number.isFinite(saved.y)) {
        return { width: saved.width, height: saved.height };
    }
    const visible = screen.getAllDisplays().some((display) => {
        const area = display.workArea;
        const overlapX = Math.max(0, Math.min(saved.x + saved.width, area.x + area.width) - Math.max(saved.x, area.x));
        const overlapY = Math.max(0, Math.min(saved.y + saved.height, area.y + area.height) - Math.max(saved.y, area.y));
        return overlapX >= 100 && overlapY >= 100;
    });
    return visible ? saved : { width: saved.width, height: saved.height };
}

function saveWindowState() {
    if (!mainWindow || mainWindow.isDestroyed() || !winStateStore) return;
    winStateStore.set('maximized', mainWindow.isMaximized());
    if (!mainWindow.isMaximized() && !mainWindow.isFullScreen()) {
        winStateStore.set('bounds', mainWindow.getBounds());
    }
}

function scheduleSaveWindowState() {
    if (saveBoundsTimer) clearTimeout(saveBoundsTimer);
    saveBoundsTimer = setTimeout(() => {
        saveBoundsTimer = null;
        saveWindowState();
    }, 300);
}

function sendAction(action) {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('cryptobox.action', action);
}

function registerShortcuts() {
    mainWindow.webContents.on('before-input-event', (event, input) => {
        if (input.type !== 'keyDown' || !input.control) return;
        const code = input.code;
        if (code === 'Equal' || code === 'NumpadAdd') {
            event.preventDefault();
            applyZoom(currentZoom() + ZOOM_STEP, true);
            return;
        }
        if (code === 'Minus' || code === 'NumpadSubtract') {
            event.preventDefault();
            applyZoom(currentZoom() - ZOOM_STEP, true);
            return;
        }
        if (code === 'Digit0' || code === 'Numpad0') {
            event.preventDefault();
            applyZoom(1, true);
            return;
        }
        if (code === 'KeyT') {
            event.preventDefault();
            sendAction('newTab');
            return;
        }
        if (code === 'KeyW') {
            event.preventDefault();
            sendAction('closeTab');
            return;
        }
        if (code === 'Tab') {
            event.preventDefault();
            sendAction(input.shift ? 'prevTab' : 'nextTab');
            return;
        }
        if (code === 'PageDown') {
            event.preventDefault();
            sendAction(input.shift ? 'moveTabNext' : 'nextTab');
            return;
        }
        if (code === 'PageUp') {
            event.preventDefault();
            sendAction(input.shift ? 'moveTabPrev' : 'prevTab');
            return;
        }
        if (code === 'KeyK') {
            event.preventDefault();
            sendAction('openOpPicker');
            return;
        }
        if (code === 'Comma') {
            event.preventDefault();
            sendAction('openSettings');
            return;
        }
        if (code === 'Enter') {
            event.preventDefault();
            sendAction('recomputeAll');
            return;
        }
        if (code === 'KeyC' && input.shift) {
            event.preventDefault();
            sendAction('copyOutput');
            return;
        }
        if (code === 'KeyQ') {
            event.preventDefault();
            mainWindow.close();
        }
    });
}

function createWindow() {
    const initial = visibleBounds(winStateStore.get('bounds'));
    const options = {
        width: initial ? initial.width : 1100,
        height: initial ? initial.height : 760,
        minWidth: 760,
        minHeight: 520,
        show: false,
        title: 'CryptoBox',
        icon: path.join(__dirname, 'logo.png'),
        backgroundColor: '#f5f5f5',
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    };
    if (initial && Number.isFinite(initial.x) && Number.isFinite(initial.y)) {
        options.x = initial.x;
        options.y = initial.y;
    }

    mainWindow = new BrowserWindow(options);
    rendererExitReady = false;
    forceClose = false;

    mainWindow.webContents.on('did-start-navigation', (_event, _url, isInPlace, isMainFrame) => {
        if (isMainFrame && !isInPlace) rendererExitReady = false;
    });
    mainWindow.webContents.on('did-fail-load', (_event, _code, _desc, _url, isMainFrame) => {
        if (isMainFrame) rendererExitReady = false;
    });
    mainWindow.webContents.on('render-process-gone', () => {
        rendererExitReady = false;
    });

    registerShortcuts();

    mainWindow.on('resize', scheduleSaveWindowState);
    mainWindow.on('move', scheduleSaveWindowState);
    mainWindow.on('maximize', scheduleSaveWindowState);
    mainWindow.on('unmaximize', scheduleSaveWindowState);

    mainWindow.once('ready-to-show', () => {
        if (winStateStore.get('maximized')) mainWindow.maximize();
        mainWindow.show();
        applyZoom(winStateStore.get('zoom') || 1, false);
    });

    mainWindow.on('close', (event) => {
        if (!mainWindow || mainWindow.isDestroyed()) return;
        saveWindowState();
        if (forceClose) return;
        if (!rendererExitReady || mainWindow.webContents.isCrashed()) {
            forceClose = true;
            return;
        }
        event.preventDefault();
        mainWindow.webContents.send('cryptobox.requestClose');
    });

    const isDev = process.env.NODE_ENV === 'development';
    if (isDev) {
        mainWindow.loadURL('http://localhost:5190');
        mainWindow.webContents.openDevTools({ mode: 'detach' });
    } else {
        mainWindow.loadFile(path.join(__dirname, 'build', 'index.html'));
    }
}

ipcMain.on('cryptobox.closeHandlerReady', (event) => {
    if (mainWindow && event.sender === mainWindow.webContents) rendererExitReady = true;
});

ipcMain.handle('cryptobox.performClose', (event) => {
    if (!mainWindow || mainWindow.isDestroyed() || event.sender !== mainWindow.webContents) {
        return { ok: false };
    }
    forceClose = true;
    mainWindow.close();
    return { ok: true };
});

ipcMain.handle('cryptobox.setZoom', (_event, factor) => applyZoom(factor, true));

ipcMain.handle('cryptobox.getZoom', () => currentZoom());

ipcMain.handle('cryptobox.openExternal', (_event, url) => {
    if (typeof url === 'string' && /^https?:\/\//.test(url)) {
        shell.openExternal(url);
        return true;
    }
    return false;
});

app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    winStateStore = loadWinStateStore();
    createWindow();
    taskbar.ensure();
});

app.on('window-all-closed', () => {
    app.quit();
});

app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
