import type { Animation } from '../shared/skin';

/**
 * Plays an animation by telling `showFrame` which frame to show.
 *
 * The frame comes from the clock, so the speed stays right even if a tick
 * runs late. Between frames it sleeps until the next one is due instead of
 * checking 60 times a second: an idle cat at 3 fps wakes up 3 times a second.
 */
export class Animator {
  private timer: ReturnType<typeof setTimeout> | undefined;
  private shownFrame: number | undefined;

  constructor(private readonly showFrame: (frame: number) => void) {}

  play(animation: Animation): void {
    this.stop();
    const startedAt = performance.now();
    const frameMs = 1000 / animation.fps;

    const tick = () => {
      const elapsed = performance.now() - startedAt;
      const framesSoFar = Math.floor(elapsed / frameMs);
      const frame = framesSoFar % animation.frames;
      if (frame !== this.shownFrame) {
        this.shownFrame = frame;
        this.showFrame(frame);
      }
      this.timer = setTimeout(tick, (framesSoFar + 1) * frameMs - elapsed);
    };
    tick();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.shownFrame = undefined;
  }
}
