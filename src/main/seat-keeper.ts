import { powerMonitor, screen } from 'electron';

import { TIMINGS } from '../shared/timings';
import type { BarInfo } from './bar/bar';
import type { Point } from './bar/geometry';
import {
  alongSeat,
  type CatFootprint,
  restingSeat,
  type Seat,
  seatOnShowingBar,
  spotAlong,
  spotNear,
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

/** What seating depends on that the user can change in the settings. */
export interface SeatingSettings {
  footprint: CatFootprint;
  /** Along the resting seat: 0 is its left end, 1 its right end. */
  position: number;
}

/**
 * Keeps the cat seated: probes the bar whenever the screen changes, follows
 * an auto-hiding bar as it slides in and out, and moves the cat along its
 * seat when it's dragged or takes a walk. A drop is reported through
 * `onPositionChange`, to be saved. A walk always comes back, so it isn't.
 */
export class SeatKeeper {
  private bar: BarInfo | undefined;
  private barShowing = false;
  private dragging = false;
  private cat: CatWindow | undefined;
  private cursorPoll: NodeJS.Timeout | undefined;
  private hopDownTimer: NodeJS.Timeout | undefined;
  private settleTimer: NodeJS.Timeout | undefined;

  private footprint: CatFootprint;
  private position: number;

  constructor(
    private readonly platform: Platform,
    settings: SeatingSettings,
    private readonly onPositionChange: (position: number) => void,
  ) {
    this.footprint = settings.footprint;
    this.position = settings.position;
  }

  /** Probes the bar and returns where the cat should be right now. */
  async findSpot(): Promise<Point> {
    const bar = await this.platform.probeBar(screen.getPrimaryDisplay());
    this.bar = bar;
    return this.spotFor(bar);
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
    // Waking from sleep can rearrange the displays and the windows on them.
    powerMonitor.on('resume', () => this.reseatOnceSettled());
    powerMonitor.on('unlock-screen', () => this.reseatOnceSettled());
    this.updateCursorPoll();
  }

  /** The cat is being dragged: moves it along its seat, as close to `x` as it can go. */
  dragTo(x: number): void {
    if (!this.bar || !this.cat) return;
    this.dragging = true;
    const spot = spotNear(this.currentSeat(this.bar), x);
    this.cat.moveTo(spot);
    this.position = alongSeat(this.restingSeat(this.bar), spot.x);
  }

  /** The cat was dropped where it is. */
  endDrag(): void {
    if (!this.dragging) return;
    this.dragging = false;
    this.onPositionChange(this.position);
  }

  /**
   * Walks the cat `distance` cat widths from its spot (negative is left), as
   * far as its seat goes. Resolves when it stops.
   */
  walkAway(distance: number): Promise<void> {
    return this.walk((bar) => {
      const home = this.spotFor(bar);
      const x = home.x + distance * this.footprint.width;
      return spotNear(this.restingSeat(bar), x);
    });
  }

  /** Walks the cat back to its spot. Resolves when it's there. */
  walkHome(): Promise<void> {
    return this.walk((bar) => this.spotFor(bar));
  }

  /** The user changed the settings: re-seats the cat with the new ones. */
  apply(settings: SeatingSettings): void {
    this.footprint = settings.footprint;
    this.position = settings.position;
    this.moveCat();
  }

  private reseatOnceSettled(): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => void this.reseat(), CHANGE_SETTLE_MS);
  }

  private async reseat(): Promise<void> {
    await this.findSpot();
    this.updateCursorPoll();
    this.moveCat();
  }

  private restingSeat(bar: BarInfo): Seat {
    return restingSeat(bar, screen.getPrimaryDisplay(), this.footprint);
  }

  /** The seat on a showing auto-hidden bar, if it slid in under the cat at `catX`. */
  private seatOnBarUnder(bar: BarInfo, catX: number): Seat | undefined {
    return seatOnShowingBar(
      bar,
      screen.getPrimaryDisplay(),
      this.footprint,
      catX,
    );
  }

  private currentSeat(bar: BarInfo): Seat {
    const resting = this.restingSeat(bar);
    if (!this.barShowing) return resting;
    const restingX = spotAlong(resting, this.position).x;
    return this.seatOnBarUnder(bar, restingX) ?? resting;
  }

  /** Where the cat should be: its resting spot, or straight above it on a showing bar. */
  private spotFor(bar: BarInfo): Point {
    const resting = spotAlong(this.restingSeat(bar), this.position);
    const onBar = this.barShowing
      ? this.seatOnBarUnder(bar, resting.x)
      : undefined;
    return onBar ? spotNear(onBar, resting.x) : resting;
  }

  /**
   * Walks the cat to `spotOn(bar)` at its walking pace. Not during a drag or
   * while an auto-hidden bar is showing: those move the cat themselves.
   */
  private walk(spotOn: (bar: BarInfo) => Point): Promise<void> {
    if (!this.bar || !this.cat || this.dragging || this.barShowing) {
      return Promise.resolve();
    }
    const pace = TIMINGS.walkSpeed * this.footprint.width;
    return this.cat.walkTo(spotOn(this.bar), pace);
  }

  /** Moves the cat to its spot: used when the screen or the bar's settings change. */
  private moveCat(): void {
    if (this.bar && this.cat) this.cat.moveTo(this.spotFor(this.bar));
  }

  /** Jumps the cat to its spot: used when an auto-hidden bar slides in or out. */
  private jumpCat(): void {
    if (this.bar && this.cat) {
      this.cat.jumpTo(this.spotFor(this.bar), TIMINGS.hopMs);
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
   * the mouse leaves it. The cat follows, a little after the mouse leaves,
   * but only if the bar slid in under it, and never in the middle of a drag.
   */
  private checkCursor(): void {
    if (!this.bar || this.dragging) return;
    const display = screen.getPrimaryDisplay();
    const mouse = screen.getCursorScreenPoint();
    if (screen.getDisplayNearestPoint(mouse).id !== display.id) return;

    const fromBottom = display.bounds.y + display.bounds.height - mouse.y;
    if (!this.barShowing) {
      const restingX = spotAlong(this.restingSeat(this.bar), this.position).x;
      const revealed = fromBottom <= AUTO_HIDE.revealZonePx;
      if (revealed && this.seatOnBarUnder(this.bar, restingX)) {
        this.setBarShowing(true);
      }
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
