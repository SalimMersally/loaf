// The skins: one colour per slot of the drawing (see sprites.ts). Every skin
// is the same cat in a different coat. Adding one is one more entry here.

import type { Slot } from './sprites';

export interface Skin {
  /** Shown in the settings. */
  name: string;
  colors: Record<Slot, string>;
}

export const SKINS = {
  calico: {
    name: 'Calico',
    colors: {
      base: '#fdfbf7',
      patches: '#c8844a',
      points: '#c8844a',
      mask: '#fdfbf7',
      chest: '#fdfbf7',
      eyes: '#221c20',
    },
  },
  orange: {
    name: 'Orange tabby',
    colors: {
      base: '#f1a054',
      patches: '#ce702e',
      points: '#f1a054',
      mask: '#fad6aa',
      chest: '#fad6aa',
      eyes: '#221c20',
    },
  },
  grey: {
    name: 'Grey',
    colors: {
      base: '#70747e',
      patches: '#5c606a',
      points: '#70747e',
      mask: '#969aa2',
      chest: '#969aa2',
      eyes: '#221c20',
    },
  },
  siamese: {
    name: 'Siamese',
    colors: {
      base: '#eee2ce',
      patches: '#eee2ce',
      points: '#62483a',
      mask: '#62483a',
      chest: '#f6eee0',
      eyes: '#568ed6',
    },
  },
  tuxedo: {
    name: 'Tuxedo',
    colors: {
      base: '#2c2a30',
      patches: '#2c2a30',
      points: '#2c2a30',
      mask: '#fafafa',
      chest: '#fafafa',
      eyes: '#ecc448',
    },
  },
  black: {
    name: 'Black',
    colors: {
      base: '#2e2c34',
      patches: '#2e2c34',
      points: '#2e2c34',
      mask: '#2e2c34',
      chest: '#2e2c34',
      eyes: '#ecc448',
    },
  },
} satisfies Record<string, Skin>;

export type SkinId = keyof typeof SKINS;

export const DEFAULT_SKIN: SkinId = 'calico';

export function isSkinId(value: unknown): value is SkinId {
  return typeof value === 'string' && Object.hasOwn(SKINS, value);
}
