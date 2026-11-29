import { app, screen } from 'electron';
import started from 'electron-squirrel-startup';

import { type CatFootprint, middleOf, seatOnBottomBar } from './bar/seating';
import { createCatWindow } from './cat-window';
import { currentPlatform } from './platform';

/** The placeholder sprite's measurements, in sprite pixels. Skins take over in M5. */
const SPRITE = { width: 32, height: 32, pawOverlap: 2 };

/** Each sprite pixel is drawn as a SCALE × SCALE block. Becomes a setting in M9. */
const SCALE = 3;

function start(): void {
  const platform = currentPlatform();
  const cat: CatFootprint = {
    width: SPRITE.width * SCALE,
    height: SPRITE.height * SCALE,
    pawOverlap: SPRITE.pawOverlap * SCALE,
  };
  const seat = seatOnBottomBar(screen.getPrimaryDisplay().workArea, cat);

  platform.hideAppIcon();
  createCatWindow(platform, cat, middleOf(seat));
}

// The Windows installer briefly runs the app to create and remove shortcuts.
// `started` is true during those runs, and the app should quit right away.
if (started) {
  app.quit();
} else {
  void app.whenReady().then(start);
}
