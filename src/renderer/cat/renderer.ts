// The cat window's page. Like main.ts on the other side, it only wires the
// pieces together: clicks and the life clock send events to the brain, the
// brain picks an animation, the animator plays it on the canvas in the
// chosen skin. Drags go to main, which moves the window.
import type { Settings } from '../../shared/settings';
import { SKINS } from '../../shared/skins';
import { type AnimationName, sprites } from '../../shared/sprites';
import { Animator } from './animator';
import { CatBrain, type CatEvent } from './cat-brain';
import { CatCanvas } from './cat-canvas';
import { LifeClock } from './life-clock';
import { handlePointer } from './pointer';
import { loadStrips, paint } from './sprite-images';
import { type Heading, planWalk, turnAround } from './walk';

/** The first settings from main, so the cat appears in its skin straight away. */
function firstSettings(): Promise<Settings> {
  return new Promise((resolve) => window.loaf.onSettingsChange(resolve));
}

async function start(): Promise<void> {
  const canvasElement = document.querySelector<HTMLCanvasElement>('#cat');
  if (!canvasElement) throw new Error('The page has no #cat canvas');

  const [strips, settings] = await Promise.all([
    loadStrips(sprites),
    firstSettings(),
  ]);
  let skin = settings.skin;
  let position = settings.position;
  let heading: Heading = 'left';
  let painted = paint(strips, sprites, SKINS[skin]);

  const canvas = new CatCanvas(canvasElement, sprites);
  const animator = new Animator();
  const brain = new CatBrain({
    // Main picks the note, and drops it if notes are off.
    sayNote: () => window.loaf.sayNote(),
    walkAway() {
      const walk = planWalk(position);
      heading = walk.heading;
      void window.loaf.walkAway(walk.distance).then(() => tell('arrived'));
    },
    walkHome() {
      heading = turnAround(heading);
      void window.loaf.walkHome().then(() => tell('arrived'));
    },
  });
  const life = new LifeClock(tell);
  life.apply(settings);

  function play(name: AnimationName): void {
    animator.play(
      sprites.animations[name],
      // The walk strip faces left.
      (frame) =>
        canvas.draw(
          painted[name],
          frame,
          name === 'walk' && heading === 'right',
        ),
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
    onDoubleClick: () => tell('noteWanted'),
    // Clicks only land on the cat itself; elsewhere they reach the app behind.
    onOverCatChange: (overCat) => window.loaf.setClickable(overCat),
  });

  // Main tells us when the cat jumps onto or off an auto-hidden bar.
  window.loaf.onHop(() => tell('hopped'));

  // This page's part of the settings: moves, notes, skin, and the position
  // walks start from.
  window.loaf.onSettingsChange((changed) => {
    life.apply(changed);
    position = changed.position;
    if (changed.skin !== skin) {
      skin = changed.skin;
      painted = paint(strips, sprites, SKINS[skin]);
      play(brain.animation); // shows the new coat at once
    }
  });

  // A new size resizes the window: draw at the new size right away.
  window.addEventListener('resize', () => canvas.redraw());

  play(brain.animation);
  life.start();
}

void start();
