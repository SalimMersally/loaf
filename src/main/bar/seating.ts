import type { Point, Rect, Size } from './geometry';

/** The cat as seating sees it: its size on screen, and how far its paws hang over the edge it sits on. */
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
 * The simple case: the bar is at the bottom of the screen and always shown,
 * so the cat sits on the bottom edge of the work area with its paws slightly
 * over the bar. The other bar layouts come in M4.
 */
export function seatOnBottomBar(workArea: Rect, cat: CatFootprint): Seat {
  return {
    y: workArea.y + workArea.height - cat.height + cat.pawOverlap,
    minX: workArea.x,
    maxX: workArea.x + workArea.width - cat.width,
  };
}

/** The spot halfway along the seat. */
export function middleOf(seat: Seat): Point {
  return { x: Math.round((seat.minX + seat.maxX) / 2), y: seat.y };
}
