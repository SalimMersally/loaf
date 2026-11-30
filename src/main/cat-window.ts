import {
  BrowserWindow,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  ipcMain,
} from 'electron';

import { CHANNELS } from '../shared/channels';
import type { Settings } from '../shared/settings';
import type { Point, Rect, Size } from './bar/geometry';
import { loadPage, preloadPath } from './pages';
import type { Platform } from './platform/platform';

/** Window moves during a jump or a walk happen at about 60 steps a second. */
const MOTION_STEP_MS = 1000 / 60;

/** Going up: starts fast, slows down at the top. */
const easeOut = (progress: number) => 1 - (1 - progress) ** 2;
/** Coming down: starts slow, falls faster and faster. */
const easeIn = (progress: number) => progress ** 2;
/** Walking: the same pace all the way. */
const steady = (progress: number) => progress;

/**
 * The cat's window: frameless, see-through and exactly the cat's size, so
 * the only thing you see is the cat.
 */
export class CatWindow {
  private readonly window: BrowserWindow;
  /** The glide in progress, and how to tell its caller it stopped. */
  private motion:
    | { timer: ReturnType<typeof setInterval>; stopped: () => void }
    | undefined;

  constructor(
    platform: Platform,
    private size: Size,
    position: Point,
    private settings: Settings,
  ) {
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
      webPreferences: { preload: preloadPath('cat-preload') },
    });

    platform.keepOnTop(this.window);
    this.listenForClickable();
    this.window.once('ready-to-show', () => this.show());
    // Every time the page (re)loads, it gets the current settings.
    this.window.webContents.on('did-finish-load', () => this.sendSettings());
    loadPage(this.window, 'index.html');
  }

  get isShown(): boolean {
    return this.window.isVisible();
  }

  /** Where the cat's window is on screen. */
  get bounds(): Rect {
    return this.window.getBounds();
  }

  /** Shows the cat without taking focus from whatever app you're using. */
  show(): void {
    this.window.showInactive();
  }

  hide(): void {
    this.window.hide();
  }

  /** Gives the cat's page the new settings (which moves are on). */
  showSettings(settings: Settings): void {
    this.settings = settings;
    this.sendSettings();
  }

  /** Makes the cat's window a new size, for a new cat size. */
  resize(size: Size): void {
    this.size = size;
    const [x, y] = this.window.getPosition();
    this.placeAt(x, y);
  }

  /** Moves the cat so its window's top-left corner is at `position`. */
  moveTo(position: Point): void {
    this.stopMotion();
    this.placeAt(position.x, position.y);
  }

  /**
   * Jumps to `position`: tells the page to play its jump, and moves the
   * window there along a curve over `durationMs`.
   */
  jumpTo(position: Point, durationMs: number): void {
    this.window.webContents.send(CHANNELS.hop);
    const [, fromY] = this.window.getPosition();
    void this.glideTo(
      position,
      durationMs,
      position.y < fromY ? easeOut : easeIn,
    );
  }

  /**
   * Walks to `position` at a steady `pxPerSecond`. Resolves when the cat
   * stops: there, or because something else moved it first.
   */
  walkTo(position: Point, pxPerSecond: number): Promise<void> {
    const [fromX] = this.window.getPosition();
    const durationMs = (Math.abs(position.x - fromX) / pxPerSecond) * 1000;
    return this.glideTo(position, durationMs, steady);
  }

  /**
   * Calls `listener` with the x the page wants the cat's left edge at, while
   * the cat is dragged. The page is the less trusted side: only this window's
   * own page counts, and only with a real number.
   */
  onDragTo(listener: (x: number) => void): void {
    ipcMain.on(CHANNELS.dragTo, (event, x: unknown) => {
      if (
        this.isOwnPage(event) &&
        typeof x === 'number' &&
        Number.isFinite(x)
      ) {
        listener(x);
      }
    });
  }

  /** Calls `listener` when the page says the drag is over. */
  onDragEnd(listener: () => void): void {
    ipcMain.on(CHANNELS.dragEnded, (event) => {
      if (this.isOwnPage(event)) listener();
    });
  }

  /**
   * Answers the page's walks: `walkAway` gets a distance in cat widths
   * (negative is left), and the page waits on the promises until the cat
   * stops. Only this window's own page counts, and only with a real number.
   */
  handleWalks(walks: {
    walkAway: (distance: number) => Promise<void>;
    walkHome: () => Promise<void>;
  }): void {
    ipcMain.handle(CHANNELS.walkAway, (event, distance: unknown) => {
      const valid = typeof distance === 'number' && Number.isFinite(distance);
      if (this.isOwnPage(event) && valid) return walks.walkAway(distance);
    });
    ipcMain.handle(CHANNELS.walkHome, (event) => {
      if (this.isOwnPage(event)) return walks.walkHome();
    });
  }

  /** Calls `listener` when the page asks for a note (double-click, or now and then). */
  onSayNote(listener: () => void): void {
    ipcMain.on(CHANNELS.sayNote, (event) => {
      if (this.isOwnPage(event)) listener();
    });
  }

  /** Calls `listener` every time the cat's window moves. */
  onMove(listener: () => void): void {
    this.window.on('move', listener);
  }

  /** Calls `listener` every time the cat is shown or hidden. */
  onShownChange(listener: () => void): void {
    this.window.on('show', listener);
    this.window.on('hide', listener);
  }

  /**
   * Clicks pass through the window, except while the mouse is over the cat
   * itself. `forward` keeps mouse moves coming to the page, which is how it
   * knows when the mouse is over the cat.
   */
  private listenForClickable(): void {
    const passThrough = (pass: boolean) =>
      this.window.setIgnoreMouseEvents(pass, { forward: true });
    passThrough(true);
    ipcMain.on(CHANNELS.setClickable, (event, clickable: unknown) => {
      if (this.isOwnPage(event) && typeof clickable === 'boolean') {
        passThrough(!clickable);
      }
    });
  }

  private isOwnPage(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
    return event.sender === this.window.webContents;
  }

  /**
   * Moves the window to `position` over `durationMs`, `ease` shaping the
   * way. Starting a glide, or any other move, stops the one before.
   */
  private glideTo(
    position: Point,
    durationMs: number,
    ease: (progress: number) => number,
  ): Promise<void> {
    this.stopMotion();
    const [fromX, fromY] = this.window.getPosition();
    const startedAt = performance.now();
    return new Promise((stopped) => {
      const timer = setInterval(() => {
        const elapsed = performance.now() - startedAt;
        const progress = durationMs > 0 ? Math.min(1, elapsed / durationMs) : 1;
        const travelled = ease(progress);
        this.placeAt(
          Math.round(fromX + (position.x - fromX) * travelled),
          Math.round(fromY + (position.y - fromY) * travelled),
        );
        if (progress === 1) this.stopMotion();
      }, MOTION_STEP_MS);
      this.motion = { timer, stopped };
    });
  }

  /**
   * Every move sets the size too. Windows can resize a window on its own,
   * for example while the display sleeps and wakes, and the cat must always
   * be exactly its own size.
   */
  private placeAt(x: number, y: number): void {
    this.window.setBounds({ x, y, ...this.size });
  }

  private stopMotion(): void {
    if (!this.motion) return;
    clearInterval(this.motion.timer);
    this.motion.stopped();
    this.motion = undefined;
  }

  private sendSettings(): void {
    this.window.webContents.send(CHANNELS.settings, this.settings);
  }
}
