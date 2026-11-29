import { app, screen } from 'electron';
import started from 'electron-squirrel-startup';

import { type CatFootprint, middleOf, seatOnBottomBar } from './bar/seating';
import { CatWindow } from './cat-window';
import { currentPlatform } from './platform';
import { LoafTray } from './tray';

/** The placeholder sprite's measurements, in sprite pixels. Skins take over in M5. */
const SPRITE = { width: 32, height: 32, pawOverlap: 2 };

/** Each sprite pixel is drawn as a SCALE × SCALE block. Becomes a setting in M9. */
const SCALE = 3;

// Kept for the app's whole life: a Tray that nothing references gets
// garbage-collected, and its icon disappears.
let tray: LoafTray | undefined;

function start(): void {
  const platform = currentPlatform();
  const catFootprint: CatFootprint = {
    width: SPRITE.width * SCALE,
    height: SPRITE.height * SCALE,
    pawOverlap: platform.pawsCanOverlapBar ? SPRITE.pawOverlap * SCALE : 0,
  };
  const seat = seatOnBottomBar(
    screen.getPrimaryDisplay().workArea,
    catFootprint,
  );

  platform.hideAppIcon();
  const cat = new CatWindow(platform, catFootprint, middleOf(seat));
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
