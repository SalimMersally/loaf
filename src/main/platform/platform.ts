import type { BrowserWindow, BrowserWindowConstructorOptions } from 'electron';

/** What Loaf needs from the operating system. Each OS has its own adapter. */
export interface Platform {
  /** OS-specific options for creating the cat window. */
  readonly catWindowOptions: BrowserWindowConstructorOptions;

  /** Hide Loaf's app-level icon, like the macOS Dock icon. */
  hideAppIcon(): void;

  /** Keep the cat above other windows and the bar, on every desktop. */
  keepOnTop(window: BrowserWindow): void;
}
