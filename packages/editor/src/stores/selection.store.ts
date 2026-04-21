import { proxy } from "valtio";

export interface SelectionState {
  selectedNodeId: string | null;
}

export const selectionState = proxy<SelectionState>({
  selectedNodeId: null,
});

export function selectNode(nodeId: string | null) {
  selectionState.selectedNodeId = nodeId;
}

export function resetSelection() {
  selectionState.selectedNodeId = null;
}
