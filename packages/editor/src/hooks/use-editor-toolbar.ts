import { useContext } from "react";
import type { FlowData } from "com.db.tws.xsight.flow.api";
import { useEditor } from "./use-editor";
import { useInternalFlow } from "./use-flow";
import { useHistory } from "./use-history";
import { useEditMode } from "./use-edit-mode";
import { addNode } from "../stores/flow.store";
import { EditorContext } from "../providers/editor.provider";

export function useEditorToolbar() {
  const { mode, setMode } = useEditor();
  const { setViewport, viewport } = useInternalFlow();
  const { canUndo, canRedo, undo, redo } = useHistory();
  const editMode = useEditMode();
  const editorCtx = useContext(EditorContext);

  const saveAndSendEvent = () => {
    const data: FlowData = editMode.saveEditMode();
    editorCtx?.sendEvent({
      type: "FLOW_DATA_SAVED",
      payload: { data },
    });
  };

  const handleAddNode = () => {
    addNode({
      id: crypto.randomUUID(),
      type: "regular",
      position: {
        x: -viewport.x / viewport.zoom + 400,
        y: -viewport.y / viewport.zoom + 300,
      },
      data: { label: "New Node", subtitle: "regular" },
    });
  };

  return {
    mode,
    setMode,
    undo,
    redo,
    canUndo,
    canRedo,
    zoomIn: () => setViewport({ ...viewport, zoom: Math.min(viewport.zoom * 1.2, 3) }),
    zoomOut: () => setViewport({ ...viewport, zoom: Math.max(viewport.zoom / 1.2, 0.1) }),
    fitView: () => setViewport({ x: 0, y: 0, zoom: 1 }),
    isEditMode: editMode.isEditMode,
    enterEditMode: editMode.enterEditMode,
    cancelEditMode: editMode.cancelEditMode,
    saveAndSendEvent,
    addNode: handleAddNode,
  };
}
