// The cat window's page. Like main.ts on the other side, it only wires the
// pieces together.
import { defaultSkin } from '../shared/skin';
import { Animator } from './animator';
import { CatCanvas } from './cat-canvas';
import { loadStrip } from './skin-images';

async function start(): Promise<void> {
  const canvasElement = document.querySelector<HTMLCanvasElement>('#cat');
  if (!canvasElement) throw new Error('The page has no #cat canvas');

  const skin = defaultSkin;
  const idle = skin.animations.idle;
  const idleStrip = await loadStrip(idle.file);
  const canvas = new CatCanvas(canvasElement, skin);

  new Animator((frame) => canvas.draw(idleStrip, frame)).play(idle);
}

void start();
