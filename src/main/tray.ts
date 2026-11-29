import { app, Menu, type MenuItemConstructorOptions, Tray } from 'electron';

import type { CatWindow } from './cat-window';
import type { Platform } from './platform/platform';

/** What the menu's items do, beyond showing, hiding and quitting. */
export interface TrayActions {
  resetPosition(): void;
  openSettings(): void;
}

/** Loaf's icon in the macOS menu bar or the Windows tray, and its menu. */
export class LoafTray {
  private readonly tray: Tray;

  constructor(
    platform: Platform,
    private readonly cat: CatWindow,
    private readonly actions: TrayActions,
  ) {
    this.tray = new Tray(platform.trayIcon());
    this.tray.setToolTip('Loaf');
    platform.openTrayMenuOnClick(this.tray);

    this.updateMenu();
    // The cat can also be shown from elsewhere (launching Loaf again), so
    // follow its state instead of tracking it here.
    cat.onShownChange(() => this.updateMenu());
  }

  /** Native menus are built from data, so changing one means building it again. */
  private updateMenu(): void {
    const items: MenuItemConstructorOptions[] = [
      this.cat.isShown
        ? { label: 'Hide Loaf', click: () => this.cat.hide() }
        : { label: 'Show Loaf', click: () => this.cat.show() },
      { label: 'Reset Position', click: () => this.actions.resetPosition() },
      { label: 'Settings…', click: () => this.actions.openSettings() },
      { type: 'separator' },
      { label: 'Quit Loaf', click: () => app.quit() },
    ];
    this.tray.setContextMenu(Menu.buildFromTemplate(items));
  }
}
