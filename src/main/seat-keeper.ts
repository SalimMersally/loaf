import { screen } from 'electron';

import { TIMINGS } from '../shared/timings';
import type { BarInfo } from './bar/bar';
import {
  type CatFootprint,
  chooseSeat,
  middleOf,
  type Seat,
} from './bar/seating';
import type { CatWindow } from './cat-window';
import type { Platform } from './platform/platform';

/** How the cat follows a bar that auto-hides. */
const AUTO_HIDE = {
  /** How often to check the mouse, only while the bar auto-hides. */
  pollMs: 150,
  /** The mouse this close to the bottom edge makes the bar slide in. */
  revealZonePx: 2,
  /** How long the mouse must be off the bar before the cat hops back down. */
  hopDownDelayMs: 300,
};

/**
 * Changes arrive in bursts: macOS sends 15-30 screen events in a second, and
 * saving the Dock's settings rewrites its file several times. Wait this long
 * for a burst to end, then probe once.
 */
const CHANGE_SETTLE_MS = 250;

/**
 * Keeps the cat seated: probes the bar whenever the screen changes, and
 * follows an auto-hiding bar as it slides in and out.
 */
export class SeatKeeper {
  private bar: BarInfo | undefined;
  private barShowing = false;
  private cat: CatWindow | undefined;
  private cursorPoll: NodeJS.Timeout | undefined;
  private hopDownTimer: NodeJS.Timeout | undefined;
  private settleTimer: NodeJS.Timeout | undefined;

  constructor(
    private readonly platform: Platform,
    private readonly footprint: CatFootprint,
  ) {}

  /** Probes the bar and returns where the cat should sit right now. */
  async findSeat(): Promise<Seat> {
    const bar = await this.platform.probeBar(screen.getPrimaryDisplay());
    this.bar = bar;
    return this.seatFor(bar);
  }

  /** From now on, moves `cat` whenever its seat changes. */
  keepSeated(cat: CatWindow): void {
    this.cat = cat;
    // Moving the Dock or taskbar, or turning auto-hide on or off, changes
    // the work area, which fires display-metrics-changed.
    screen.on('display-metrics-changed', () => this.reseatOnceSettled());
    screen.on('display-added', () => this.reseatOnceSettled());
    screen.on('display-removed', () => this.reseatOnceSettled());
    // Changes the screen doesn't show, like an auto-hidden Dock being moved.
    this.platform.watchBarSettings(() => this.reseatOnceSettled());
    this.updateCursorPoll();
  }

  private reseatOnceSettled(): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => void this.reseat(), CHANGE_SETTLE_MS);
  }

  private async reseat(): Promise<void> {
    await this.findSeat();
    this.updateCursorPoll();
    this.moveCat();
  }

  private seatFor(bar: BarInfo): Seat {
    return chooseSeat(
      bar,
      screen.getPrimaryDisplay(),
      this.footprint,
      this.barShowing,
    );
  }

  /** Moves the cat to its seat: used when the screen or the bar's settings change. */
  private moveCat(): void {
    if (this.bar && this.cat) {
      this.cat.moveTo(middleOf(this.seatFor(this.bar)));
    }
  }

  /** Jumps the cat to its seat: used when an auto-hidden bar slides in or out. */
  private jumpCat(): void {
    if (this.bar && this.cat) {
      this.cat.jumpTo(middleOf(this.seatFor(this.bar)), TIMINGS.hopMs);
    }
  }

  /** Watches the mouse only while a bottom bar auto-hides: the only time it matters. */
  private updateCursorPoll(): void {
    const needed = this.bar?.autoHides === true && this.bar.edge === 'bottom';
    if (needed && !this.cursorPoll) {
      this.cursorPoll = setInterval(() => this.checkCursor(), AUTO_HIDE.pollMs);
    } else if (!needed && this.cursorPoll) {
      clearInterval(this.cursorPoll);
      this.cursorPoll = undefined;
      this.setBarShowing(false);
    }
  }

  /**
   * The bar slides in when the mouse touches the bottom edge, and away once
   * the mouse leaves it. The cat follows, a little after the mouse leaves.
   */
  private checkCursor(): void {
    if (!this.bar) return;
    const display = screen.getPrimaryDisplay();
    const mouse = screen.getCursorScreenPoint();
    if (screen.getDisplayNearestPoint(mouse).id !== display.id) return;

    const fromBottom = display.bounds.y + display.bounds.height - mouse.y;
    if (!this.barShowing) {
      if (fromBottom <= AUTO_HIDE.revealZonePx) this.setBarShowing(true);
    } else if (fromBottom <= this.bar.thickness) {
      this.cancelHopDown();
    } else {
      this.hopDownTimer ??= setTimeout(
        () => this.setBarShowing(false),
        AUTO_HIDE.hopDownDelayMs,
      );
    }
  }

  private setBarShowing(showing: boolean): void {
    this.cancelHopDown();
    if (showing === this.barShowing) return;
    this.barShowing = showing;
    this.jumpCat();
  }

  private cancelHopDown(): void {
    clearTimeout(this.hopDownTimer);
    this.hopDownTimer = undefined;
  }
}
