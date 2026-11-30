import type { Settings } from './settings';

/**
 * What the cat's page can use from the main process, as window.loaf. It can
 * receive settings, but not change them.
 */
export interface CatApi {
  /** Calls `listener` whenever the cat starts jumping onto or off the bar. */
  onHop(listener: () => void): void;
  /** While the cat is dragged: where its left edge should go, in screen coordinates. */
  dragTo(x: number): void;
  /** The drag is over: the cat stays where it was dropped. */
  dragEnded(): void;
  /**
   * Whether clicks should land on the cat's window: only while the mouse is
   * over the cat itself. Elsewhere they pass through to the app behind.
   */
  setClickable(clickable: boolean): void;
  /** Shows a little note in a bubble above the cat. Main picks the note. */
  sayNote(): void;
  /**
   * Walks the cat `distance` cat widths from its spot (negative is left), as
   * far as its seat goes. Resolves once it stops: there, or because a drag
   * or a hop moved it.
   */
  walkAway(distance: number): Promise<void>;
  /** Walks the cat back to its own spot. Resolves once it stops. */
  walkHome(): Promise<void>;
  /** Calls `listener` with the current settings now (if known) and after every change. */
  onSettingsChange(listener: (settings: Settings) => void): void;
}
