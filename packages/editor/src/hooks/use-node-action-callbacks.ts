import { useContext, useMemo } from "react";
import type { NodeActionCallbacks } from "@flow/components";
import { EditorContext } from "../providers/editor.provider";
import { useEditMode } from "./use-edit-mode";
import { deleteNodeWithHistory } from "../stores/actions/delete-node.action";

export function useNodeActionCallbacks(): NodeActionCallbacks {
  const editorCtx = useContext(EditorContext);
  const editMode = useEditMode();

  return useMemo<NodeActionCallbacks>(
    () => ({
      onSettingsClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_SETTINGS_CLICK",
          payload: { nodeId },
        });
      },
      onLinkStageClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_LINK_STAGE_CLICK",
          payload: { nodeId },
        });
      },
      onClose: (nodeId: string) => {
        if (editMode.isEditMode) {
          deleteNodeWithHistory(nodeId);
        } else {
          editorCtx?.sendEvent({
            type: "NODE_CLOSE",
            payload: { nodeId },
          });
        }
      },
      isEditMode: editMode.isEditMode,
      editingNodeId: editMode.editingNodeId,
      editingField: editMode.editingField,
      onTitleDoubleClick: (nodeId: string) =>
        editMode.startEditingTitle(nodeId),
      onSubtitleDoubleClick: (nodeId: string) =>
        editMode.startEditingSubtitle(nodeId),
      onTitleChange: (nodeId: string, value: string) =>
        editMode.commitTitleChange(nodeId, value),
      onSubtitleChange: (nodeId: string, value: string) =>
        editMode.commitSubtitleChange(nodeId, value),
      onEditBlur: () => editMode.clearEditing(),
    }),
    [editorCtx, editMode],
  );
}
