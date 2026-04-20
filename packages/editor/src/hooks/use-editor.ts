import { useSnapshot } from "valtio";
import type { FlowMode, RingType } from "com.db.tws.xsight.flow.core";
import {
  editorState,
  selectNode,
  setMode,
  setTool,
  togglePanel,
  type EditorTool,
} from "../stores/editor.store";

export interface UseEditorReturn {
  /** Canvas interaction tool (select / pan / connect). */
  tool: EditorTool;
  /** Flow operating mode (read / edit / submit). */
  mode: FlowMode;
  /** Whether the editor is in dark mode. */
  darkMode: boolean;
  /** Global ring placement type from config. `null` = use component defaults. */
  ringType: RingType | null;
  selectedNodeId: string | null;
  expandedPanels: string[];
  setTool: (tool: EditorTool) => void;
  setMode: (mode: FlowMode) => void;
  selectNode: (nodeId: string | null) => void;
  togglePanel: (panelId: string) => void;
}

export function useEditor(): UseEditorReturn {
  const snap = useSnapshot(editorState);

  return {
    tool: snap.tool,
    mode: snap.mode,
    darkMode: snap.darkMode,
    ringType: snap.ringType,
    selectedNodeId: snap.selectedNodeId,
    expandedPanels: snap.expandedPanels as string[],
    setTool,
    setMode,
    selectNode,
    togglePanel,
  };
}
