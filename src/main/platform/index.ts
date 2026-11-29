import { macPlatform } from './mac';
import type { Platform } from './platform';
import { windowsPlatform } from './windows';

/** The adapter for the OS Loaf runs on. The only place that checks `process.platform`. */
export function currentPlatform(): Platform {
  switch (process.platform) {
    case 'darwin':
      return macPlatform;
    case 'win32':
      return windowsPlatform;
    default:
      throw new Error(
        `Loaf runs on macOS and Windows, not on ${process.platform}.`,
      );
  }
}
