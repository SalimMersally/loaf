// The cat window's page. Like main.ts on the other side, it only wires the
// pieces together: clicks and the life clock send events to the brain, the
// brain picks an animation, the animator plays it on the canvas. Drags go to
// main, which moves the window.
import { type AnimationName, defaultSkin } from '../../shared/skin';
import { Animator } from './animator';
import { CatBrain, type CatEvent } from './cat-brain';
import { CatCanvas } from './cat-canvas';
import { LifeClock } from './life-clock';
import { handlePointer } from './pointer';
import { loadStrips } from './skin-images';

async function start(): Promise<void> {
  const canvasElement = document.querySelector<HTMLCanvasElement>('#cat');
  if (!canvasElement) throw new Error('The page has no #cat canvas');

  const skin = defaultSkin;
  const strips = await loadStrips(skin);
  const canvas = new CatCanvas(canvasElement, skin);
  const animator = new Animator();
  const brain = new CatBrain();
  const life = new LifeClock(tell);

  function play(name: AnimationName): void {
    animator.play(
      skin.animations[name],
      (frame) => canvas.draw(strips[name], frame),
      () => tell('animationEnded'),
    );
  }

  function tell(event: CatEvent): void {
    const next = brain.handle(event);
    if (next) play(next);
  }

  // Only the cat's own pixels count, not the transparent corners. A drag
  // moves the cat without changing its mood, but it's still attention.
  handlePointer(canvasElement, (x, y) => canvas.isCatAt(x, y), {
    onClick() {
      life.restartSleepCountdown();
      tell('clicked');
    },
    onDrag: (windowX) => window.loaf.dragTo(windowX),
    onDragEnd() {
      life.restartSleepCountdown();
      window.loaf.dragEnded();
    },
  });

  // Main tells us when the cat jumps onto or off an auto-hidden bar.
  window.loaf.onHop(() => tell('hopped'));

  // Which moves are on is this page's part of the settings.
  window.loaf.onSettingsChange((settings) => life.apply(settings));

  // A new size resizes the window: draw at the new size right away.
  window.addEventListener('resize', () => canvas.redraw());

  play(brain.animation);
  life.start();
}

void start();
