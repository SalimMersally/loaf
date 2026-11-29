// Screen geometry in device-independent pixels (DIPs): the unit Electron uses
// for displays and windows, like CSS pixels on the web.

export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type Rect = Point & Size;
