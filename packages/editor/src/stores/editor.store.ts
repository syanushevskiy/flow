import { proxy } from "valtio";
import type { FlowNode, FlowEdge, Viewport, ToolbarConfig } from "com.db.tws.xsight.flow.core";

export interface EditSnapshot {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}

export interface EditorState {
  mode: "select" | "pan" | "connect";
  selectedNodeId: string | null;
  expandedPanels: string[];
  toolbarConfig: ToolbarConfig;
  isEditMode: boolean;
  editSnapshot: EditSnapshot | null;
  editingNodeId: string | null;
  editingField: "title" | "subtitle" | null;
}

export const editorState = proxy<EditorState>({
  mode: "select",
  selectedNodeId: null,
  expandedPanels: ["properties"],
  toolbarConfig: {},
  isEditMode: false,
  editSnapshot: null,
  editingNodeId: null,
  editingField: null,
});

export function setMode(mode: "select" | "pan" | "connect") {
  editorState.mode = mode;
}

export function selectNode(nodeId: string | null) {
  editorState.selectedNodeId = nodeId;
}

export function togglePanel(panelId: string) {
  const idx = editorState.expandedPanels.indexOf(panelId);
  if (idx >= 0) {
    editorState.expandedPanels.splice(idx, 1);
  } else {
    editorState.expandedPanels.push(panelId);
  }
}

export function enterEditMode(snapshot: EditSnapshot) {
  editorState.isEditMode = true;
  editorState.editSnapshot = snapshot;
}

export function exitEditMode() {
  editorState.isEditMode = false;
  editorState.editSnapshot = null;
  editorState.editingNodeId = null;
  editorState.editingField = null;
}

export function setEditingNode(nodeId: string | null, field: "title" | "subtitle" | null) {
  editorState.editingNodeId = nodeId;
  editorState.editingField = field;
}

export function resetEditor() {
  editorState.mode = "select";
  editorState.selectedNodeId = null;
  editorState.expandedPanels = ["properties"];
  editorState.toolbarConfig = {};
  editorState.isEditMode = false;
  editorState.editSnapshot = null;
  editorState.editingNodeId = null;
  editorState.editingField = null;
}
