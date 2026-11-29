import type { Skin } from '../../shared/skins';
import type { AnimationName, Sprites } from '../../shared/sprites';
import { recolor } from './recolor';

// Vite finds the PNG strips at build time and gives each one a URL, keyed by
// its path. sprites.json refers to them by file name.
const stripUrls = import.meta.glob<string>('../../../assets/sprites/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Every animation's strip, as drawn (in the key colours). */
export type Strips = Record<AnimationName, HTMLImageElement>;

/** Every animation's strip, painted in one skin's colours. */
export type PaintedStrips = Record<AnimationName, HTMLCanvasElement>;

/** Loads every animation's strip, ready to paint. */
export async function loadStrips(sprites: Sprites): Promise<Strips> {
  // Object.keys() is typed as string[], so name the keys' real type.
  const names = Object.keys(sprites.animations) as AnimationName[];
  const strips = await Promise.all(
    names.map((name) => loadStrip(sprites.animations[name].file)),
  );
  return Object.fromEntries(
    names.map((name, i) => [name, strips[i]]),
  ) as Strips;
}

/** All strips in a skin's colours. */
export function paint(
  strips: Strips,
  sprites: Sprites,
  skin: Skin,
): PaintedStrips {
  const names = Object.keys(strips) as AnimationName[];
  return Object.fromEntries(
    names.map((name) => [name, recolor(strips[name], sprites.slots, skin)]),
  ) as PaintedStrips;
}

async function loadStrip(file: string): Promise<HTMLImageElement> {
  const url = stripUrls[`../../../assets/sprites/${file}`];
  if (!url) throw new Error(`There's no sprite strip named ${file}`);

  const strip = new Image();
  strip.src = url;
  await strip.decode();
  return strip;
}
