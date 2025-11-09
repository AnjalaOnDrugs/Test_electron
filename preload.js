const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getConfig: () => ipcRenderer.invoke('get-config'),
  initializeAPI: (apiKey) => ipcRenderer.invoke('initialize-api', apiKey),
  selectSourceFolder: () => ipcRenderer.invoke('select-source-folder'),
  selectDestinationFolder: () => ipcRenderer.invoke('select-destination-folder'),
  getImages: (folderPath) => ipcRenderer.invoke('get-images', folderPath),
  createCategory: (destinationPath, categoryName) => ipcRenderer.invoke('create-category', destinationPath, categoryName),
  analyzeImage: (imagePath, categoryDescription) => ipcRenderer.invoke('analyze-image', imagePath, categoryDescription),
  copyImage: (sourcePath, destinationFolder, fileName) => ipcRenderer.invoke('copy-image', sourcePath, destinationFolder, fileName),
  getAllViewerImages: (source, dest) => ipcRenderer.invoke('get-all-viewer-images', source, dest),
  openImagePopup: (imagePath) => ipcRenderer.invoke('open-image-popup', imagePath)
});