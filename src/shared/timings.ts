// The cat's behaviour timings, in one place for both processes.

/** A random wait, picked fresh each time between `min` and `max` ms. */
export interface Between {
  min: number;
  max: number;
}

export const TIMINGS = {
  /** How often the cat blinks. */
  blinkEvery: { min: 3_000, max: 8_000 } satisfies Between,
  /** How often it looks around. */
  lookEvery: { min: 20_000, max: 60_000 } satisfies Between,
  /** How often it grooms a paw. */
  groomEvery: { min: 60_000, max: 240_000 } satisfies Between,
  /** How often it yawns. */
  yawnEvery: { min: 120_000, max: 300_000 } satisfies Between,
  /** It falls asleep after this long without a click. */
  sleepAfterMs: 5 * 60_000,
  /** How long a jump onto or off an auto-hidden bar takes. */
  hopMs: 350,
};
