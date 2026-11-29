import type { Skin } from '../../shared/skins';
import type { Slot } from '../../shared/sprites';

/**
 * Paints a strip in a skin's colours: every pixel in a slot's key colour
 * becomes the skin's colour for that slot. Everything else (outline, blush,
 * heart…) stays as drawn. Runs once per strip when the skin changes.
 */
export function recolor(
  strip: HTMLImageElement,
  keys: Record<Slot, string>,
  skin: Skin,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = strip.width;
  canvas.height = strip.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('This browser has no 2D canvas');
  context.drawImage(strip, 0, 0);

  const swaps = new Map<number, number[]>();
  for (const slot of Object.keys(keys) as Slot[]) {
    swaps.set(packed(rgb(keys[slot])), rgb(skin.colors[slot]));
  }

  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = image.data; // r, g, b, a, r, g, b, a, …
  for (let i = 0; i < pixels.length; i += 4) {
    const to = swaps.get(packed([pixels[i], pixels[i + 1], pixels[i + 2]]));
    if (to && pixels[i + 3] > 0) pixels.set(to, i);
  }
  context.putImageData(image, 0, 0);
  return canvas;
}

function rgb(hex: string): number[] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function packed([r, g, b]: number[]): number {
  return (r << 16) | (g << 8) | b;
}
