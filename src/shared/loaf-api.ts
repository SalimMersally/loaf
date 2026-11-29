// The contract between the main process and the cat's page. The preload
// script implements LoafApi on top of these channels and hands it to the page
// as window.loaf. Nothing else from Electron reaches the page.

/** What the cat's page can use from the main process. */
export interface LoafApi {
  /** Calls `listener` whenever the cat starts jumping onto or off the bar. */
  onHop(listener: () => void): void;
  /** While the cat is dragged: where its left edge should go, in screen coordinates. */
  dragTo(x: number): void;
  /** The drag is over: the cat stays where it was dropped. */
  dragEnded(): void;
}

/** Names of the IPC channels between main and the page. */
export const CHANNELS = {
  hop: 'loaf:hop',
  dragTo: 'loaf:drag-to',
  dragEnded: 'loaf:drag-ended',
} as const;
