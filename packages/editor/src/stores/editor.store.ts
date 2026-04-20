import { proxy } from "valtio";
import type {
  FlowEdge,
  FlowMode,
  FlowNode,
  RingType,
  ToolbarConfig,
  Viewport,
} from "com.db.tws.xsight.flow.core";

/** Canvas interaction tool — unrelated to the flow operating mode. */
export type EditorTool = "select" | "pan" | "connect";

export interface EditSnapshot {
  nodes: FlowNode[];
  edges: FlowEdge[];
  viewport: Viewport;
}

export interface EditorState {
  /** Canvas interaction tool (select / pan / connect). */
  tool: EditorTool;
  /** Flow operating mode (read / edit / submit). Drives action buttons. */
  mode: FlowMode;
  /** Mode to restore when exiting edit mode. */
  previousMode: FlowMode | null;
  selectedNodeId: string | null;
  expandedPanels: string[];
  toolbarConfig: ToolbarConfig;
  /** When `true`, the editor renders in dark mode. */
  darkMode: boolean;
  /** Global ring placement type applied to all status ring nodes. `null` = use component defaults. */
  ringType: RingType | null;
  editSnapshot: EditSnapshot | null;
  editingNodeId: string | null;
  editingField: "title" | "subtitle" | null;
}

export const editorState = proxy<EditorState>({
  tool: "select",
  mode: "read",
  previousMode: null,
  selectedNodeId: null,
  expandedPanels: ["properties"],
  toolbarConfig: {},
  darkMode: false,
  ringType: null,
  editSnapshot: null,
  editingNodeId: null,
  editingField: null,
});

export function setTool(tool: EditorTool) {
  editorState.tool = tool;
}

export function setMode(mode: FlowMode) {
  editorState.mode = mode;
  editorState.previousMode = null;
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
  if (editorState.mode !== "edit") {
    editorState.previousMode = editorState.mode;
    editorState.mode = "edit";
  }
  editorState.editSnapshot = snapshot;
}

export function exitEditMode() {
  editorState.mode = editorState.previousMode ?? "read";
  editorState.previousMode = null;
  editorState.editSnapshot = null;
  editorState.editingNodeId = null;
  editorState.editingField = null;
}

export function setEditingNode(nodeId: string | null, field: "title" | "subtitle" | null) {
  editorState.editingNodeId = nodeId;
  editorState.editingField = field;
}

export function resetEditor() {
  editorState.tool = "select";
  editorState.mode = "read";
  editorState.previousMode = null;
  editorState.selectedNodeId = null;
  editorState.expandedPanels = ["properties"];
  editorState.toolbarConfig = {};
  editorState.darkMode = false;
  editorState.ringType = undefined;
  editorState.editSnapshot = null;
  editorState.editingNodeId = null;
  editorState.editingField = null;
}
