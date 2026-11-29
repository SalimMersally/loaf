import { BrowserWindow } from 'electron';
import path from 'node:path';

import type { Point, Size } from './bar/geometry';
import type { Platform } from './platform/platform';

/**
 * The cat's window: frameless, see-through and exactly the cat's size, so
 * the only thing you see is the cat.
 */
export class CatWindow {
  private readonly window: BrowserWindow;

  constructor(platform: Platform, size: Size, position: Point) {
    this.window = new BrowserWindow({
      ...platform.catWindowOptions,
      x: position.x,
      y: position.y,
      width: size.width,
      height: size.height,
      frame: false,
      transparent: true,
      resizable: false,
      hasShadow: false,
      // Clicking the cat must not take keyboard focus from the app you're
      // typing in. Clicks still reach the page.
      focusable: false,
      // Shown once the page has painted (below), so there's no empty flash.
      show: false,
    });

    platform.keepOnTop(this.window);
    this.window.once('ready-to-show', () => this.show());
    this.loadPage();
  }

  get isShown(): boolean {
    return this.window.isVisible();
  }

  /** Shows the cat without taking focus from whatever app you're using. */
  show(): void {
    this.window.showInactive();
  }

  hide(): void {
    this.window.hide();
  }

  /** Moves the cat so its window's top-left corner is at `position`. */
  moveTo(position: Point): void {
    this.window.setPosition(position.x, position.y);
  }

  /** Calls `listener` every time the cat is shown or hidden. */
  onShownChange(listener: () => void): void {
    this.window.on('show', listener);
    this.window.on('hide', listener);
  }

  private loadPage(): void {
    if (CAT_WINDOW_VITE_DEV_SERVER_URL) {
      void this.window.loadURL(CAT_WINDOW_VITE_DEV_SERVER_URL);
    } else {
      void this.window.loadFile(
        path.join(__dirname, `../renderer/${CAT_WINDOW_VITE_NAME}/index.html`),
      );
    }
  }
}
