import type { Skin } from '../shared/skin';

/**
 * The canvas the cat is drawn on. It's sized in real screen pixels (its CSS
 * size × devicePixelRatio, 2 on Retina) and draws without smoothing, so every
 * sprite pixel becomes a sharp block instead of a blur.
 */
export class CatCanvas {
  private readonly context: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly skin: Skin,
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('This browser has no 2D canvas');
    this.context = context;
  }

  /** Draws frame number `frame` of a strip, filling the canvas. */
  draw(strip: HTMLImageElement, frame: number): void {
    this.fitToScreenPixels();
    const { frameWidth, frameHeight } = this.skin;
    const { width, height } = this.canvas;

    this.context.clearRect(0, 0, width, height);
    // Copy the frame's slice of the strip (x, y, width, height) onto the
    // whole canvas (x, y, width, height).
    this.context.drawImage(
      strip,
      frame * frameWidth,
      0,
      frameWidth,
      frameHeight,
      0,
      0,
      width,
      height,
    );
  }

  /** Checked on every draw: the display's scale can change while Loaf runs. */
  private fitToScreenPixels(): void {
    const width = Math.round(this.canvas.clientWidth * devicePixelRatio);
    const height = Math.round(this.canvas.clientHeight * devicePixelRatio);
    if (this.canvas.width === width && this.canvas.height === height) return;

    // Resizing a canvas resets its drawing settings, smoothing included.
    this.canvas.width = width;
    this.canvas.height = height;
    this.context.imageSmoothingEnabled = false;
  }
}
