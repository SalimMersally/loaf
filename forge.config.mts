import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerZIP } from '@electron-forge/maker-zip';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
  },
  rebuildConfig: {},
  makers: [
    // Windows: Loaf-Setup.exe
    new MakerSquirrel({ setupExe: 'Loaf-Setup.exe' }),
    // macOS: a .zip with the .app inside
    new MakerZIP({}, ['darwin']),
  ],
  plugins: [
    new VitePlugin({
      build: [
        {
          entry: 'src/main/main.ts',
          config: 'vite.main.config.mts',
          target: 'main',
        },
        {
          // The bridge between main and the cat's page (window.loaf).
          entry: 'src/preload/cat-preload.ts',
          config: 'vite.preload.config.mts',
          target: 'preload',
        },
        {
          // The bridge between main and the settings page (window.loafSettings).
          entry: 'src/preload/settings-preload.ts',
          config: 'vite.preload.config.mts',
          target: 'preload',
        },
      ],
      renderer: [
        {
          // Both pages (index.html, settings.html) in one build. Forge turns
          // this name into the PAGES_VITE_* constants.
          name: 'pages',
          config: 'vite.renderer.config.mts',
        },
      ],
    }),
    // Turns off Electron features Loaf never uses, in the packaged app.
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true,
    }),
  ],
};

export default config;
