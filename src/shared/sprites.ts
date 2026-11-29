// The cat's drawing: its animation strips and sprites.json, which says how to
// play them. Exported by tools/art/export.py. Both processes read it: main
// for the cat's size, the renderer to animate it.

import spritesJson from '../../assets/sprites/sprites.json';

/** One animation: a PNG strip of frames laid out left to right. */
export interface Animation {
  file: string;
  frames: number;
  fps: number;
  /** Loops forever (idle, sleep), or plays once and ends. */
  loop: boolean;
}

export type AnimationName =
  | 'idle'
  | 'blink'
  | 'look'
  | 'groom'
  | 'yawn'
  | 'stretch'
  | 'sleep'
  | 'happy'
  | 'jump'
  | 'walk';

/**
 * The colour slots in the drawing. The strips use one key colour per slot
 * (listed in sprites.json), which each skin replaces with its own.
 */
export type Slot = 'base' | 'patches' | 'points' | 'mask' | 'chest' | 'eyes';

export interface Sprites {
  /** Size of every frame, in sprite pixels. */
  frameWidth: number;
  frameHeight: number;
  /** How many sprite pixels at the bottom may hang over the bar. */
  pawOverlap: number;
  /** The key colour of each slot in the strips, as #rrggbb. */
  slots: Record<Slot, string>;
  animations: Record<AnimationName, Animation>;
}

// Typed as Sprites, so a sprites.json missing a field fails the build.
export const sprites: Sprites = spritesJson;
