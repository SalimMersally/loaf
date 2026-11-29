// A skin is the cat's art plus its skin.json, which says how to play it.
// Both processes read it: main for the cat's size, the renderer to animate.

import defaultSkinJson from '../../assets/skins/default/skin.json';

/** One animation: a PNG strip of frames laid out left to right. */
export interface Animation {
  file: string;
  frames: number;
  fps: number;
  /** Loops forever (idle), or plays once and ends (a reaction). */
  loop: boolean;
}

/** The animations a skin can have. Each milestone adds the ones it uses. */
export type AnimationName =
  | 'idle'
  | 'blink'
  | 'stretch'
  | 'sleep'
  | 'happy'
  | 'jump';

export interface Skin {
  /** Size of every frame, in sprite pixels. */
  frameWidth: number;
  frameHeight: number;
  /** How many sprite pixels at the bottom may hang over the bar. */
  pawOverlap: number;
  animations: Record<AnimationName, Animation>;
}

// Typed as Skin, so a skin.json missing a field fails the build.
export const defaultSkin: Skin = defaultSkinJson;
