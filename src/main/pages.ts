import type { BrowserWindow } from 'electron';
import path from 'node:path';

/**
 * Loads one of Loaf's pages into a window: from Vite's dev server during
 * `npm start`, or from the files built into the packaged app.
 */
export function loadPage(window: BrowserWindow, file: string): void {
  if (PAGES_VITE_DEV_SERVER_URL) {
    void window.loadURL(`${PAGES_VITE_DEV_SERVER_URL}/${file}`);
  } else {
    void window.loadFile(
      path.join(__dirname, `../renderer/${PAGES_VITE_NAME}/${file}`),
    );
  }
}

/** A window's preload script, built next to main.cjs by Forge's Vite plugin. */
export function preloadPath(name: string): string {
  return path.join(__dirname, `${name}.cjs`);
}
