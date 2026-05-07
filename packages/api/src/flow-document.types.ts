import type { FlowConfig } from "./flow-config.types";
import type { FlowData } from "./flow-data.types";

/**
 * The canonical wire shape carrying a flow's data and optional editor
 * configuration. Used by the HTTP fetcher (`flow.fetch`) and the
 * host→iframe postMessage protocol (where it appears as the
 * `payload` of a `FLOW_DATA` message).
 */
export interface FlowDocument {
  data: FlowData;
  config?: FlowConfig;
}
