import type { AnimationName } from '../../shared/sprites';

/** What the cat is doing. */
export type CatState =
  | 'idle'
  | 'blinking'
  | 'looking'
  | 'grooming'
  | 'yawning'
  | 'reacting'
  | 'sleeping'
  | 'wakingUp'
  | 'walkingAway'
  | 'lookingAway'
  | 'walkingHome'
  | 'hopping';

/** What can happen to the cat. */
export type CatEvent =
  | 'clicked'
  | 'animationEnded'
  | 'blinkDue'
  | 'lookDue'
  | 'groomDue'
  | 'yawnDue'
  | 'sleepy'
  | 'hopped'
  | 'walkDue'
  /** Main says the walking cat stopped. */
  | 'arrived'
  /** A double-click, or the life clock: time for a little note. */
  | 'noteWanted';

/** What the brain asks for beyond animations: the bubble, and moving the window. */
export interface CatActions {
  sayNote(): void;
  walkAway(): void;
  walkHome(): void;
}

/**
 * The cat's behaviour as a table: each state, the animation it plays, the
 * action it starts when it begins, and which event leads to which state. An
 * event a state doesn't list is ignored: clicks during a reaction, blinks
 * while asleep, and so on.
 */
const BEHAVIOUR: Record<
  CatState,
  {
    plays: AnimationName;
    starts?: 'walkAway' | 'walkHome';
    on: Partial<Record<CatEvent, CatState>>;
  }
> = {
  idle: {
    plays: 'idle',
    on: {
      clicked: 'reacting',
      blinkDue: 'blinking',
      lookDue: 'looking',
      groomDue: 'grooming',
      yawnDue: 'yawning',
      walkDue: 'walkingAway',
      sleepy: 'sleeping',
      hopped: 'hopping',
    },
  },
  blinking: {
    plays: 'blink',
    on: {
      animationEnded: 'idle',
      clicked: 'reacting',
      sleepy: 'sleeping',
      hopped: 'hopping',
    },
  },
  // Looking around, grooming and yawning: short moves, like a blink.
  looking: {
    plays: 'look',
    on: {
      animationEnded: 'idle',
      clicked: 'reacting',
      sleepy: 'sleeping',
      hopped: 'hopping',
    },
  },
  grooming: {
    plays: 'groom',
    on: {
      animationEnded: 'idle',
      clicked: 'reacting',
      sleepy: 'sleeping',
      hopped: 'hopping',
    },
  },
  yawning: {
    plays: 'yawn',
    on: {
      animationEnded: 'idle',
      clicked: 'reacting',
      sleepy: 'sleeping',
      hopped: 'hopping',
    },
  },
  reacting: {
    plays: 'happy',
    on: { animationEnded: 'idle', hopped: 'hopping' },
  },
  // A click or a note wakes the cat. It says the note once it has stretched.
  sleeping: {
    plays: 'sleep',
    on: { clicked: 'wakingUp', noteWanted: 'wakingUp', hopped: 'hopping' },
  },
  // The only time the cat stretches: when it wakes up.
  wakingUp: {
    plays: 'stretch',
    on: { animationEnded: 'idle', hopped: 'hopping' },
  },
  // A walk: out a little way, a look around, and back home. Clicks and
  // sleepiness wait, so the cat always comes back. A hop, or a drag (main
  // stops the walk, and the cat arrives early), cuts it short.
  walkingAway: {
    plays: 'walk',
    starts: 'walkAway',
    on: { arrived: 'lookingAway', hopped: 'hopping' },
  },
  lookingAway: {
    plays: 'look',
    on: { animationEnded: 'walkingHome', hopped: 'hopping' },
  },
  walkingHome: {
    plays: 'walk',
    starts: 'walkHome',
    on: { arrived: 'idle', hopped: 'hopping' },
  },
  hopping: {
    plays: 'jump',
    on: { animationEnded: 'idle' },
  },
};

/**
 * The cat's state machine. It only decides: the renderer plays the
 * animations, and `actions` show the bubble and move the window.
 */
export class CatBrain {
  private state: CatState = 'idle';

  constructor(private readonly actions: CatActions) {}

  /** The animation for the current state. */
  get animation(): AnimationName {
    return BEHAVIOUR[this.state].plays;
  }

  /** Feeds in an event. Returns the animation to switch to, or undefined if nothing changes. */
  handle(event: CatEvent): AnimationName | undefined {
    if (this.saysNoteOn(event)) this.actions.sayNote();
    const next = BEHAVIOUR[this.state].on[event];
    if (!next) return undefined;
    this.state = next;
    const action = BEHAVIOUR[next].starts;
    if (action) this.actions[action]();
    return this.animation;
  }

  /**
   * Saying a note isn't a state of its own, so it sits beside the table.
   * An awake cat says one straight away; a sleeping one wakes up first and
   * says it when its stretch ends.
   */
  private saysNoteOn(event: CatEvent): boolean {
    switch (this.state) {
      case 'sleeping':
        return false;
      case 'wakingUp':
        return event === 'animationEnded';
      default:
        return event === 'noteWanted';
    }
  }
}
