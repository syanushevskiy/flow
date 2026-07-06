import type { FlowDocument } from "./flow-document.types";
import type { ExecutionState } from "./execution.types";

/**
 * Payload of a `FLOW_DATA` postMessage. Identical to a {@link FlowDocument}
 * — the message wraps the same wire shape with a discriminator so the
 * iframe can demultiplex incoming events.
 */
export type FlowMessagePayload = FlowDocument;

/** Full document push: replaces the loaded flow and re-runs layout. */
export interface FlowDataMessage {
  type: "FLOW_DATA";
  payload: FlowMessagePayload;
}

/**
 * Execution overlay push: repaints per-node execution state on the
 * already-laid-out graph. Never triggers layout. Snapshot-replace
 * semantics — see {@link ExecutionState}.
 */
export interface ExecutionStateMessage {
  type: "EXECUTION_STATE";
  payload: ExecutionState;
}

/** Message sent from the host application to the iframe editor. */
export type FlowMessage = FlowDataMessage | ExecutionStateMessage;
