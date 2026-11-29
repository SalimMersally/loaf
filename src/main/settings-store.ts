import { parseSettings, type Settings } from '../shared/settings';
import type { ConfigFile } from './config';

/** Sliders send dozens of changes a second: save once they've settled for this long. */
const SAVE_AFTER_MS = 300;

/**
 * The one owner of the settings. Every change is checked with the same rules
 * as config.json, passed to everyone listening at once, and saved to disk
 * once changes settle.
 */
export class SettingsStore {
  private readonly listeners: ((settings: Settings) => void)[] = [];
  private saveTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly file: ConfigFile,
    private settings: Settings,
  ) {}

  get current(): Settings {
    return this.settings;
  }

  /** Applies a change, which may be partial or invalid: what's invalid keeps its current value. */
  update(change: unknown): void {
    const changes = typeof change === 'object' && change !== null ? change : {};
    this.settings = parseSettings(
      { ...this.settings, ...changes },
      this.settings,
    );
    for (const listener of this.listeners) listener(this.settings);
    this.saveSoon();
  }

  onChange(listener: (settings: Settings) => void): void {
    this.listeners.push(listener);
  }

  private saveSoon(): void {
    clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.file.save(this.settings).catch((error: unknown) => {
        console.error('Could not save the settings:', error);
      });
    }, SAVE_AFTER_MS);
  }
}
