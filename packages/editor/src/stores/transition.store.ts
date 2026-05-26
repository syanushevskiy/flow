import { proxy } from "valtio";
import type { IrisPhase } from "com.db.tws.xsight.flow.components";

export interface TransitionState {
  /** Current iris phase — `"closed"` is the resting state. */
  phase: IrisPhase;
  /**
   * Screen-space anchor (`MouseEvent.clientX/Y`) the iris expands from
   * and contracts back to. Stable across the cover-and-reveal cycle so
   * the reveal collapses to the same point the cover grew from.
   */
  origin: { x: number; y: number } | null;
}

export const transitionState = proxy<TransitionState>({
  phase: "closed",
  origin: null,
});

/**
 * Start the cover phase — used right before emitting `NODE_OPEN_CLICK`
 * or `FLOW_BACK` so the iris is already growing while the host is
 * still preparing the new `FlowDocument`. Re-pinning the origin
 * resets the anchor for the upcoming reveal.
 */
export function openIris(origin: { x: number; y: number }) {
  transitionState.origin = origin;
  transitionState.phase = "open";
}

/**
 * Trigger the reveal phase. No-op when the iris is already closed —
 * lets the layout hook fire it unconditionally on every
 * `flowEvents` `document-loaded` without checking whether a cover was
 * actually requested first (e.g. on initial mount).
 */
export function closeIris() {
  if (transitionState.phase === "closed") return;
  transitionState.phase = "closed";
}
