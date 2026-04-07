import { useSnapshot } from "valtio";
import { editorState, setMode, selectNode, togglePanel } from "../stores/editor.store";

export interface UseCoreEditorReturn {
  mode: "select" | "pan" | "connect";
  selectedNodeId: string | null;
  expandedPanels: string[];
  setMode: (mode: "select" | "pan" | "connect") => void;
  selectNode: (nodeId: string | null) => void;
  togglePanel: (panelId: string) => void;
}

export function useCoreEditor(): UseCoreEditorReturn {
  const snap = useSnapshot(editorState);

  return {
    mode: snap.mode,
    selectedNodeId: snap.selectedNodeId,
    expandedPanels: snap.expandedPanels as string[],
    setMode,
    selectNode,
    togglePanel,
  };
}
