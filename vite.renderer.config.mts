import { defineConfig } from 'vite';

// https://vitejs.dev/config
export default defineConfig({
  build: {
    // Always ship images as files. Vite would inline small ones as data: URLs,
    // which the page's Content-Security-Policy blocks.
    assetsInlineLimit: 0,
  },
});
