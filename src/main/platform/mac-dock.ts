import { execFile } from 'node:child_process';
import { watch } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';

import type { Edge, Span } from '../bar/bar';
import type { DisplayArea } from '../bar/geometry';

const run = promisify(execFile);

/** Where macOS saves the Dock's settings. */
const PREFERENCES_FOLDER = path.join(homedir(), 'Library', 'Preferences');
const DOCK_PREFERENCES_FILE = 'com.apple.dock.plist';

/** macOS's Dock icon size when the user never changed it. */
const DEFAULT_ICON_SIZE = 48;

/**
 * The Dock's height minus its icon size. Measured on macOS 26 with auto-hide
 * off: icon size 58 gives an 84 pt tall Dock.
 */
const DOCK_PADDING = 26;

/** Finder and the Trash: always in the Dock, but not in its list of pinned items. */
const ALWAYS_THERE = 2;

/** What the Dock's saved settings say about it. */
export interface DockSettings {
  edge: Edge;
  iconSize: number;
  /** Pinned apps and folders, plus Finder and the Trash. */
  items: number;
}

export async function readDockSettings(): Promise<DockSettings> {
  const [orientation, tileSize, apps, folders] = await Promise.all([
    readDockPreference('orientation'),
    readDockPreference('tilesize'),
    countDockItems('persistent-apps'),
    countDockItems('persistent-others'),
  ]);
  return {
    edge:
      orientation === 'left' || orientation === 'right'
        ? orientation
        : 'bottom',
    iconSize: Number(tileSize) || DEFAULT_ICON_SIZE,
    items: apps + folders + ALWAYS_THERE,
  };
}

/** How tall the Dock is once shown. Needed when it auto-hides, since then it takes no space. */
export function dockThickness(dock: DockSettings): number {
  return Math.round(dock.iconSize + DOCK_PADDING);
}

/**
 * The part of the screen's width the Dock covers, at least: its saved items
 * side by side, centred like the Dock. Open apps that aren't pinned only
 * make the Dock wider, so the real Dock is never narrower than this.
 */
export function dockSpan(dock: DockSettings, display: DisplayArea): Span {
  const { bounds } = display;
  const width = dock.items * dock.iconSize;
  const minX = Math.round(bounds.x + (bounds.width - width) / 2);
  return { minX, maxX: minX + width };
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

/** How many entries a list in the Dock's preferences has (`plutil` prints the count). */
async function countDockItems(key: string): Promise<number> {
  try {
    const { stdout } = await run('/usr/bin/plutil', [
      '-extract',
      key,
      'raw',
      '-o',
      '-',
      path.join(PREFERENCES_FOLDER, DOCK_PREFERENCES_FILE),
    ]);
    return Number.parseInt(stdout, 10) || 0;
  } catch {
    // No such list: nothing pinned there.
    return 0;
  }
}
