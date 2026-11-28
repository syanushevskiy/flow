/**
 * The one clock every wave on the page reads.
 *
 * A single `requestAnimationFrame` loop drives all mounted wave streaks,
 * handing each the same timestamp. Sharing it is the whole point: rings
 * and edges mount at different moments — after a measure, a re-route, a
 * scroll into view — and anything that started its own animation on
 * mount would carry that accident into its phase. Reading one clock,
 * they agree by construction.
 *
 * The loop runs only while something is subscribed, and the browser
 * pauses `requestAnimationFrame` in a hidden tab, so an idle or
 * backgrounded canvas costs nothing.
 */

/** Called once per animation frame with the clock time, in seconds. */
export type WaveFrameListener = (seconds: number) => void;

const listeners = new Set<WaveFrameListener>();
let pendingFrame: number | null = null;

/**
 * Surfaces an error from one listener without letting it take the frame
 * down: the browser's own "uncaught error" report where there is one.
 */
const report = (error: unknown): void =>
  typeof reportError === "function" ? reportError(error) : console.error(error);

function onFrame(milliseconds: number): void {
  // Ask for the next frame first, and run every listener on its own: one
  // that throws must stop neither the clock nor the listeners after it.
  // The last listener leaving (even from inside its callback) cancels the
  // frame again — see `onWaveFrame`.
  pendingFrame = requestAnimationFrame(onFrame);
  const seconds = milliseconds / 1000;
  listeners.forEach((listener) => {
    try {
      listener(seconds);
    } catch (error) {
      report(error);
    }
  });
}

/** Subscribes to animation frames. Returns the unsubscribe function. */
export function onWaveFrame(listener: WaveFrameListener): () => void {
  listeners.add(listener);
  pendingFrame ??= requestAnimationFrame(onFrame);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && pendingFrame !== null) {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = null;
    }
  };
}
