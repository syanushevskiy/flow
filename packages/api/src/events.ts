import type {
  FixedLayoutNode,
  FlowEdge,
  FlowMode,
  HierarchyNode,
  Viewport,
} from "./flow-node.types";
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
  nodes: HierarchyNode[];
}

export interface NodeSelectedPayload {
  nodeId: string;
  node: HierarchyNode;
}

export interface NodeDeletedPayload {
  nodeId: string;
}

export interface NodeAddedPayload {
  node: HierarchyNode;
  parentId?: string;
}

export interface NodeMovedPayload {
  nodeId: string;
  position: { x: number; y: number };
}

/**
 * Emitted when the user edits a node's title, subtitle, description, or
 * data through the editor's Properties panel and clicks Save.
 */
export interface NodeUpdatedPayload {
  nodeId: string;
  node: FixedLayoutNode;
}

/**
 * Emitted when the user edits an edge's label through the editor's
 * Properties panel and clicks Save. Mirrors {@link NodeUpdatedPayload}.
 */
export interface EdgeUpdatedPayload {
  edgeId: string;
  edge: FlowEdge;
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
 * the target flow (mirrors `node.data.subflowId`); the host is responsible
 * for resolving it and sending the new `FlowDocument` back via the normal
 * `FLOW_DATA` message.
 */
export interface NodeOpenClickPayload {
  nodeId: string;
  subflowId: string;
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

export interface FlowEvent<T extends FlowEventType = FlowEventType> {
  type: T;
  payload: FlowEventPayloadMap[T];
}
