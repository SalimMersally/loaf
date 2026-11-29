import trayIcon1x from '../../../assets/icons/tray.png';
import trayIcon2x from '../../../assets/icons/tray@2x.png';
import { shownBar } from '../bar/bar';
import { iconFrom } from './icon';
import type { Platform } from './platform';

/** Windows 11's taskbar height. It only sits at the bottom there. */
const HIDDEN_TASKBAR = { edge: 'bottom', thickness: 48 } as const;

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

  showInFront(window) {
    window.show();
    window.focus();
  },
};
