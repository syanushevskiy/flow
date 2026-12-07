import type { FlowEventType } from "com.db.tws.xsight.flow.api";

/**
 * Every event type the editor sends. Typed as a map over `FlowEventType`,
 * so a type added to the protocol and missing here (or a stray one here)
 * fails to compile — the list cannot fall behind `api`.
 */
const FLOW_EVENT_TYPES: { readonly [K in FlowEventType]: true } = {
  FLOW_LOADED: true,
  FLOW_DATA_LOADED: true,
  FLOW_UPDATED: true,
  NODE_SELECTED: true,
  NODE_DELETED: true,
  NODE_ADDED: true,
  NODE_MOVED: true,
  NODE_UPDATED: true,
  EDGE_UPDATED: true,
  NODE_SETTINGS_CLICK: true,
  NODE_LINK_STAGE_CLICK: true,
  NODE_DISPLAY_CLICK: true,
  NODE_SUBMIT_CLICK: true,
  NODE_MONITOR_CLICK: true,
  NODE_ACTION_CLICK: true,
  NODE_OPEN_CLICK: true,
  NODE_CLOSE: true,
  NODE_CONTEXTS_OPEN_CLICK: true,
  CONTEXT_SELECTED: true,
  CONTEXT_BACK: true,
  FLOW_BACK: true,
  VIEWPORT_CHANGED: true,
  MODE_CHANGED: true,
  UNDO: true,
  REDO: true,
  FLOW_ERROR: true,
  FLOW_DATA_SAVED: true,
  EDIT_MODE_ENTERED: true,
  EDIT_MODE_EXITED: true,
};

/** Whether `value` names an event the editor sends. */
export function isFlowEventType(value: string): value is FlowEventType {
  return Object.prototype.hasOwnProperty.call(FLOW_EVENT_TYPES, value);
}
