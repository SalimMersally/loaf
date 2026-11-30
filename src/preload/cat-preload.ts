// Runs before the cat's page loads, and is the only code that can talk to
// both sides. It hands the page one small API (window.loaf) through
// contextBridge, and nothing else from Electron or Node.
import { contextBridge, ipcRenderer } from 'electron';

import type { CatApi } from '../shared/cat-api';
import { CHANNELS } from '../shared/channels';
import { settingsFeed } from './settings-feed';

const api: CatApi = {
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
  setClickable(clickable) {
    ipcRenderer.send(CHANNELS.setClickable, clickable);
  },
  sayNote() {
    ipcRenderer.send(CHANNELS.sayNote);
  },
  // invoke, unlike send, returns a promise: main's answer, here sent once
  // the cat has stopped walking.
  walkAway: (distance) => ipcRenderer.invoke(CHANNELS.walkAway, distance),
  walkHome: () => ipcRenderer.invoke(CHANNELS.walkHome),
  onSettingsChange: settingsFeed(),
};

contextBridge.exposeInMainWorld('loaf', api);
