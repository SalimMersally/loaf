import { type Between, TIMINGS } from '../shared/timings';
import type { CatEvent } from './cat-brain';

/**
 * The cat's spontaneous life: blinks and stretches at random times, and
 * getting sleepy when nobody clicks it for a while. This is the only place
 * with randomness. It just suggests events; the brain decides whether they
 * fit what the cat is doing right now.
 */
export class LifeClock {
  private sleepTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly tell: (event: CatEvent) => void,
    private readonly random: () => number = Math.random,
  ) {}

  start(): void {
    this.repeat('blinkDue', TIMINGS.blinkEvery);
    this.repeat('stretchDue', TIMINGS.stretchEvery);
    this.restartSleepCountdown();
  }

  /** Someone clicked the cat: it gets sleepy only after another full wait. */
  restartSleepCountdown(): void {
    clearTimeout(this.sleepTimer);
    this.sleepTimer = setTimeout(() => {
      this.tell('sleepy');
      // If the cat was busy and stayed awake, it tries again later.
      this.restartSleepCountdown();
    }, TIMINGS.sleepAfterMs);
  }

  /** Sends `event` again and again, each time after a new random wait. */
  private repeat(event: CatEvent, wait: Between): void {
    const ms = wait.min + this.random() * (wait.max - wait.min);
    setTimeout(() => {
      this.tell(event);
      this.repeat(event, wait);
    }, ms);
  }
}
