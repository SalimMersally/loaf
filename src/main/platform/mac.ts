import { app } from 'electron';

import type { Platform } from './platform';

export const macPlatform: Platform = {
  catWindowOptions: {
    // Let the paws hang over the Dock: by default macOS pushes windows back
    // inside the screen.
    enableLargerThanScreen: true,
  },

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
};
