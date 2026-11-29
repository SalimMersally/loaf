import { app } from 'electron';
import started from 'electron-squirrel-startup';

import { type CatFootprint, middleOf } from './bar/seating';
import { CatWindow } from './cat-window';
import { currentPlatform } from './platform';
import { SeatKeeper } from './seat-keeper';
import { LoafTray } from './tray';

/** The placeholder sprite's measurements, in sprite pixels. Skins take over in M5. */
const SPRITE = { width: 32, height: 32, pawOverlap: 2 };

/** Each sprite pixel is drawn as a SCALE × SCALE block. Becomes a setting in M9. */
const SCALE = 3;

// Kept for the app's whole life: a Tray that nothing references gets
// garbage-collected, and its icon disappears.
// oxlint-disable-next-line no-unused-vars -- only held, never read
let tray: LoafTray | undefined;

async function start(): Promise<void> {
  const platform = currentPlatform();
  const catFootprint: CatFootprint = {
    width: SPRITE.width * SCALE,
    height: SPRITE.height * SCALE,
    pawOverlap: platform.pawsCanOverlapBar ? SPRITE.pawOverlap * SCALE : 0,
  };
  const seats = new SeatKeeper(platform, catFootprint);

  platform.hideAppIcon();
  // Find the seat first, so the window opens in the right place.
  const firstSeat = await seats.findSeat();
  const cat = new CatWindow(platform, catFootprint, middleOf(firstSeat));
  seats.keepSeated(cat);
  tray = new LoafTray(platform, cat);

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
