import { defineConfig } from 'vite';

// https://vitejs.dev/config
export default defineConfig({
  build: {
    // Always ship images as files. Vite would inline small ones as data: URLs,
    // which the pages' Content-Security-Policy blocks.
    assetsInlineLimit: 0,
    rollupOptions: {
      // The pages, in one build: the cat, the settings window, the note bubble.
      input: ['index.html', 'settings.html', 'bubble.html'],
    },
  },
});
