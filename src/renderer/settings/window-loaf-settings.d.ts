import type { SettingsApi } from '../../shared/settings-api';

declare global {
  interface Window {
    /** The settings page's API from main, added by src/preload/settings-preload.ts. */
    loafSettings: SettingsApi;
  }
}
