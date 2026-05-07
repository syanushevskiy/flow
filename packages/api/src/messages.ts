import type { FlowDocument } from "./flow-document.types";

/**
 * Payload of a `FLOW_DATA` postMessage. Identical to a {@link FlowDocument}
 * — the message wraps the same wire shape with a discriminator so the
 * iframe can demultiplex incoming events.
 */
export type FlowMessagePayload = FlowDocument;

/** Message sent from the host application to the iframe editor. */
export interface FlowMessage {
  type: "FLOW_DATA";
  payload: FlowMessagePayload;
}
