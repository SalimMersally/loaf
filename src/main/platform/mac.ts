import { app } from 'electron';

import trayIcon1x from '../../../assets/icons/trayTemplate.png';
import trayIcon2x from '../../../assets/icons/trayTemplate@2x.png';
import { iconFrom } from './icon';
import type { Platform } from './platform';

export const macPlatform: Platform = {
  catWindowOptions: {
    // Let the paws hang over the Dock: by default macOS pushes windows back
    // inside the screen.
    enableLargerThanScreen: true,
  },

  // The cat's window level is above the Dock's, so the paws always stay on top.
  pawsCanOverlapBar: true,

  hideAppIcon() {
    // Makes Loaf an "accessory" app: no Dock icon, no menu bar, not in Cmd+Tab.
    app.dock?.hide();
  },

  keepOnTop(window) {
    // The 'screen-saver' level sits above the Dock.
    window.setAlwaysOnTop(true, 'screen-saver');
    // Show the cat on every Space, not only the one it opened on. Without
    // skipTransformProcessType, this call brings the Dock icon back.
    window.setVisibleOnAllWorkspaces(true, { skipTransformProcessType: true });
  },

  trayIcon() {
    const icon = iconFrom(trayIcon1x, trayIcon2x);
    // Black on transparent: macOS recolors it for light mode, dark mode and
    // while the menu is open.
    icon.setTemplateImage(true);
    return icon;
  },

  // macOS already opens the menu on a left click.
  openTrayMenuOnClick() {},
};
