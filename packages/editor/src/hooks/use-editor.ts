import { useSnapshot } from "valtio";
import type { FlowMode, RingType } from "com.db.tws.xsight.flow.api";
import { toolState, setMode, setTool, type EditorTool } from "../stores/tool.store";
import { selectionState, selectNode, selectEdge } from "../stores/selection.store";
import { uiPrefsState, togglePanel } from "../stores/ui-prefs.store";

export interface UseEditorReturn {
  tool: EditorTool;
  mode: FlowMode;
  darkMode: boolean;
  ringType: RingType | null;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  expandedPanels: string[];
  setTool: (tool: EditorTool) => void;
  setMode: (mode: FlowMode) => void;
  selectNode: (nodeId: string | null) => void;
  selectEdge: (edgeId: string | null) => void;
  togglePanel: (panelId: string) => void;
}

export function useEditor(): UseEditorReturn {
  const tool = useSnapshot(toolState);
  const selection = useSnapshot(selectionState);
  const uiPrefs = useSnapshot(uiPrefsState);

  return {
    tool: tool.tool,
    mode: tool.mode,
    darkMode: uiPrefs.darkMode,
    ringType: uiPrefs.ringType,
    selectedNodeId: selection.selectedNodeId,
    selectedEdgeId: selection.selectedEdgeId,
    expandedPanels: uiPrefs.expandedPanels as string[],
    setTool,
    setMode,
    selectNode,
    selectEdge,
    togglePanel,
  };
}
