/** Moving further than this while pressed makes it a drag instead of a click. */
const DRAG_THRESHOLD_PX = 4;

export interface PointerHandlers {
  onClick(): void;
  /** While dragging: where the window's left edge should go, in screen coordinates. */
  onDrag(windowX: number): void;
  onDragEnd(): void;
  /** A double-click on the cat. */
  onDoubleClick(): void;
  /** The mouse went onto or off the cat's own pixels. */
  onOverCatChange(overCat: boolean): void;
}

/**
 * Everything the mouse does on the cat: the pointer cursor over the cat's
 * own pixels, and telling a click from a drag. Only presses that start on
 * the cat's pixels count.
 *
 * Positions are in screen coordinates (`screenX`), which don't change when
 * the window moves under the mouse during a drag.
 */
export function handlePointer(
  element: HTMLElement,
  isCatAt: (x: number, y: number) => boolean,
  handlers: PointerHandlers,
): void {
  let press: { screenX: number; screenY: number; grabX: number } | undefined;
  let dragging = false;
  let overCat = false;

  const setOverCat = (over: boolean) => {
    if (over === overCat) return;
    overCat = over;
    element.classList.toggle('over-cat', over);
    handlers.onOverCatChange(over);
  };

  const release = (completed: boolean) => {
    if (!press) return;
    if (dragging) handlers.onDragEnd();
    else if (completed) handlers.onClick();
    press = undefined;
    dragging = false;
  };

  element.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !isCatAt(event.offsetX, event.offsetY)) return;
    press = {
      screenX: event.screenX,
      screenY: event.screenY,
      // Where in the window it was grabbed, so the cat doesn't jump under the mouse.
      grabX: event.offsetX,
    };
    // Keep getting this pointer's events while the button is held, even
    // once the mouse leaves the small window.
    element.setPointerCapture(event.pointerId);
  });

  element.addEventListener('pointermove', (event) => {
    if (!press) {
      setOverCat(isCatAt(event.offsetX, event.offsetY));
      return;
    }
    const moved = Math.hypot(
      event.screenX - press.screenX,
      event.screenY - press.screenY,
    );
    if (moved > DRAG_THRESHOLD_PX) dragging = true;
    if (dragging) handlers.onDrag(event.screenX - press.grabX);
  });

  element.addEventListener('pointerup', () => release(true));
  // The OS took the pointer away (an alert, a gesture): end without a click.
  element.addEventListener('pointercancel', () => release(false));
  element.addEventListener('pointerleave', () => {
    if (!press) setOverCat(false);
  });
  element.addEventListener('dblclick', (event) => {
    if (isCatAt(event.offsetX, event.offsetY)) handlers.onDoubleClick();
  });
}
