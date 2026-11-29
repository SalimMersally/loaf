// Vite finds the default skin's PNG strips at build time and gives each one a
// URL, keyed by its path. The skin's JSON refers to them by file name.
const stripUrls = import.meta.glob<string>('../../assets/skins/default/*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

/** Loads one of the default skin's strips, ready to draw. */
export async function loadStrip(file: string): Promise<HTMLImageElement> {
  const url = stripUrls[`../../assets/skins/default/${file}`];
  if (!url) throw new Error(`The default skin has no image named ${file}`);

  const strip = new Image();
  strip.src = url;
  await strip.decode();
  return strip;
}
