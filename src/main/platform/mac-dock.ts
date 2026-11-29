import { execFile } from 'node:child_process';
import { watch } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import type { ShownBar } from '../bar/bar';

const run = promisify(execFile);

/** Where macOS saves the Dock's settings. */
const PREFERENCES_FOLDER = path.join(homedir(), 'Library', 'Preferences');
const DOCK_PREFERENCES_FILE = 'com.apple.dock.plist';

/** macOS's Dock icon size when the user never changed it. */
const DEFAULT_TILE_SIZE = 48;

/**
 * The Dock's height minus its icon size. Measured on macOS 26 with auto-hide
 * off: icon size 58 gives an 84 pt tall Dock.
 */
const DOCK_PADDING = 26;

/**
 * Where an auto-hidden Dock slides in from and how tall it is once shown.
 * While it's hidden it takes no screen space, so this reads the Dock's
 * preferences instead.
 */
export async function hiddenDock(): Promise<ShownBar> {
  const [orientation, tileSize] = await Promise.all([
    readDockPreference('orientation'),
    readDockPreference('tilesize'),
  ]);
  const iconSize = Number(tileSize) || DEFAULT_TILE_SIZE;

  return {
    edge:
      orientation === 'left' || orientation === 'right'
        ? orientation
        : 'bottom',
    thickness: Math.round(iconSize + DOCK_PADDING),
  };
}

/**
 * Calls `onChange` whenever the Dock's settings are saved. macOS sends no
 * screen event when an auto-hidden Dock is moved or resized, but it always
 * rewrites this file. The folder is watched rather than the file, because
 * macOS replaces the file instead of editing it.
 */
export function watchDockPreferences(onChange: () => void): void {
  watch(PREFERENCES_FOLDER, (_event, file) => {
    if (file === DOCK_PREFERENCES_FILE) onChange();
  }).on('error', () => {
    // Watching failed: hidden-Dock changes wait for the next screen event.
  });
}

/** Reads a Dock preference, the way `defaults read com.apple.dock <key>` does. */
async function readDockPreference(key: string): Promise<string | undefined> {
  try {
    const { stdout } = await run('/usr/bin/defaults', [
      'read',
      'com.apple.dock',
      key,
    ]);
    return stdout.trim();
  } catch {
    // The key isn't set: macOS uses its default.
    return undefined;
  }
}
