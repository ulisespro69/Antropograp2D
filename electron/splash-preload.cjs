const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronSplash', {
  skip: () => ipcRenderer.send('splash:skip'),
});
