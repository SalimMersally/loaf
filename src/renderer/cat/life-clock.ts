import {
  DEFAULT_SETTINGS,
  type Move,
  type Settings,
} from '../../shared/settings';
import { type Between, TIMINGS } from '../../shared/timings';
import type { CatEvent } from './cat-brain';

/**
 * The cat's spontaneous life: blinks, looks around, grooms, yawns, walks and
 * wants to say a little note at random times, and gets sleepy when nobody
 * clicks it for a while. It just suggests
 * events; the brain decides whether they fit what the cat is doing right
 * now. Moves and notes turned off in the settings are never suggested.
 */
export class LifeClock {
  private moves = DEFAULT_SETTINGS.moves;
  private notes = DEFAULT_SETTINGS.notes;
  private sleepTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly tell: (event: CatEvent) => void,
    private readonly random: () => number = Math.random,
  ) {}

  start(): void {
    this.every(TIMINGS.blinkEvery, () => this.suggest('blink', 'blinkDue'));
    this.every(TIMINGS.lookEvery, () => this.suggest('look', 'lookDue'));
    this.every(TIMINGS.groomEvery, () => this.suggest('groom', 'groomDue'));
    this.every(TIMINGS.yawnEvery, () => this.suggest('yawn', 'yawnDue'));
    this.every(TIMINGS.walkEvery, () => this.suggest('walk', 'walkDue'));
    this.every(TIMINGS.noteEvery, () => this.wantNote());
    this.restartSleepCountdown();
  }

  /** Follows the settings: which moves are on, and whether notes are. */
  apply(settings: Settings): void {
    const sleepChanged = settings.moves.sleep !== this.moves.sleep;
    this.moves = settings.moves;
    this.notes = settings.notes;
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

  private suggest(move: Move, event: CatEvent): void {
    if (this.moves[move]) this.tell(event);
  }

  /**
   * A sleeping cat wakes up for a note, so with notes off it isn't asked.
   * Like a click, a note gives it a full wait before it dozes off again.
   */
  private wantNote(): void {
    if (!this.notes) return;
    this.tell('noteWanted');
    this.restartSleepCountdown();
  }

  /** Calls `suggest` again and again, each time after a new random wait. */
  private every(wait: Between, suggest: () => void): void {
    setTimeout(
      () => {
        suggest();
        this.every(wait, suggest);
      },
      wait.min + this.random() * (wait.max - wait.min),
    );
  }
}
