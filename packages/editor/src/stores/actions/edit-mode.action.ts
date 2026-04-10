import { snapshot } from "valtio";
import type { LayoutFlowData } from "com.db.tws.xsight.flow.api";
import { flowState, restoreSnapshot } from "../flow.store";
import { editorState, enterEditMode, exitEditMode, type EditSnapshot } from "../editor.store";

export function startEditMode() {
  const snap = snapshot(flowState);
  const editSnapshot: EditSnapshot = {
    nodes: JSON.parse(JSON.stringify(snap.nodes)),
    edges: JSON.parse(JSON.stringify(snap.edges)),
    viewport: { ...snap.viewport },
  };
  enterEditMode(editSnapshot);
}

export function cancelEditMode() {
  const { editSnapshot } = editorState;
  if (editSnapshot) {
    restoreSnapshot(editSnapshot);
  }
  exitEditMode();
}

export function saveEditMode(): LayoutFlowData {
  const snap = snapshot(flowState);
  const data: LayoutFlowData = {
    kind: "layout",
    nodes: JSON.parse(JSON.stringify(snap.nodes)),
    edges: JSON.parse(JSON.stringify(snap.edges)),
    viewport: { ...snap.viewport },
  };
  exitEditMode();
  return data;
}
