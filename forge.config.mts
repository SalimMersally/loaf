import type { ForgeConfig } from '@electron-forge/shared-types';
import { MakerSquirrel } from '@electron-forge/maker-squirrel';
import { MakerDMG } from '@electron-forge/maker-dmg';
import { VitePlugin } from '@electron-forge/plugin-vite';
import { FusesPlugin } from '@electron-forge/plugin-fuses';
import { FuseV1Options, FuseVersion } from '@electron/fuses';
import { readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
    // No extension: each OS picks its own file (.ico on Windows, .icns on macOS).
    icon: 'assets/icons/icon',
    // macOS: sign the finished app "ad-hoc" (by no one, since there's no
    // Apple Developer ID). A downloaded app with no valid signature is
    // "damaged"; with this one, Privacy & Security → Open Anyway opens it.
    osxSign: {
      identity: '-',
      identityValidation: false,
      // The hardened runtime only loads code signed by the same team, and
      // ad-hoc has none.
      optionsForFile: () => ({ hardenedRuntime: false }),
    },
  },
  hooks: {
    // Electron ships Chromium's menus and messages in ~55 languages. Loaf
    // shows none of them, so the Windows build keeps only English: about
    // 10 MB off the installer. (On macOS they sit inside a signed framework,
    // which must stay untouched.)
    async packageAfterExtract(_config, buildPath, _electronVersion, platform) {
      if (platform !== 'win32') return;
      const locales = path.join(buildPath, 'locales');
      for (const file of await readdir(locales)) {
        if (file !== 'en-US.pak') await rm(path.join(locales, file));
      }
    },
  },
  rebuildConfig: {},
  makers: [
    // Windows: Loaf-Setup.exe
    new MakerSquirrel({
      setupExe: 'Loaf-Setup.exe',
      setupIcon: 'assets/icons/icon.ico',
      // The icon in Settings → Apps. Squirrel downloads it at install time,
      // so it must be a web address; without one it shows Electron's.
      iconUrl:
        'https://raw.githubusercontent.com/SalimMersally/loaf/main/assets/icons/icon.ico',
    }),
    // macOS: Loaf.dmg, open it and drag Loaf onto Applications
    new MakerDMG({ name: 'Loaf' }),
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
