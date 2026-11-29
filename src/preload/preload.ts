// Runs before the cat's page loads, and is the only code that can talk to
// both sides. It hands the page one small API (window.loaf) through
// contextBridge, and nothing else from Electron or Node.
import { contextBridge, ipcRenderer } from 'electron';

import { CHANNELS, type LoafApi } from '../shared/loaf-api';

const api: LoafApi = {
  onHop(listener) {
    // The IPC event itself isn't passed on: it would give the page a way
    // back into Electron.
    ipcRenderer.on(CHANNELS.hop, () => listener());
  },
  dragTo(x) {
    ipcRenderer.send(CHANNELS.dragTo, x);
  },
  dragEnded() {
    ipcRenderer.send(CHANNELS.dragEnded);
  },
};

contextBridge.exposeInMainWorld('loaf', api);
