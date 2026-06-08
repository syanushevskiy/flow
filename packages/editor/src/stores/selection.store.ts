import { proxy } from "valtio";

/**
 * Single-selection state that drives the Properties panel. Exactly one of
 * `selectedNodeId` / `selectedEdgeId` is non-null at a time — the
 * mutual-exclusivity is enforced in the setters below, so the sidebar can
 * read these as a plain "whichever is set" without coordinating.
 *
 * This is distinct from `flowState.selectedNodeIds` (the canvas multi-select
 * array React Flow maintains); the panel is single-selection only.
 */
export interface SelectionState {
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
}

export const selectionState = proxy<SelectionState>({
  selectedNodeId: null,
  selectedEdgeId: null,
});

export function selectNode(nodeId: string | null) {
  selectionState.selectedNodeId = nodeId;
  selectionState.selectedEdgeId = null;
}

export function selectEdge(edgeId: string | null) {
  selectionState.selectedEdgeId = edgeId;
  selectionState.selectedNodeId = null;
}

export function resetSelection() {
  selectionState.selectedNodeId = null;
  selectionState.selectedEdgeId = null;
}
