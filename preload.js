const { contextBridge, ipcRenderer, clipboard } = require('electron');
const path = require('path');
const pkg = require(path.join(__dirname, 'package.json'));

const coreReady = ipcRenderer
    .invoke('canbox.misc.hello')
    .then(() => true)
    .catch(() => {
        console.error('[cb-cryptobox] canbox-core 未加载');
        return false;
    });

contextBridge.exposeInMainWorld('api', {
    coreReady,
    storeGet: (namespace, key) => ipcRenderer.invoke('canbox.store.get', namespace, key),
    storeSet: (namespace, key, value) => ipcRenderer.invoke('canbox.store.set', namespace, key, value),
    clipboardRead: () => clipboard.readText(),
    clipboardWrite: (text) => clipboard.writeText(String(text)),
    closeReady: () => ipcRenderer.send('cryptobox.closeHandlerReady'),
    performClose: () => ipcRenderer.invoke('cryptobox.performClose'),
    onRequestClose: (callback) => ipcRenderer.on('cryptobox.requestClose', () => callback()),
    onAction: (callback) => ipcRenderer.on('cryptobox.action', (_event, action) => callback(action)),
    onZoom: (callback) => ipcRenderer.on('cryptobox.zoom', (_event, zoom) => callback(zoom)),
    getZoom: () => ipcRenderer.invoke('cryptobox.getZoom'),
    setZoom: (zoom) => ipcRenderer.invoke('cryptobox.setZoom', zoom),
    openExternal: (url) => ipcRenderer.invoke('cryptobox.openExternal', url),
    getVersion: () => pkg.version
});
