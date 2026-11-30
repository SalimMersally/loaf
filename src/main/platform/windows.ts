import { app } from 'electron';
import path from 'node:path';

import trayIcon1x from '../../../assets/icons/tray.png';
import trayIcon2x from '../../../assets/icons/tray@2x.png';
import { shownBar } from '../bar/bar';
import { iconFrom } from './icon';
import type { Platform } from './platform';

/** Windows 11's taskbar height. It only sits at the bottom there. */
const HIDDEN_TASKBAR = { edge: 'bottom', thickness: 48 } as const;

/**
 * The installer keeps each version in its own folder (app-1.0.0\Loaf.exe)
 * next to Update.exe, which starts whichever version is current. Login
 * starts Update.exe, so it still works after a reinstall.
 */
function loginItem(openAtLogin: boolean): Electron.Settings {
  const exe = path.basename(process.execPath);
  return {
    openAtLogin,
    path: path.resolve(path.dirname(process.execPath), '..', 'Update.exe'),
    // No quotes of our own: Electron quotes arguments itself, and extra ones
    // reach Update.exe as part of the name, which it then can't find.
    args: ['--processStart', exe],
  };
}

export const windowsPlatform: Platform = {
  async probeBar(display) {
    const taskbar = shownBar(display);
    return taskbar
      ? { ...taskbar, autoHides: false }
      : { ...HIDDEN_TASKBAR, autoHides: true };
  },

  // A Windows 11 taskbar can't be moved or resized, and turning auto-hide
  // on or off changes the work area, which already fires a screen event.
  watchBarSettings() {},

  catWindowOptions: {
    // No taskbar button.
    skipTaskbar: true,
    // A Windows "tool window", which also keeps it out of Alt+Tab.
    type: 'toolbar',
  },

  // The taskbar is "always on top" too, and Windows brings it back in front
  // whenever another app is clicked, which would hide the paws.
  pawsCanOverlapBar: false,

  // Nothing app-level to hide on Windows: catWindowOptions already covers it.
  hideAppIcon() {},

  keepOnTop(window) {
    // The 'screen-saver' level sits above the taskbar.
    window.setAlwaysOnTop(true, 'screen-saver');
  },

  trayIcon() {
    return iconFrom(trayIcon1x, trayIcon2x);
  },

  openTrayMenuOnClick(tray) {
    // Windows only opens the menu on a right-click by default.
    tray.on('click', () => tray.popUpContextMenu());
  },

  startAtLogin(on) {
    app.setLoginItemSettings(loginItem(on));
  },

  cleanUpOnUninstall() {
    if (process.argv.includes('--squirrel-uninstall')) {
      app.setLoginItemSettings(loginItem(false));
    }
  },

  showInFront(window) {
    window.show();
    window.focus();
  },
};
