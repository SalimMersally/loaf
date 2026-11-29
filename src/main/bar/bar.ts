import type { DisplayArea } from './geometry';

export type Edge = 'bottom' | 'left' | 'right' | 'top';

/** A horizontal stretch of the screen, from `minX` to `maxX`. */
export interface Span {
  minX: number;
  maxX: number;
}

/** What Loaf knows about the bar: the Windows taskbar or the macOS Dock. */
export interface BarInfo {
  edge: Edge;
  autoHides: boolean;
  /** How thick the bar is while it's shown, in DIPs. */
  thickness: number;
  /** The part of the edge the bar covers once shown, when that isn't all of it (the macOS Dock). */
  span?: Span;
}

/** The part of a bar that the screen's geometry can show: where it is and how thick. */
export type ShownBar = Pick<BarInfo, 'edge' | 'thickness'>;

/** Gaps smaller than this aren't a bar: a hidden Dock or taskbar can leave a few pixels. */
const MIN_BAR_THICKNESS = 10;

/**
 * Finds a bar that's shown on screen: the edge where the work area is
 * smaller than the display, with the gap as its thickness. Undefined when
 * there's no such gap, meaning the bar auto-hides.
 */
export function shownBar(
  { bounds, workArea }: DisplayArea,
  ignoredEdge?: Edge,
): ShownBar | undefined {
  const gaps: [Edge, number][] = [
    ['top', workArea.y - bounds.y],
    ['bottom', bounds.y + bounds.height - (workArea.y + workArea.height)],
    ['left', workArea.x - bounds.x],
    ['right', bounds.x + bounds.width - (workArea.x + workArea.width)],
  ];
  const [edge, thickness] = gaps
    .filter(([gapEdge]) => gapEdge !== ignoredEdge)
    .reduce((widest, gap) => (gap[1] > widest[1] ? gap : widest));

  return thickness >= MIN_BAR_THICKNESS ? { edge, thickness } : undefined;
}
