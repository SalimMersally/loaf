import type {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  NativeImage,
  Tray,
} from 'electron';

/** What Loaf needs from the operating system. Each OS has its own adapter. */
export interface Platform {
  /** OS-specific options for creating the cat window. */
  readonly catWindowOptions: BrowserWindowConstructorOptions;

  /** Whether the cat can stay drawn over the bar's top edge, or must sit flush on it. */
  readonly pawsCanOverlapBar: boolean;

  /** Hide Loaf's app-level icon, like the macOS Dock icon. */
  hideAppIcon(): void;

  /** Keep the cat above other windows and the bar, on every desktop. */
  keepOnTop(window: BrowserWindow): void;

  /** The tray / menu bar icon, drawn the way this OS expects. */
  trayIcon(): NativeImage;

  /** Make a plain left click open the tray menu. */
  openTrayMenuOnClick(tray: Tray): void;
}
