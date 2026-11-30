import { app } from 'electron';

import trayIcon1x from '../../../assets/icons/trayTemplate.png';
import trayIcon2x from '../../../assets/icons/trayTemplate@2x.png';
import { shownBar } from '../bar/bar';
import { iconFrom } from './icon';
import {
  dockSpan,
  dockThickness,
  readDockSettings,
  watchDockPreferences,
} from './mac-dock';
import type { Platform } from './platform';

export const macPlatform: Platform = {
  async probeBar(display) {
    const dock = await readDockSettings();
    // A Dock at the bottom covers only the middle of the edge.
    const span = dock.edge === 'bottom' ? dockSpan(dock, display) : undefined;
    // The gap at the top is the menu bar, never the Dock.
    const shown = shownBar(display, 'top');
    return shown
      ? { ...shown, autoHides: false, span }
      : {
          edge: dock.edge,
          thickness: dockThickness(dock),
          autoHides: true,
          span,
        };
  },

  watchBarSettings(onChange) {
    watchDockPreferences(onChange);
  },

  catWindowOptions: {
    // Let the paws hang over the Dock: by default macOS pushes windows back
    // inside the screen.
    enableLargerThanScreen: true,
    // The cat's window is never active, and macOS would otherwise spend the
    // first click on activating it instead of passing it to the page.
    acceptFirstMouse: true,
    // A non-activating panel: clicking it doesn't make Loaf the active app.
    type: 'panel',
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

  startAtLogin(on) {
    app.setLoginItemSettings({ openAtLogin: on });
  },

  // Deleting the .app is the uninstall, and macOS drops its login item.
  cleanUpOnUninstall() {},

  showInFront(window) {
    window.show();
    // Loaf is an accessory app (no Dock icon), which macOS doesn't bring to
    // the front by itself.
    app.focus({ steal: true });
    window.focus();
  },
};
