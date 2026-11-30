import type { Sprites } from '../../shared/sprites';

/**
 * The canvas the cat is drawn on. It's sized in real screen pixels (its CSS
 * size × devicePixelRatio, 2 on Retina) and draws without smoothing, so every
 * sprite pixel becomes a sharp block instead of a blur.
 */
export class CatCanvas {
  private readonly context: CanvasRenderingContext2D;
  private shown:
    | { strip: CanvasImageSource; frame: number; mirrored: boolean }
    | undefined;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly sprites: Sprites,
  ) {
    // willReadFrequently: hit-testing reads pixels back on every mouse move.
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser has no 2D canvas');
    this.context = context;
  }

  /**
   * Draws frame number `frame` of a strip, filling the canvas. `mirrored`
   * flips it left to right. The hit-test reads the canvas, so it follows.
   */
  draw(strip: CanvasImageSource, frame: number, mirrored = false): void {
    this.shown = { strip, frame, mirrored };
    this.fitToScreenPixels();
    const { frameWidth, frameHeight } = this.sprites;
    const { width, height } = this.canvas;

    this.context.clearRect(0, 0, width, height);
    this.context.save();
    if (mirrored) {
      this.context.translate(width, 0);
      this.context.scale(-1, 1);
    }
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
    this.context.restore();
  }

  /** Draws the last frame again, for example once the window was resized. */
  redraw(): void {
    if (this.shown) {
      const { strip, frame, mirrored } = this.shown;
      this.draw(strip, frame, mirrored);
    }
  }

  /**
   * Whether the point (in CSS pixels from the canvas's top-left corner) is on
   * the cat itself rather than on a transparent part of the frame.
   */
  isCatAt(x: number, y: number): boolean {
    const scale = this.canvas.width / this.canvas.clientWidth;
    const pixel = this.context.getImageData(
      Math.floor(x * scale),
      Math.floor(y * scale),
      1,
      1,
    );
    const alpha = pixel.data[3];
    return alpha > 0;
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
