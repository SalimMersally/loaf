import { app } from 'electron';
import started from 'electron-squirrel-startup';
import path from 'node:path';

import { defaultSkin } from '../shared/skin';
import type { CatFootprint } from './bar/seating';
import { CatWindow } from './cat-window';
import { ConfigFile } from './config';
import { currentPlatform } from './platform';
import { SeatKeeper } from './seat-keeper';
import { LoafTray } from './tray';

/** Each sprite pixel is drawn as a SCALE × SCALE block. Becomes a setting in M9. */
const SCALE = 3;

// Kept for the app's whole life: a Tray that nothing references gets
// garbage-collected, and its icon disappears.
// oxlint-disable-next-line no-unused-vars -- only held, never read
let tray: LoafTray | undefined;

async function start(): Promise<void> {
  const platform = currentPlatform();
  const skin = defaultSkin;
  const catFootprint: CatFootprint = {
    width: skin.frameWidth * SCALE,
    height: skin.frameHeight * SCALE,
    pawOverlap: platform.pawsCanOverlapBar ? skin.pawOverlap * SCALE : 0,
  };

  const configFile = new ConfigFile(
    path.join(app.getPath('userData'), 'config.json'),
  );
  const config = await configFile.load();
  const seats = new SeatKeeper(
    platform,
    catFootprint,
    config.position,
    (position) => {
      configFile.save({ ...config, position }).catch((error: unknown) => {
        console.error('Could not save the cat position:', error);
      });
    },
  );

  platform.hideAppIcon();
  // Find the spot first, so the window opens in the right place.
  const cat = new CatWindow(platform, catFootprint, await seats.findSpot());
  seats.keepSeated(cat);
  cat.onDragTo((x) => seats.dragTo(x));
  cat.onDragEnd(() => seats.endDrag());
  tray = new LoafTray(platform, cat, () => seats.resetPosition());

  // Someone launched Loaf again (that copy quits right away, see below):
  // bring the cat back in case it was hidden.
  app.on('second-instance', () => cat.show());
}

if (started) {
  // The Windows installer briefly runs the app to create and remove shortcuts.
  app.quit();
} else if (!app.requestSingleInstanceLock()) {
  // Another Loaf is already running. It gets a 'second-instance' event, and
  // this copy leaves.
  app.quit();
} else {
  void app.whenReady().then(start);
}
