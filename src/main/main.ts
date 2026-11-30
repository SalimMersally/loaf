import { app } from 'electron';
import started from 'electron-squirrel-startup';
import path from 'node:path';

import {
  DEFAULT_SETTINGS,
  pixelScale,
  type Settings,
} from '../shared/settings';
import { sprites } from '../shared/sprites';
import type { CatFootprint } from './bar/seating';
import { CatWindow } from './cat-window';
import { ConfigFile } from './config';
import { NoteBubble } from './note-bubble';
import { currentPlatform } from './platform';
import type { Platform } from './platform/platform';
import { type SeatingSettings, SeatKeeper } from './seat-keeper';
import { SettingsStore } from './settings-store';
import { SettingsWindow } from './settings-window';
import { LoafTray } from './tray';

// Kept for the app's whole life: a Tray that nothing references gets
// garbage-collected, and its icon disappears.
// oxlint-disable-next-line no-unused-vars -- only held, never read
let tray: LoafTray | undefined;

/** The cat's size on screen, for the size chosen in the settings. */
function footprintFor(size: number, platform: Platform): CatFootprint {
  const scale = pixelScale(size);
  return {
    width: sprites.frameWidth * scale,
    height: sprites.frameHeight * scale,
    pawOverlap: platform.pawsCanOverlapBar ? sprites.pawOverlap * scale : 0,
  };
}

function seatingFor(settings: Settings, platform: Platform): SeatingSettings {
  return {
    footprint: footprintFor(settings.size, platform),
    position: settings.position,
  };
}

/**
 * Only the installed app registers itself: from `npm start` it would make
 * the bare Electron binary start at every login.
 */
function followStartAtLogin(platform: Platform, settings: Settings): void {
  if (app.isPackaged) platform.startAtLogin(settings.startAtLogin);
}

async function start(): Promise<void> {
  const platform = currentPlatform();
  const configFile = new ConfigFile(
    path.join(app.getPath('userData'), 'config.json'),
  );
  const settings = new SettingsStore(configFile, await configFile.load());
  const seats = new SeatKeeper(
    platform,
    seatingFor(settings.current, platform),
    (position) => settings.update({ position }),
  );

  platform.hideAppIcon();
  // Find the spot first, so the window opens in the right place.
  const cat = new CatWindow(
    platform,
    footprintFor(settings.current.size, platform),
    await seats.findSpot(),
    settings.current,
  );
  seats.keepSeated(cat);
  cat.onDragTo((x) => seats.dragTo(x));
  cat.onDragEnd(() => seats.endDrag());
  cat.handleWalks({
    walkAway: (distance) => seats.walkAway(distance),
    walkHome: () => seats.walkHome(),
  });

  const bubble = new NoteBubble(platform, cat);
  cat.onSayNote(() => {
    if (settings.current.notes) bubble.say();
  });

  // Every change reaches everyone who applies part of it: main resizes and
  // re-seats the cat, the cat's page takes the moves.
  followStartAtLogin(platform, settings.current);
  settings.onChange((changed) => {
    followStartAtLogin(platform, changed);
    cat.resize(footprintFor(changed.size, platform));
    seats.apply(seatingFor(changed, platform));
    cat.showSettings(changed);
  });

  const settingsWindow = new SettingsWindow(platform, settings);
  tray = new LoafTray(platform, cat, {
    resetPosition: () =>
      settings.update({ position: DEFAULT_SETTINGS.position }),
    openSettings: () => settingsWindow.open(),
  });

  // Someone launched Loaf again (that copy quits right away, see below):
  // bring the cat back in case it was hidden.
  app.on('second-instance', () => cat.show());
}

if (started) {
  // The Windows installer briefly runs the app to create and remove shortcuts.
  currentPlatform().cleanUpOnUninstall();
  app.quit();
} else if (!app.requestSingleInstanceLock()) {
  // Another Loaf is already running. It gets a 'second-instance' event, and
  // this copy leaves.
  app.quit();
} else {
  void app.whenReady().then(start);
}
