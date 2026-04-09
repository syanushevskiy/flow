import { createFlowNode } from "./create-flow-node";

export const InitiationNode = createFlowNode({
  displayName: "InitiationNode",
  showTargetHandle: false,
  variant: "initiation",
  defaultSubtitle: "initiation",
});
