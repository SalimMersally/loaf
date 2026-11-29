import { ipcRenderer } from 'electron';

import { CHANNELS } from '../shared/channels';
import type { Settings } from '../shared/settings';

/**
 * Starts listening for settings from main right away, before the page's own
 * code runs, and remembers the latest. A page that subscribes later still
 * gets the current settings at once (like an RxJS BehaviorSubject).
 */
export function settingsFeed(): (
  listener: (settings: Settings) => void,
) => void {
  let latest: Settings | undefined;
  const listeners: ((settings: Settings) => void)[] = [];

  ipcRenderer.on(CHANNELS.settings, (_event, settings: Settings) => {
    latest = settings;
    for (const listener of listeners) listener(settings);
  });

  return (listener) => {
    listeners.push(listener);
    if (latest) listener(latest);
  };
}
