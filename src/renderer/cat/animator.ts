import type { Animation } from '../../shared/sprites';

/**
 * Plays one animation at a time by telling `showFrame` which frame to show.
 *
 * The frame comes from the clock, so the speed stays right even if a tick
 * runs late. Between frames it sleeps until the next one is due instead of
 * checking 60 times a second: an idle cat at 3 fps wakes up 3 times a second.
 */
export class Animator {
  private timer: ReturnType<typeof setTimeout> | undefined;

  /**
   * Plays `animation`, replacing whatever was playing. A looping one runs
   * until the next play(); one that doesn't loop stays on its last frame and
   * calls `onEnd`.
   */
  play(
    animation: Animation,
    showFrame: (frame: number) => void,
    onEnd?: () => void,
  ): void {
    this.stop();
    const startedAt = performance.now();
    const frameMs = 1000 / animation.fps;
    let shownFrame: number | undefined;

    const tick = () => {
      const elapsed = performance.now() - startedAt;
      const framesSoFar = Math.floor(elapsed / frameMs);
      if (!animation.loop && framesSoFar >= animation.frames) {
        this.timer = undefined;
        onEnd?.();
        return;
      }

      const frame = framesSoFar % animation.frames;
      if (frame !== shownFrame) {
        shownFrame = frame;
        showFrame(frame);
      }
      this.timer = setTimeout(tick, (framesSoFar + 1) * frameMs - elapsed);
    };
    tick();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }
}
