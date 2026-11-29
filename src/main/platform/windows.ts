import type { Platform } from './platform';

export const windowsPlatform: Platform = {
  catWindowOptions: {
    // No taskbar button.
    skipTaskbar: true,
    // A Windows "tool window", which also keeps it out of Alt+Tab.
    type: 'toolbar',
  },

  // Nothing app-level to hide on Windows: catWindowOptions already covers it.
  hideAppIcon() {},

  keepOnTop(window) {
    // The 'screen-saver' level sits above the taskbar.
    window.setAlwaysOnTop(true, 'screen-saver');
  },
};
