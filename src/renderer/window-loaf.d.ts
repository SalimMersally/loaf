import type { LoafApi } from '../shared/loaf-api';

declare global {
  interface Window {
    /** The main process's API, added by src/preload/preload.ts. */
    loaf: LoafApi;
  }
}
