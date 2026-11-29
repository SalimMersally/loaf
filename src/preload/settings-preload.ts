// Runs before the settings page loads. The page gets window.loafSettings:
// it can read and change settings, and nothing else.
import { contextBridge, ipcRenderer } from 'electron';

import { CHANNELS } from '../shared/channels';
import type { SettingsApi } from '../shared/settings-api';
import { settingsFeed } from './settings-feed';

const api: SettingsApi = {
  onSettingsChange: settingsFeed(),
  update(change) {
    ipcRenderer.send(CHANNELS.updateSettings, change);
  },
};

contextBridge.exposeInMainWorld('loafSettings', api);
