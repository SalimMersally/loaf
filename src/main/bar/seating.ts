import type { BarInfo, Span } from './bar';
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

/** On the floor, the cat keeps this far from the screen's left and right edges (and their rounded corners). */
const FLOOR_EDGE_GAP = 24;

/**
 * Where the cat lives: on a shown bar at the bottom (only along the part the
 * bar covers), otherwise on the floor, the bottom edge of the screen. Beside
 * a bar on the left or right, because the work area ends where it starts.
 */
export function restingSeat(
  bar: BarInfo,
  display: DisplayArea,
  cat: CatFootprint,
): Seat {
  return bar.edge === 'bottom' && !bar.autoHides
    ? barSeat(bar, display, cat)
    : floorSeat(display, cat);
}

/**
 * Where the cat goes while an auto-hidden bar at the bottom is showing: up
 * onto the bar, but only if the bar slid in under the cat (its middle at
 * `catX`). Undefined when the cat stays where it is.
 */
export function seatOnShowingBar(
  bar: BarInfo,
  display: DisplayArea,
  cat: CatFootprint,
  catX: number,
): Seat | undefined {
  if (bar.edge !== 'bottom' || !bar.autoHides) return undefined;
  const span = barSpan(bar, display);
  const catMiddle = catX + cat.width / 2;
  const underCat = catMiddle >= span.minX && catMiddle <= span.maxX;
  return underCat ? barSeat(bar, display, cat) : undefined;
}

/** The spot `along` the seat: 0 is its left end, 1 its right end. */
export function spotAlong(seat: Seat, along: number): Point {
  return {
    x: Math.round(seat.minX + along * (seat.maxX - seat.minX)),
    y: seat.y,
  };
}

/** How far along the seat `x` is, from 0 (left end) to 1 (right end). */
export function alongSeat(seat: Seat, x: number): number {
  if (seat.maxX === seat.minX) return 0.5;
  return clamp((x - seat.minX) / (seat.maxX - seat.minX), 0, 1);
}

/** The spot on the seat closest to `x`. */
export function spotNear(seat: Seat, x: number): Point {
  return { x: Math.round(clamp(x, seat.minX, seat.maxX)), y: seat.y };
}

function barSeat(bar: BarInfo, display: DisplayArea, cat: CatFootprint): Seat {
  const { bounds } = display;
  const barTop = bounds.y + bounds.height - bar.thickness;
  return {
    y: barTop - cat.height + cat.pawOverlap,
    ...leftEdgeRange(barSpan(bar, display), cat),
  };
}

function floorSeat(display: DisplayArea, cat: CatFootprint): Seat {
  const { bounds, workArea } = display;
  return {
    // Nothing on the floor for the paws to hang over.
    y: bounds.y + bounds.height - cat.height,
    ...leftEdgeRange(
      {
        minX: workArea.x + FLOOR_EDGE_GAP,
        maxX: workArea.x + workArea.width - FLOOR_EDGE_GAP,
      },
      cat,
    ),
  };
}

/** The part of the screen a shown bar covers: its span if known, else the work area's width. */
function barSpan(bar: BarInfo, display: DisplayArea): Span {
  const { workArea } = display;
  return bar.span ?? { minX: workArea.x, maxX: workArea.x + workArea.width };
}

/** Where the cat's left edge can go so the whole cat stays within `span`. */
function leftEdgeRange(span: Span, cat: CatFootprint): Span {
  const maxX = span.maxX - cat.width;
  if (maxX >= span.minX) return { minX: span.minX, maxX };
  // The span is narrower than the cat: centre the cat on it.
  const centred = Math.round((span.minX + span.maxX - cat.width) / 2);
  return { minX: centred, maxX: centred };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
