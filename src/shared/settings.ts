// Everything the user can change, shared by main (which owns it) and both
// pages. One set of rules checks it, whether it comes from config.json or
// from the settings page.

export interface Settings {
  /** 1 (small), 2 (medium) or 3 (large). See pixelScale(). */
  size: number;
  /** Where the cat sits along its seat: 0 is the left end, 1 the right end. */
  position: number;
  /** Which spontaneous moves the cat makes. */
  moves: { blink: boolean; stretch: boolean; sleep: boolean };
}

export const DEFAULT_SETTINGS: Settings = {
  size: 2,
  position: 1,
  moves: { blink: true, stretch: true, sleep: true },
};

/** The allowed values for each number, which the settings page's slider uses too. */
export const RANGES = {
  size: { min: 1, max: 3, step: 1 },
  position: { min: 0, max: 1 },
} as const;

/**
 * How big each sprite pixel is drawn, for a size: 1, 2 and 3 give 2×2, 3×3
 * and 4×4 blocks. Whole numbers keep the pixel art crisp.
 */
export function pixelScale(size: number): number {
  return size + 1;
}

/**
 * Turns anything (parsed JSON, a message from a page) into valid settings.
 * Each value that's usable is kept, clamped into its range; anything missing
 * or of the wrong type falls back to `fallback`.
 */
export function parseSettings(
  raw: unknown,
  fallback: Settings = DEFAULT_SETTINGS,
): Settings {
  const value = asRecord(raw);
  const moves = asRecord(value.moves);
  return {
    size: Math.round(numberIn(value.size, RANGES.size, fallback.size)),
    position: numberIn(value.position, RANGES.position, fallback.position),
    moves: {
      blink: booleanOr(moves.blink, fallback.moves.blink),
      stretch: booleanOr(moves.stretch, fallback.moves.stretch),
      sleep: booleanOr(moves.sleep, fallback.moves.sleep),
    },
  };
}

function asRecord(raw: unknown): Record<string, unknown> {
  return typeof raw === 'object' && raw !== null
    ? (raw as Record<string, unknown>)
    : {};
}

function numberIn(
  raw: unknown,
  range: { min: number; max: number },
  fallback: number,
): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.min(range.max, Math.max(range.min, raw));
}

function booleanOr(raw: unknown, fallback: boolean): boolean {
  return typeof raw === 'boolean' ? raw : fallback;
}
