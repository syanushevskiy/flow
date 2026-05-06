import { proxy } from "valtio";
import type { FlowEdge, FixedLayoutNode, Viewport } from "com.db.tws.xsight.flow.core";

export interface EditSnapshot {
  nodes: FixedLayoutNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}

export type EditingField = "title" | "subTitle" | null;

export interface EditModeState {
  editSnapshot: EditSnapshot | null;
  editingNodeId: string | null;
  editingField: EditingField;
}

export const editModeState = proxy<EditModeState>({
  editSnapshot: null,
  editingNodeId: null,
  editingField: null,
});

export function setEditSnapshot(snapshot: EditSnapshot | null) {
  editModeState.editSnapshot = snapshot;
}

export function setEditingNode(nodeId: string | null, field: EditingField) {
  editModeState.editingNodeId = nodeId;
  editModeState.editingField = field;
}

export function resetEditMode() {
  editModeState.editSnapshot = null;
  editModeState.editingNodeId = null;
  editModeState.editingField = null;
}
