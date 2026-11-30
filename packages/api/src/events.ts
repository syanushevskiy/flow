import type { FixedLayoutNode, FlowEdge, FlowMode, FlowNode, Viewport } from "./flow-node.types";
import type { HistoryEntry } from "./history.types";
import type { FlowData } from "./flow-data.types";

export type FlowEventType =
  | "FLOW_LOADED"
  | "FLOW_DATA_LOADED"
  | "FLOW_UPDATED"
  | "NODE_SELECTED"
  | "NODE_DELETED"
  | "NODE_ADDED"
  | "NODE_MOVED"
  | "NODE_UPDATED"
  | "EDGE_UPDATED"
  | "NODE_SETTINGS_CLICK"
  | "NODE_LINK_STAGE_CLICK"
  | "NODE_DISPLAY_CLICK"
  | "NODE_SUBMIT_CLICK"
  | "NODE_MONITOR_CLICK"
  | "NODE_ACTION_CLICK"
  | "NODE_OPEN_CLICK"
  | "NODE_CLOSE"
  | "NODE_CONTEXTS_OPEN_CLICK"
  | "CONTEXT_SELECTED"
  | "CONTEXT_BACK"
  | "FLOW_BACK"
  | "VIEWPORT_CHANGED"
  | "MODE_CHANGED"
  | "UNDO"
  | "REDO"
  | "FLOW_ERROR"
  | "FLOW_DATA_SAVED"
  | "EDIT_MODE_ENTERED"
  | "EDIT_MODE_EXITED";

export interface FlowLoadedPayload {
  version: string;
}

/**
 * Emitted by the iframe each time it has finished applying a
 * `FLOW_DATA` payload. Distinct from `FLOW_LOADED` (which fires once on
 * iframe mount). Hosts use this to hide a "loading flow…" spinner that
 * they showed when calling `sendFlowData`, including subflow opens and
 * back-to-parent navigation.
 */
export type FlowDataLoadedPayload = Record<string, never>;

export interface FlowUpdatedPayload {
  nodes: FlowNode[];
}

export interface NodeSelectedPayload {
  nodeId: string;
  node: FlowNode;
}

export interface NodeDeletedPayload {
  nodeId: string;
}

export interface NodeAddedPayload {
  node: FlowNode;
  parentId?: string;
}

export interface NodeMovedPayload {
  nodeId: string;
  position: { x: number; y: number };
}

/**
 * Which part of a node or edge a {@link PropertyChange} touched: one of the
 * top-level editable fields, or `"data"` — then {@link PropertyChange.key}
 * names the `data` entry.
 */
export type PropertyChangeField = "title" | "subTitle" | "description" | "label" | "data";

/**
 * One value the user changed in the editor's properties form, as stored
 * before and after the Save. Values are the stored values — typed (a
 * number stays a number) and `undefined` for a field that was unset or got
 * cleared. For a structured `data` entry (`{ label, value, type }`) the
 * change carries the entry's `value`, not the wrapper.
 */
export interface PropertyChange {
  field: PropertyChangeField;
  /** The `data` key, when `field` is `"data"`. */
  key?: string;
  /** The field's label as the form shows it (e.g. `"Title"`, `"Action ID"`). */
  label: string;
  previous: unknown;
  value: unknown;
}

/**
 * Emitted when the user edits a node's title, subtitle, description, or
 * data through the editor's properties form and clicks Save.
 */
export interface NodeUpdatedPayload {
  nodeId: string;
  /** The node as stored after the save. */
  node: FixedLayoutNode;
  /**
   * Exactly what this save changed, in form order. Empty when the user
   * saved without changing anything.
   */
  changes: PropertyChange[];
}

/**
 * Emitted when the user edits an edge's label or data through the editor's
 * properties form and clicks Save. Mirrors {@link NodeUpdatedPayload}.
 */
export interface EdgeUpdatedPayload {
  edgeId: string;
  /** The edge as stored after the save. */
  edge: FlowEdge;
  /** Exactly what this save changed, in form order (empty if nothing). */
  changes: PropertyChange[];
}

export interface ViewportChangedPayload {
  viewport: Viewport;
}

export interface ModeChangedPayload {
  mode: FlowMode;
}

export interface UndoPayload {
  entry: HistoryEntry;
}

export interface RedoPayload {
  entry: HistoryEntry;
}

