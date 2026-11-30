import { BrowserWindow, ipcMain } from 'electron';

import { CHANNELS } from '../shared/channels';
import { loadPage, preloadPath } from './pages';
import type { Platform } from './platform/platform';
import type { SettingsStore } from './settings-store';

/**
 * The Settings window: a normal window, one at a time. Closing it really
 * closes it; opening it again makes a new one.
 */
export class SettingsWindow {
  private window: BrowserWindow | undefined;

  constructor(
    private readonly platform: Platform,
    private readonly store: SettingsStore,
  ) {
    // Only the settings page may change settings, and main checks every
    // change before applying it (SettingsStore.update).
    ipcMain.on(CHANNELS.updateSettings, (event, change: unknown) => {
      if (this.window && event.sender === this.window.webContents) {
        this.store.update(change);
      }
    });
    store.onChange((settings) => {
      this.window?.webContents.send(CHANNELS.settings, settings);
    });
  }

  /** Opens the window, or brings it forward if it's already open. */
  open(): void {
    if (this.window) {
      this.platform.showInFront(this.window);
      return;
    }

    const window = new BrowserWindow({
      title: 'Loaf Settings',
      width: 300,
      height: 450,
      useContentSize: true,
      resizable: false,
      fullscreenable: false,
      maximizable: false,
      show: false,
      webPreferences: { preload: preloadPath('settings-preload') },
    });
    this.window = window;
    // Windows gives every window Electron's File / Edit / View menu bar.
    window.removeMenu();

    window.webContents.on('did-finish-load', () => {
      window.webContents.send(CHANNELS.settings, this.store.current);
    });
    window.once('ready-to-show', () => this.platform.showInFront(window));
    window.on('closed', () => {
      this.window = undefined;
    });
    loadPage(window, 'settings.html');
  }
}
