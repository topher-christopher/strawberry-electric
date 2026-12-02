/**
 * Blocks accidental zoom on iPadOS Safari — in particular the pinch zoom that
 * fires when the *side* of an Apple Pencil (or a palm) lands next to the tip
 * and WebKit reads it as a second touch.
 *
 * Layers (CSS in `index.css` does the main work; these cover what CSS can't):
 *  - `gesturestart/change/end`: Safari's proprietary pinch events.
 *  - `touchmove` with 2+ touches: older/standalone-mode pinch path.
 *  - `dblclick`: double-tap "smart zoom" fallback (not on form fields).
 *
 * Deliberately NOT blocked: single-touch moves (sheets and lists must scroll),
 * `click` (taps keep the normal click path, so keyboards/AT/tests still work).
 */
export function installZoomBlock(): void {
  const opts: AddEventListenerOptions = { passive: false };
  const stop = (e: Event) => e.preventDefault();

  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, stop, opts);
  }

  document.addEventListener(
    'touchmove',
    (e: TouchEvent) => {
      if (e.touches.length > 1) e.preventDefault();
    },
    opts,
  );

  document.addEventListener(
    'dblclick',
    (e) => {
      const t = e.target as HTMLElement | null;
      if (t?.closest('input, textarea, [contenteditable="true"]')) return;
      e.preventDefault();
    },
    opts,
  );
}
