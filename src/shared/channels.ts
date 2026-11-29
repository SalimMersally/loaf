/** Names of every IPC channel between main and the pages, in one place. */
export const CHANNELS = {
  /** main → cat page: the cat starts jumping onto or off the bar. */
  hop: 'loaf:hop',
  /** cat page → main: where the dragged cat's left edge should go. */
  dragTo: 'loaf:drag-to',
  /** cat page → main: the drag is over. */
  dragEnded: 'loaf:drag-ended',
  /** main → both pages: the current settings, sent on load and after every change. */
  settings: 'loaf:settings',
  /** settings page → main: a change the user made. */
  updateSettings: 'loaf:update-settings',
} as const;
