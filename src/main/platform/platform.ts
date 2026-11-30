import type {
  BrowserWindow,
  BrowserWindowConstructorOptions,
  NativeImage,
  Tray,
} from 'electron';

import type { BarInfo } from '../bar/bar';
import type { DisplayArea } from '../bar/geometry';

/** What Loaf needs from the operating system. Each OS has its own adapter. */
export interface Platform {
  /** Where the bar is on this display, how thick, and whether it auto-hides. */
  probeBar(display: DisplayArea): Promise<BarInfo>;

  /**
   * Calls `onChange` when the bar's settings change in a way the screen
   * doesn't show, like an auto-hidden Dock being moved or resized.
   */
  watchBarSettings(onChange: () => void): void;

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

  /** Starts Loaf when you log in, or stops doing so. Only for the installed app. */
  startAtLogin(on: boolean): void;

  /** The installer is removing Loaf: undo what it set up outside its own folder. */
  cleanUpOnUninstall(): void;

  /** Shows a normal window (like Settings) in front of every other app's windows. */
  showInFront(window: BrowserWindow): void;
}
