import { readFile, rename, writeFile } from 'node:fs/promises';

import {
  DEFAULT_SETTINGS,
  parseSettings,
  type Settings,
} from '../shared/settings';

/**
 * config.json in the app's data folder. Anyone can edit or break that file,
 * so reading checks every value and falls back to the defaults, and writing
 * never leaves a half-written file behind.
 */
export class ConfigFile {
  constructor(private readonly path: string) {}

  async load(): Promise<Settings> {
    try {
      return parseSettings(JSON.parse(await readFile(this.path, 'utf8')));
    } catch {
      // No file yet, or not valid JSON: start from the defaults.
      return DEFAULT_SETTINGS;
    }
  }

  /** Writes a temporary file, then renames it over the old one in a single step. */
  async save(settings: Settings): Promise<void> {
    const temporary = `${this.path}.tmp`;
    await writeFile(temporary, JSON.stringify(settings, null, 2));
    await rename(temporary, this.path);
  }
}
