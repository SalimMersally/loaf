import { readFile, rename, writeFile } from 'node:fs/promises';

/** What Loaf remembers between runs. M9 adds the settings. */
export interface Config {
  /** Where the cat sits along its seat: 0 is the left end, 1 the right end. */
  position: number;
}

const DEFAULTS: Config = { position: 0.5 };

/**
 * config.json in the app's data folder. Anyone can edit or break that file,
 * so reading checks every value and falls back to the defaults, and writing
 * never leaves a half-written file behind.
 */
export class ConfigFile {
  constructor(private readonly path: string) {}

  async load(): Promise<Config> {
    try {
      return parseConfig(JSON.parse(await readFile(this.path, 'utf8')));
    } catch {
      // No file yet, or not valid JSON: start from the defaults.
      return { ...DEFAULTS };
    }
  }

  /** Writes a temporary file, then renames it over the old one in a single step. */
  async save(config: Config): Promise<void> {
    const temporary = `${this.path}.tmp`;
    await writeFile(temporary, JSON.stringify(config, null, 2));
    await rename(temporary, this.path);
  }
}

/** Keeps each value that's valid and uses the default for anything else. */
function parseConfig(raw: unknown): Config {
  const value = typeof raw === 'object' && raw !== null ? raw : {};
  const position = 'position' in value ? value.position : undefined;
  return {
    position:
      typeof position === 'number' && position >= 0 && position <= 1
        ? position
        : DEFAULTS.position,
  };
}
