import type { AnimationName } from '../shared/skin';

/** What the cat is doing. M7 adds blinking, stretching, sleeping and hopping. */
export type CatState = 'idle' | 'reacting';

/** What can happen to the cat. */
export type CatEvent = 'clicked' | 'animationEnded';

/**
 * The cat's behaviour as a table: each state, the animation it plays, and
 * which event leads to which state. An event a state doesn't list is
 * ignored, which is how clicks during a reaction do nothing.
 */
const BEHAVIOUR: Record<
  CatState,
  { plays: AnimationName; on: Partial<Record<CatEvent, CatState>> }
> = {
  idle: { plays: 'idle', on: { clicked: 'reacting' } },
  reacting: { plays: 'happy', on: { animationEnded: 'idle' } },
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
