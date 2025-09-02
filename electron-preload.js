const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  showSaveDialog: (options) => ipcRenderer.invoke('show-save-dialog', options),
  showOpenDialog: (options) => ipcRenderer.invoke('show-open-dialog', options),
  writeFile: (filePath, content) => ipcRenderer.invoke('write-file', filePath, content),
  readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),

  // Navigation
  onNavigateTo: (callback) => ipcRenderer.on('navigate-to', callback),
  removeNavigateToListener: () => ipcRenderer.removeAllListeners('navigate-to'),

  // File opened from menu
  onFileOpened: (callback) => ipcRenderer.on('file-opened', callback),
  removeFileOpenedListener: () => ipcRenderer.removeAllListeners('file-opened'),

  // Platform detection
  platform: process.platform,
  
  // App info
  getVersion: () => ipcRenderer.invoke('get-app-version')
});

// Window controls for custom title bar (if needed)
contextBridge.exposeInMainWorld('windowControls', {
  minimize: () => ipcRenderer.invoke('window-minimize'),
  maximize: () => ipcRenderer.invoke('window-maximize'),
  close: () => ipcRenderer.invoke('window-close'),
  isMaximized: () => ipcRenderer.invoke('window-is-maximized')
});