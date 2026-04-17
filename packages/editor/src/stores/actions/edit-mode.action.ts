import { snapshot } from "valtio";
import type { LayoutFlowData } from "com.db.tws.xsight.flow.api";
import { flowState, restoreSnapshot } from "../flow.store";
import { editorState, enterEditMode, exitEditMode, type EditSnapshot } from "../editor.store";

/** Deep-clone a valtio snapshot, producing a plain mutable copy. */
function cloneSnapshot<T>(value: T): Mutable<T> {
  return structuredClone(value) as Mutable<T>;
}

type Mutable<T> =
  T extends ReadonlyArray<infer U>
    ? Mutable<U>[]
    : T extends object
      ? { -readonly [K in keyof T]: Mutable<T[K]> }
      : T;

export function startEditMode() {
  const snap = snapshot(flowState);
  const editSnapshot: EditSnapshot = {
    nodes: cloneSnapshot(snap.nodes),
    edges: cloneSnapshot(snap.edges),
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
    nodes: cloneSnapshot(snap.nodes),
    edges: cloneSnapshot(snap.edges),
    viewport: { ...snap.viewport },
  };
  exitEditMode();
  return data;
}
