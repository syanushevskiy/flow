import { proxy } from "valtio";
import type { ToolbarConfig } from "@flow/core";

export interface EditorState {
  mode: "select" | "pan" | "connect";
  selectedNodeId: string | null;
  expandedPanels: string[];
  toolbarConfig: ToolbarConfig;
}

export const editorState = proxy<EditorState>({
  mode: "select",
  selectedNodeId: null,
  expandedPanels: ["properties"],
  toolbarConfig: {},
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

export function resetEditor() {
  editorState.mode = "select";
  editorState.selectedNodeId = null;
  editorState.expandedPanels = ["properties"];
  editorState.toolbarConfig = {};
}
