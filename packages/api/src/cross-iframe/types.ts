import type { HierarchyNode, FlowConfig } from "@flow/core";

export interface FlowMessagePayload {
  nodes: HierarchyNode[];
  config?: FlowConfig;
}

export interface FlowMessage {
  type: "FLOW_DATA";
  payload: FlowMessagePayload;
}
