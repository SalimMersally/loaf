import type { AnimationName, Skin } from '../../shared/skin';

// Vite finds the default skin's PNG strips at build time and gives each one a
// URL, keyed by its path. The skin's JSON refers to them by file name.
const stripUrls = import.meta.glob<string>(
  '../../../assets/skins/default/*.png',
  {
    eager: true,
    query: '?url',
    import: 'default',
  },
);

/** One loaded strip per animation in the skin. */
export type Strips = Record<AnimationName, HTMLImageElement>;

/** Loads every animation's strip in the skin, ready to draw. */
export async function loadStrips(skin: Skin): Promise<Strips> {
  // Object.keys() is typed as string[], so name the keys' real type.
  const names = Object.keys(skin.animations) as AnimationName[];
  const strips = await Promise.all(
    names.map((name) => loadStrip(skin.animations[name].file)),
  );
  return Object.fromEntries(
    names.map((name, i) => [name, strips[i]]),
  ) as Strips;
}

async function loadStrip(file: string): Promise<HTMLImageElement> {
  const url = stripUrls[`../../../assets/skins/default/${file}`];
  if (!url) throw new Error(`The default skin has no image named ${file}`);

  const strip = new Image();
  strip.src = url;
  await strip.decode();
  return strip;
}
