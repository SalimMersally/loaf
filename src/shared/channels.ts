/** Names of every IPC channel between main and the pages, in one place. */
export const CHANNELS = {
  /** main → cat page: the cat starts jumping onto or off the bar. */
  hop: 'loaf:hop',
  /** cat page → main: where the dragged cat's left edge should go. */
  dragTo: 'loaf:drag-to',
  /** cat page → main: the drag is over. */
  dragEnded: 'loaf:drag-ended',
  /** cat page → main: the mouse is over the cat's own pixels (clicks on), or not (clicks pass through). */
  setClickable: 'loaf:set-clickable',
  /** cat page → main: the cat wants to say a little note. */
  sayNote: 'loaf:say-note',
  /** cat page → main, answered when the cat stops: walk a little way from home. */
  walkAway: 'loaf:walk-away',
  /** cat page → main, answered when the cat stops: walk back home. */
  walkHome: 'loaf:walk-home',
  /** main → both pages: the current settings, sent on load and after every change. */
  settings: 'loaf:settings',
  /** settings page → main: a change the user made. */
  updateSettings: 'loaf:update-settings',
} as const;
