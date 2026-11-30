import { BrowserWindow, screen } from 'electron';

import { pickNote } from '../shared/notes';
import { TIMINGS } from '../shared/timings';
import type { CatWindow } from './cat-window';
import { loadPage } from './pages';
import type { Platform } from './platform/platform';

/** The bubble's window: big enough for a two-line note and its tail. */
const SIZE = { width: 220, height: 100 };

/** How far down the cat's window its head starts: the ears are on row 10 of 40. */
const HEAD_TOP = 10 / 40;

/**
 * The speech bubble above the cat: its own small window, so the cat's window
 * stays as it is. Every click passes through it, and it follows the cat.
 */
export class NoteBubble {
  private readonly window: BrowserWindow;
  private lastNote: string | undefined;
  private hideTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    platform: Platform,
    private readonly cat: CatWindow,
  ) {
    this.window = new BrowserWindow({
      // Floats like the cat: no taskbar button, above other windows.
      ...platform.catWindowOptions,
      ...SIZE,
      frame: false,
      transparent: true,
      resizable: false,
      hasShadow: false,
      focusable: false,
      show: false,
    });
    platform.keepOnTop(this.window);
    // Never in the way: every click passes through the bubble.
    this.window.setIgnoreMouseEvents(true);

    cat.onMove(() => {
      if (this.window.isVisible()) this.place();
    });
    cat.onShownChange(() => {
      if (!cat.isShown) this.hide();
    });
  }

  /** Says a random note above the cat, for long enough to read it. */
  say(): void {
    const text = pickNote(this.lastNote);
    this.lastNote = text;
    const { base, perCharacter } = TIMINGS.noteShowMs;
    const showMs = base + perCharacter * text.length;

    const tail = this.place();
    this.window.webContents.once('did-finish-load', () =>
      this.window.showInactive(),
    );
    loadPage(this.window, 'bubble.html', {
      text,
      tail: String(tail),
      ms: String(showMs),
    });

    clearTimeout(this.hideTimer);
    this.hideTimer = setTimeout(() => this.hide(), showMs);
  }

  private hide(): void {
    clearTimeout(this.hideTimer);
    this.window.hide();
  }

  /**
   * Puts the bubble above the cat's head, kept on screen near the edges.
   * Returns where the tail must point, in % of the bubble window's width.
   */
  private place(): number {
    const cat = this.cat.bounds;
    const { workArea } = screen.getDisplayMatching(cat);
    const catMiddle = cat.x + cat.width / 2;
    const x = Math.min(
      workArea.x + workArea.width - SIZE.width,
      Math.max(workArea.x, Math.round(catMiddle - SIZE.width / 2)),
    );
    const y = Math.round(cat.y + cat.height * HEAD_TOP - SIZE.height);
    // With the size: Windows can resize windows on its own (sleep, wake).
    this.window.setBounds({ x, y, ...SIZE });
    return Math.round(((catMiddle - x) / SIZE.width) * 100);
  }
}
