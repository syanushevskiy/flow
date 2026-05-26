import { useEffect } from "react";
import { useSnapshot } from "valtio";
import type { IrisPhase } from "com.db.tws.xsight.flow.components";
import { closeIris, transitionState } from "../stores/transition.store";
import { flowEvents } from "../stores/flow-events";

/**
 * Safety net: if the host never sends a new `FlowDocument` after the
 * iris opens, peel it off after this timeout so the editor isn't
 * stuck behind a covering surface. 10s comfortably accommodates a
 * realistic round trip + any host-side server simulation.
 */
const SAFETY_REVEAL_MS = 10_000;

export interface UseFlowTransitionReturn {
  phase: IrisPhase;
  origin: { x: number; y: number } | null;
}

/**
 * Reads the iris-transition state and wires the auto-close: every
 * `document-loaded` from `flowEvents` (fired by `syncFromIframe` once
 * a fresh `FlowDocument` has fully landed) triggers a reveal. A small
 * RAF defer gives React Flow one frame to mount the new nodes before
 * the iris peels away — avoids a brief blank flash.
 *
 * Also installs a safety timer so the iris can't get stuck open if
 * the host never responds to a `NODE_OPEN_CLICK` / `FLOW_BACK`.
 */
export function useFlowTransition(): UseFlowTransitionReturn {
  const snap = useSnapshot(transitionState);

  useEffect(() => {
    return flowEvents.on("document-loaded", () => {
      requestAnimationFrame(() => requestAnimationFrame(closeIris));
    });
  }, []);

  useEffect(() => {
    if (snap.phase !== "open") return;
    const id = window.setTimeout(closeIris, SAFETY_REVEAL_MS);
    return () => window.clearTimeout(id);
  }, [snap.phase]);

  return { phase: snap.phase, origin: snap.origin ? { ...snap.origin } : null };
}
