import { snapshot } from "valtio";
import type { FlowData, FlowNode } from "com.db.tws.xsight.flow.api";
import { flowState, restoreSnapshot } from "../flow.store";
import { toolState } from "../tool.store";
import {
  editModeState,
  setEditSnapshot,
  resetEditMode,
  type EditSnapshot,
} from "../edit-mode.store";

type Mutable<T> =
  T extends ReadonlyArray<infer U>
    ? Mutable<U>[]
    : T extends object
      ? { -readonly [K in keyof T]: Mutable<T[K]> }
      : T;

function cloneSnapshot<T>(value: T): Mutable<T> {
  return structuredClone(value) as Mutable<T>;
}

export function enterEditMode(editSnapshot: EditSnapshot) {
  if (toolState.mode !== "edit") {
    toolState.previousMode = toolState.mode;
    toolState.mode = "edit";
  }
  setEditSnapshot(editSnapshot);
}

export function exitEditMode() {
  toolState.mode = toolState.previousMode ?? "read";
  toolState.previousMode = null;
  resetEditMode();
}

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
  const { editSnapshot } = editModeState;
  if (editSnapshot) {
    restoreSnapshot(editSnapshot);
  }
  exitEditMode();
}

/**
 * Returns the edited flow as authoring {@link FlowData}: a flat node list and
 * the edges between them. Derived geometry never leaves the editor — each
 * node is projected down to its wire {@link FlowNode} shape, dropping
 * `position` and any React Flow internals — and no `viewport` is emitted.
 */
export function saveEditMode(): FlowData {
  const snap = snapshot(flowState);
  const flowData: FlowData = {
    nodes: cloneSnapshot(snap.nodes).map(
      ({ id, type, title, status, subTitle, description, data, actions }): FlowNode => ({
        id,
        type,
        title,
        status,
        subTitle,
        description,
        data,
        actions,
      }),
    ),
    edges: cloneSnapshot(snap.edges),
  };
  exitEditMode();
  return flowData;
}
