import trayIcon1x from '../../../assets/icons/tray.png';
import trayIcon2x from '../../../assets/icons/tray@2x.png';
import { iconFrom } from './icon';
import type { Platform } from './platform';

export const windowsPlatform: Platform = {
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
};
