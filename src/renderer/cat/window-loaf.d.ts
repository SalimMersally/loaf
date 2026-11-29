import type { CatApi } from '../../shared/cat-api';

declare global {
  interface Window {
    /** The cat page's API from main, added by src/preload/cat-preload.ts. */
    loaf: CatApi;
  }
}
