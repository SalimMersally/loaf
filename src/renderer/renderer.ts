// The cat window's page. Like main.ts on the other side, it only wires the
// pieces together: clicks and the life clock send events to the brain, the
// brain picks an animation, the animator plays it on the canvas.
import { type AnimationName, defaultSkin } from '../shared/skin';
import { Animator } from './animator';
import { CatBrain, type CatEvent } from './cat-brain';
import { CatCanvas } from './cat-canvas';
import { LifeClock } from './life-clock';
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

  // Only the cat's own pixels count, not the transparent corners.
  canvasElement.addEventListener('click', (event) => {
    if (!canvas.isCatAt(event.offsetX, event.offsetY)) return;
    life.restartSleepCountdown();
    tell('clicked');
  });
  canvasElement.addEventListener('mousemove', (event) => {
    const overCat = canvas.isCatAt(event.offsetX, event.offsetY);
    canvasElement.classList.toggle('over-cat', overCat);
  });
  canvasElement.addEventListener('mouseleave', () => {
    canvasElement.classList.remove('over-cat');
  });

  // Main tells us when the cat jumps onto or off an auto-hidden bar.
  window.loaf.onHop(() => tell('hopped'));

  play(brain.animation);
  life.start();
}

void start();
