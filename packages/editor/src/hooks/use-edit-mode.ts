import { useSnapshot } from "valtio";
import type { LayoutFlowData } from "com.db.tws.xsight.flow.api";
import { editorState, setEditingNode } from "../stores/editor.store";
import { updateNodeData } from "../stores/flow.store";
import { startEditMode, cancelEditMode, saveEditMode } from "../stores/actions/edit-mode.action";

export interface UseEditModeReturn {
  isEditMode: boolean;
  editingNodeId: string | null;
  editingField: "title" | "subtitle" | null;
  enterEditMode: () => void;
  cancelEditMode: () => void;
  saveEditMode: () => LayoutFlowData;
  startEditingTitle: (nodeId: string) => void;
  startEditingSubtitle: (nodeId: string) => void;
  commitTitleChange: (nodeId: string, value: string) => void;
  commitSubtitleChange: (nodeId: string, value: string) => void;
  clearEditing: () => void;
}

export function useEditMode(): UseEditModeReturn {
  const snap = useSnapshot(editorState);

  return {
    isEditMode: snap.mode === "edit",
    editingNodeId: snap.editingNodeId,
    editingField: snap.editingField,
    enterEditMode: startEditMode,
    cancelEditMode,
    saveEditMode,
    startEditingTitle: (nodeId: string) => setEditingNode(nodeId, "title"),
    startEditingSubtitle: (nodeId: string) => setEditingNode(nodeId, "subtitle"),
    commitTitleChange: (nodeId: string, value: string) => {
      updateNodeData(nodeId, { label: value });
      setEditingNode(null, null);
    },
    commitSubtitleChange: (nodeId: string, value: string) => {
      updateNodeData(nodeId, { subtitle: value });
      setEditingNode(null, null);
    },
    clearEditing: () => setEditingNode(null, null),
  };
}
