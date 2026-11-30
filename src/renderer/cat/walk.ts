import { TIMINGS } from '../../shared/timings';

export type Heading = 'left' | 'right';

/** A walk away from home: which way, and how far in cat widths (negative is left). */
export interface Walk {
  heading: Heading;
  distance: number;
}

/**
 * Plans a walk from `position` along the seat (0 left end, 1 right end),
 * mostly toward the side with more room: it heads left with chance `position`.
 */
export function planWalk(position: number, random = Math.random): Walk {
  const heading = random() < position ? 'left' : 'right';
  const { min, max } = TIMINGS.walkDistance;
  const length = min + random() * (max - min);
  return { heading, distance: heading === 'left' ? -length : length };
}

export function turnAround(heading: Heading): Heading {
  return heading === 'left' ? 'right' : 'left';
}
