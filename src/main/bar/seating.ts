import type { BarInfo } from './bar';
import type { DisplayArea, Point, Size } from './geometry';

/** The cat as seating sees it: its size on screen, and how far its paws hang over the bar. */
export interface CatFootprint extends Size {
  pawOverlap: number;
}

/**
 * Where the cat can sit: `y` is the top of the cat's window, and its left
 * edge can go anywhere from `minX` to `maxX`.
 */
export interface Seat {
  y: number;
  minX: number;
  maxX: number;
}

/**
 * Where the cat sits, for any bar layout:
 * - bar at the bottom, shown: on the bar, paws slightly over it
 * - bar at the bottom, auto-hidden: on the floor, and on the bar while it's showing
 * - bar on any other edge: on the floor
 *
 * The floor is the bottom edge of the screen. The cat stays beside a bar on
 * the left or right, because the work area ends where that bar starts.
 */
export function chooseSeat(
  bar: BarInfo,
  display: DisplayArea,
  cat: CatFootprint,
  barShowing: boolean,
): Seat {
  const { bounds, workArea } = display;
  const screenBottom = bounds.y + bounds.height;
  const minX = workArea.x;
  const maxX = workArea.x + workArea.width - cat.width;

  const onBar = bar.edge === 'bottom' && (!bar.autoHides || barShowing);
  if (!onBar) {
    // Nothing on the floor for the paws to hang over.
    return { y: screenBottom - cat.height, minX, maxX };
  }

  const barTop = screenBottom - bar.thickness;
  return { y: barTop - cat.height + cat.pawOverlap, minX, maxX };
}

/** The spot halfway along the seat. */
export function middleOf(seat: Seat): Point {
  return { x: Math.round((seat.minX + seat.maxX) / 2), y: seat.y };
}
