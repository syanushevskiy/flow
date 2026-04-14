import { useContext, useMemo } from "react";
import type { NodeActionCallbacks } from "com.db.tws.xsight.flow.components";
import { EditorContext } from "../providers/editor.provider";
import { useEditor } from "./use-editor";
import { useEditMode } from "./use-edit-mode";
import { deleteNodeWithHistory } from "../stores/actions/delete-node.action";

export function useNodeActionCallbacks(): NodeActionCallbacks {
  const editorCtx = useContext(EditorContext);
  const { mode } = useEditor();
  const editMode = useEditMode();

  return useMemo<NodeActionCallbacks>(
    () => ({
      mode,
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
      onDisplayClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_DISPLAY_CLICK",
          payload: { nodeId },
        });
      },
      onSubmitClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_SUBMIT_CLICK",
          payload: { nodeId },
        });
      },
      onMonitorClick: (nodeId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_MONITOR_CLICK",
          payload: { nodeId },
        });
      },
      onActionClick: (nodeId: string, actionId: string) => {
        editorCtx?.sendEvent({
          type: "NODE_ACTION_CLICK",
          payload: { nodeId, actionId },
        });
      },
      onClose: (nodeId: string) => {
        if (mode === "edit") {
          deleteNodeWithHistory(nodeId);
        } else {
          editorCtx?.sendEvent({
            type: "NODE_CLOSE",
            payload: { nodeId },
          });
        }
      },
      editingNodeId: editMode.editingNodeId,
      editingField: editMode.editingField,
      onTitleDoubleClick: (nodeId: string) => editMode.startEditingTitle(nodeId),
      onSubtitleDoubleClick: (nodeId: string) => editMode.startEditingSubtitle(nodeId),
      onTitleChange: (nodeId: string, value: string) => editMode.commitTitleChange(nodeId, value),
      onSubtitleChange: (nodeId: string, value: string) =>
        editMode.commitSubtitleChange(nodeId, value),
      onEditBlur: () => editMode.clearEditing(),
    }),
    [editorCtx, editMode, mode],
  );
}
