// Constants that Forge's Vite plugin injects at build time, named after the
// `cat_window` renderer in forge.config.mts.

/** The Vite dev server's URL during `npm start`; undefined in a packaged app. */
declare const CAT_WINDOW_VITE_DEV_SERVER_URL: string | undefined;

/** The folder name of the built page inside the packaged app. */
declare const CAT_WINDOW_VITE_NAME: string;
