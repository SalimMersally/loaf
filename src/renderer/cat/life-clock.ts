import { DEFAULT_SETTINGS, type Settings } from '../../shared/settings';
import { type Between, TIMINGS } from '../../shared/timings';
import type { CatEvent } from './cat-brain';

/**
 * The cat's spontaneous life: blinks and stretches at random times, and
 * getting sleepy when nobody clicks it for a while. This is the only place
 * with randomness. It just suggests events; the brain decides whether they
 * fit what the cat is doing right now. Moves turned off in the settings are
 * never suggested.
 */
export class LifeClock {
  private moves = DEFAULT_SETTINGS.moves;
  private sleepTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly tell: (event: CatEvent) => void,
    private readonly random: () => number = Math.random,
  ) {}

  start(): void {
    this.repeat('blinkDue', TIMINGS.blinkEvery, () => this.moves.blink);
    this.repeat('stretchDue', TIMINGS.stretchEvery, () => this.moves.stretch);
    this.restartSleepCountdown();
  }

  /** Follows the settings: which moves are on. */
  apply(settings: Settings): void {
    const sleepChanged = settings.moves.sleep !== this.moves.sleep;
    this.moves = settings.moves;
    if (sleepChanged) this.restartSleepCountdown();
  }

  /** Someone clicked the cat: it gets sleepy only after another full wait. */
  restartSleepCountdown(): void {
    clearTimeout(this.sleepTimer);
    if (!this.moves.sleep) return;
    this.sleepTimer = setTimeout(() => {
      this.tell('sleepy');
      // If the cat was busy and stayed awake, it tries again later.
      this.restartSleepCountdown();
    }, TIMINGS.sleepAfterMs);
  }

  /**
   * Suggests `event` again and again, each time after a new random wait,
   * whenever `enabled()` says that move is on.
   */
  private repeat(event: CatEvent, wait: Between, enabled: () => boolean): void {
    const ms = wait.min + this.random() * (wait.max - wait.min);
    setTimeout(() => {
      if (enabled()) this.tell(event);
      this.repeat(event, wait, enabled);
    }, ms);
  }
}
