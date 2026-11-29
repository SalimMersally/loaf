import type { AnimationName } from '../../shared/skin';

/** What the cat is doing. */
export type CatState =
  | 'idle'
  | 'blinking'
  | 'stretching'
  | 'reacting'
  | 'sleeping'
  | 'wakingUp'
  | 'hopping';

/** What can happen to the cat. */
export type CatEvent =
  | 'clicked'
  | 'animationEnded'
  | 'blinkDue'
  | 'stretchDue'
  | 'sleepy'
  | 'hopped';

/**
 * The cat's behaviour as a table: each state, the animation it plays, and
 * which event leads to which state. An event a state doesn't list is
 * ignored: clicks during a reaction, blinks while asleep, and so on.
 */
const BEHAVIOUR: Record<
  CatState,
  { plays: AnimationName; on: Partial<Record<CatEvent, CatState>> }
> = {
  idle: {
    plays: 'idle',
    on: {
      clicked: 'reacting',
      blinkDue: 'blinking',
      stretchDue: 'stretching',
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
  stretching: {
    plays: 'stretch',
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
  sleeping: {
    plays: 'sleep',
    on: { clicked: 'wakingUp', hopped: 'hopping' },
  },
  // A cat stretches when it wakes up.
  wakingUp: {
    plays: 'stretch',
    on: { animationEnded: 'idle', hopped: 'hopping' },
  },
  hopping: {
    plays: 'jump',
    on: { animationEnded: 'idle' },
  },
};

/** The cat's state machine. It only decides; the renderer plays the animations. */
export class CatBrain {
  private state: CatState = 'idle';

  /** The animation for the current state. */
  get animation(): AnimationName {
    return BEHAVIOUR[this.state].plays;
  }

  /** Feeds in an event. Returns the animation to switch to, or undefined if nothing changes. */
  handle(event: CatEvent): AnimationName | undefined {
    const next = BEHAVIOUR[this.state].on[event];
    if (!next) return undefined;
    this.state = next;
    return this.animation;
  }
}