/** Payload for node-scoped click events that only carry the node id. */
export interface NodeClickPayload {
  nodeId: string;
}

export interface NodeActionClickPayload {
  nodeId: string;
  actionId: string;
}

/**
 * Emitted when a user clicks a `subflow`-type node to navigate into the
 * subflow it represents. `subflowId` is the host-recognised identifier of
 * the target flow (mirrors the node's top-level `subflowId`); the host is responsible
 * for resolving it and sending the new `FlowDocument` back via the normal
 * `FLOW_DATA` message.
 */
export interface NodeOpenClickPayload {
  nodeId: string;
  subflowId: string;
}

/**
 * Emitted when the user selects one execution context in a node's preview.
 * The host answers by pushing an `EXECUTION_STATE` whose `focus.contextId`
 * echoes this `contextId` (the editor drops focused snapshots that answer a
 * superseded selection).
 */
export interface ContextSelectedPayload {
  nodeId: string;
  contextId: string;
}

/**
 * Emitted when the user clicks "back to all contexts" on the focus pill.
 * `contextId` is the focus being exited. The host answers by pushing the
 * aggregate `EXECUTION_STATE`.
 */
export interface ContextBackPayload {
  contextId: string;
}

/**
 * Emitted when the user clicks the "back to parent" pill in the editor
 * (rendered only when the loaded flow's `FlowConfig.parent` is set).
 * `flowId` is the host-recognised identifier of the parent flow to
 * restore — mirrors `FlowConfig.parent.flowId`.
 */
export interface FlowBackPayload {
  flowId: string;
}

export interface FlowErrorPayload {
  code: string;
  message: string;
}

export interface FlowDataSavedPayload {
  data: FlowData;
}

export type EditModeEnteredPayload = Record<string, never>;

export interface EditModeExitedPayload {
  cancelled: boolean;
}

export interface FlowEventPayloadMap {
  FLOW_LOADED: FlowLoadedPayload;
  FLOW_DATA_LOADED: FlowDataLoadedPayload;
  FLOW_UPDATED: FlowUpdatedPayload;
  NODE_SELECTED: NodeSelectedPayload;
  NODE_DELETED: NodeDeletedPayload;
  NODE_ADDED: NodeAddedPayload;
  NODE_MOVED: NodeMovedPayload;
  NODE_UPDATED: NodeUpdatedPayload;
  EDGE_UPDATED: EdgeUpdatedPayload;
  NODE_SETTINGS_CLICK: NodeClickPayload;
  NODE_LINK_STAGE_CLICK: NodeClickPayload;
  NODE_DISPLAY_CLICK: NodeClickPayload;
  NODE_SUBMIT_CLICK: NodeClickPayload;
  NODE_MONITOR_CLICK: NodeClickPayload;
  NODE_ACTION_CLICK: NodeActionClickPayload;
  NODE_OPEN_CLICK: NodeOpenClickPayload;
  NODE_CLOSE: NodeClickPayload;
  NODE_CONTEXTS_OPEN_CLICK: NodeClickPayload;
  CONTEXT_SELECTED: ContextSelectedPayload;
  CONTEXT_BACK: ContextBackPayload;
  FLOW_BACK: FlowBackPayload;
  VIEWPORT_CHANGED: ViewportChangedPayload;
  MODE_CHANGED: ModeChangedPayload;
  UNDO: UndoPayload;
  REDO: RedoPayload;
  FLOW_ERROR: FlowErrorPayload;
  FLOW_DATA_SAVED: FlowDataSavedPayload;
  EDIT_MODE_ENTERED: EditModeEnteredPayload;
  EDIT_MODE_EXITED: EditModeExitedPayload;
}

/**
 * Iframe→host event. Written as a mapped-then-indexed type so the default
 * (`FlowEvent` with no type argument) is a *distributive* discriminated
 * union — `event.type === "CONTEXT_SELECTED"` narrows `event.payload` to
 * {@link ContextSelectedPayload} with no cast. The old
 * `{ type: T; payload: FlowEventPayloadMap[T] }` interface did not
 * distribute, forcing `payload as …` casts at every consumer switch.
 */
export type FlowEvent<T extends FlowEventType = FlowEventType> = {
  [K in FlowEventType]: { type: K; payload: FlowEventPayloadMap[K] };
}[T];
