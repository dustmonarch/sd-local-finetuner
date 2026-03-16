const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: (opts) => ipcRenderer.invoke('dialog:openFile', opts),
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  saveDirectory: () => ipcRenderer.invoke('dialog:saveDirectory'),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
});
