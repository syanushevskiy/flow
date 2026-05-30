import { proxy } from "valtio";

/**
 * Gates whether the freshly-loaded document's nodes/edges are handed to
 * React Flow.
 *
 * `layoutReady` is flipped **false** the moment a new `FLOW_DATA` lands
 * (in `syncFromIframe`, before the nodes are even in the store) and back
 * **true** only once that document's first ELK pass has committed final
 * positions (in `useLayoutEngine.runLayout`). While it is false the canvas
 * renders no nodes, so a node mounts exactly once — at its final geometry —
 * instead of flashing at the pre-layout origin and then jumping to the ELK
 * position (a double render with different layout on every load).
 *
 * User-driven re-layouts (direction / spacing / ring toggles) never flip it
 * false: those nodes are already mounted and are meant to animate to their
 * new positions.
 */
export const renderGateState = proxy<{ layoutReady: boolean }>({ layoutReady: false });

export function setLayoutReady(ready: boolean): void {
  renderGateState.layoutReady = ready;
}

export function resetRenderGate(): void {
  renderGateState.layoutReady = false;
}
