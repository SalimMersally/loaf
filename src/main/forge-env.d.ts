// Constants that Forge's Vite plugin injects at build time, named after the
// `pages` renderer in forge.config.mts.

/** The Vite dev server's URL during `npm start`; undefined in a packaged app. */
declare const PAGES_VITE_DEV_SERVER_URL: string | undefined;

/** The folder name of the built pages inside the packaged app. */
declare const PAGES_VITE_NAME: string;
