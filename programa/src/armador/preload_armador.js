// Lo único que el armador puede pedirle al proceso principal: escribir un archivo del trabajo en
// curso, avisar el progreso y (0.12.0) leer y guardar las páginas del crudo de ese trabajo.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('mrArmador', {
  guardar: (jobId, rel, bytes) => ipcRenderer.invoke('armador:guardar', { jobId, rel, bytes }),
  progreso: (m) => ipcRenderer.send('armador:progreso', m),
  crudoLeer: (jobId, url) => ipcRenderer.invoke('armador:crudo-leer', { jobId, url }),
  crudoGuardar: (jobId, url, bytes) => ipcRenderer.invoke('armador:crudo-guardar', { jobId, url, bytes }),
});
