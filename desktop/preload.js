// Tells the page it runs inside the desktop program.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('DESKTOP', { version: ipcRenderer.sendSync('app-version'), platform: process.platform, asr: ipcRenderer.sendSync('asr-ready'), tts: ipcRenderer.sendSync('tts-ready') });
