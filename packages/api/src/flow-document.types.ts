import type { FlowConfig } from "./flow-config.types";
import type { FlowData } from "./flow-data.types";
import type { ExecutionState } from "./execution.types";

/**
 * Reference to the flow that opened the current one. Set by the host
 * when sending a subflow back in response to a `NODE_OPEN_CLICK` event.
 * When present, the editor renders a "← Back to {name}" pill in the
 * canvas; clicking emits `FLOW_BACK` with `{ flowId }` so the host can
 * restore the parent flow.
 *
 * This is document-level navigation metadata — not a UI preference —
 * so it lives on {@link FlowDocument} alongside `data` and `config`,
 * not inside `FlowConfig`.
 */
export interface FlowParent {
  name: string;
  flowId: string;
}

/**
 * The canonical wire shape carrying a flow's data, optional editor
 * configuration, and optional parent reference (for subflow loads).
 * Used by the HTTP fetcher (`flow.fetch`) and the host→iframe
 * postMessage protocol (where it appears as the `payload` of a
 * `FLOW_DATA` message).
 */
export interface FlowDocument {
  data: FlowData;
  config?: FlowConfig;
  parent?: FlowParent;
  /**
   * Host-defined identity of this document version. Required for live
   * execution overlays: standalone `EXECUTION_STATE` messages must echo it
   * (see {@link ExecutionState.revision}) and are dropped when it does not
   * match the loaded document. Documents without a revision never receive
   * standalone execution updates — only the atomic `execution` passenger.
   */
  revision?: string;
  /**
   * Optional execution snapshot delivered atomically with the document —
   * one message, no first-paint race. Subsequent ticks should arrive as
   * standalone `EXECUTION_STATE` messages: re-pushing the whole document
   * per tick re-runs layout and blinks the canvas, which is exactly what
   * the separate execution channel exists to avoid.
   */
  execution?: ExecutionState;
}
