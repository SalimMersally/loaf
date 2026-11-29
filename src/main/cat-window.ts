import { BrowserWindow } from 'electron';
import path from 'node:path';

import type { Point, Size } from './bar/geometry';
import type { Platform } from './platform/platform';

/**
 * The cat's window: frameless, see-through and exactly the cat's size, so
 * the only thing you see is the cat.
 */
export function createCatWindow(
  platform: Platform,
  size: Size,
  position: Point,
): BrowserWindow {
  const window = new BrowserWindow({
    ...platform.catWindowOptions,
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height,
    frame: false,
    transparent: true,
    resizable: false,
    hasShadow: false,
    // Shown once the page has painted (below), so there's no empty flash.
    show: false,
  });

  platform.keepOnTop(window);
  // showInactive: appear without taking focus from whatever app you're using.
  window.once('ready-to-show', () => window.showInactive());
  loadCatPage(window);

  return window;
}

function loadCatPage(window: BrowserWindow): void {
  if (CAT_WINDOW_VITE_DEV_SERVER_URL) {
    void window.loadURL(CAT_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    void window.loadFile(
      path.join(__dirname, `../renderer/${CAT_WINDOW_VITE_NAME}/index.html`),
    );
  }
}
