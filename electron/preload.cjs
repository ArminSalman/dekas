const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('dekasNetwork', {
  resolveCustomerBase: value => ipcRenderer.invoke('dekas:customer-base', value),
});
