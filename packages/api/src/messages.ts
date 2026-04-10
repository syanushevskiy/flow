import type { FlowConfig } from "com.db.tws.xsight.flow.core";
import type { FlowData } from "./flow-data.types";

/** Payload for FLOW_DATA messages sent from host to iframe */
export interface FlowMessagePayload {
  data: FlowData;
  config?: FlowConfig;
}

/** Message sent from the host application to the iframe editor */
export interface FlowMessage {
  type: "FLOW_DATA";
  payload: FlowMessagePayload;
}
