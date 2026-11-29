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
  /** Calls `listener` with the current settings now (if known) and after every change. */
  onSettingsChange(listener: (settings: Settings) => void): void;
}
