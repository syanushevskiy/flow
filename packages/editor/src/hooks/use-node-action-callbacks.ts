import { useContext, useMemo } from "react";
import type { FlowEvent, FlowEventType } from "com.db.tws.xsight.flow.api";
import type { NodeActionCallbacks } from "com.db.tws.xsight.flow.components";
import { EditorContext } from "../providers/editor.provider";
import { useEditor } from "./use-editor";
import { useEditMode } from "./use-edit-mode";
import { deleteNodeWithHistory } from "../stores/actions/delete-node.action";
import { openIris } from "../stores/transition.store";
import { setPendingFocus } from "../stores/execution.store";

export function useNodeActionCallbacks(): NodeActionCallbacks {
  const editorCtx = useContext(EditorContext);
  const { mode, ringType } = useEditor();
  const editMode = useEditMode();

  return useMemo<NodeActionCallbacks>(() => {
    const emit = <T extends FlowEventType>(type: T, payload: FlowEvent<T>["payload"]) => {
      editorCtx?.sendEvent({ type, payload } as FlowEvent);
    };

    const emitNodeClick = (type: FlowEventType) => (nodeId: string) => {
      emit(type, { nodeId } as FlowEvent<typeof type>["payload"]);
    };

    return {
      mode,
      ringType: ringType ?? undefined,
      onSettingsClick: emitNodeClick("NODE_SETTINGS_CLICK"),
      onLinkStageClick: emitNodeClick("NODE_LINK_STAGE_CLICK"),
      onDisplayClick: emitNodeClick("NODE_DISPLAY_CLICK"),
      onSubmitClick: emitNodeClick("NODE_SUBMIT_CLICK"),
      onMonitorClick: emitNodeClick("NODE_MONITOR_CLICK"),
      onActionClick: (nodeId: string, actionId: string) => {
        emit("NODE_ACTION_CLICK", { nodeId, actionId });
      },
      onOpenClick: (nodeId: string, subflowId: string, origin) => {
        // Start the iris growing before the host event leaves the
        // iframe so the cover animation runs concurrently with the
        // host's "preparing the subflow" work.
        if (origin) openIris(origin);
        emit("NODE_OPEN_CLICK", { nodeId, subflowId });
      },
      onClose: (nodeId: string) => {
        if (mode === "edit") {
          deleteNodeWithHistory(nodeId);
        } else {
          emit("NODE_CLOSE", { nodeId });
        }
      },
      onContextSelect: (nodeId: string, contextId: string) => {
        // Remember which selection we're awaiting so a stale in-flight
        // focused snapshot (rapid re-focus) is dropped by the store gate.
        setPendingFocus(contextId);
        emit("CONTEXT_SELECTED", { nodeId, contextId });
      },
      onContextsOpenClick: (nodeId: string) => {
        emit("NODE_CONTEXTS_OPEN_CLICK", { nodeId });
      },
      editingNodeId: editMode.editingNodeId,
      editingField: editMode.editingField,
      onTitleDoubleClick: (nodeId: string) => editMode.startEditingTitle(nodeId),
      onSubtitleDoubleClick: (nodeId: string) => editMode.startEditingSubtitle(nodeId),
      onTitleChange: (nodeId: string, value: string) => editMode.commitTitleChange(nodeId, value),
      onSubtitleChange: (nodeId: string, value: string) =>
        editMode.commitSubtitleChange(nodeId, value),
      onEditBlur: () => editMode.clearEditing(),
    };
  }, [editorCtx, editMode, mode, ringType]);
}
