import { proxy } from "valtio";
import type { FlowMode, ToolbarConfig } from "com.db.tws.xsight.flow.core";

export type EditorTool = "select" | "pan" | "connect";

export interface ToolState {
  tool: EditorTool;
  mode: FlowMode;
  previousMode: FlowMode | null;
  toolbarConfig: ToolbarConfig;
}

export const toolState = proxy<ToolState>({
  tool: "select",
  mode: "read",
  previousMode: null,
  toolbarConfig: {},
});

export function setTool(tool: EditorTool) {
  toolState.tool = tool;
}

export function setMode(mode: FlowMode) {
  toolState.mode = mode;
  toolState.previousMode = null;
}

export function setPreviousMode(mode: FlowMode | null) {
  toolState.previousMode = mode;
}

export function setToolbarConfig(config: ToolbarConfig) {
  toolState.toolbarConfig = config;
}

export function resetTool() {
  toolState.tool = "select";
  toolState.mode = "read";
  toolState.previousMode = null;
  toolState.toolbarConfig = {};
}
