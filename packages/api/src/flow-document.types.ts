import type { FlowConfig } from "./flow-config.types";
import type { FlowData } from "./flow-data.types";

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
}
