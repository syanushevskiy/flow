import { useSnapshot } from "valtio";
import type { LayoutFlowData } from "com.db.tws.xsight.flow.api";
import { editModeState, setEditingNode } from "../stores/edit-mode.store";
import { toolState } from "../stores/tool.store";
import { updateNodeField } from "../stores/flow.store";
import { startEditMode, cancelEditMode, saveEditMode } from "../stores/actions/edit-mode.action";

export interface UseEditModeReturn {
  isEditMode: boolean;
  editingNodeId: string | null;
  editingField: "title" | "subTitle" | null;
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
  const tool = useSnapshot(toolState);
  const editMode = useSnapshot(editModeState);

  return {
    isEditMode: tool.mode === "edit",
    editingNodeId: editMode.editingNodeId,
    editingField: editMode.editingField,
    enterEditMode: startEditMode,
    cancelEditMode,
    saveEditMode,
    startEditingTitle: (nodeId: string) => setEditingNode(nodeId, "title"),
    startEditingSubtitle: (nodeId: string) => setEditingNode(nodeId, "subTitle"),
    commitTitleChange: (nodeId: string, value: string) => {
      updateNodeField(nodeId, "title", value);
      setEditingNode(null, null);
    },
    commitSubtitleChange: (nodeId: string, value: string) => {
      updateNodeField(nodeId, "subTitle", value);
      setEditingNode(null, null);
    },
    clearEditing: () => setEditingNode(null, null),
  };
}
