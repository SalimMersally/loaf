import type { Settings } from './settings';

/**
 * What the settings page can use from the main process, as
 * window.loafSettings. It can read and change settings, but not move the cat.
 */
export interface SettingsApi {
  /** Calls `listener` with the current settings now (if known) and after every change. */
  onSettingsChange(listener: (settings: Settings) => void): void;
  /** Asks main to change some settings. Main checks them before applying. */
  update(change: Partial<Settings>): void;
}
