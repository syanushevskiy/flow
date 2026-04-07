import { createFlowNode } from "./create-flow-node";

export const InitiationNode = createFlowNode({
  displayName: "InitiationNode",
  showTargetHandle: false,
  className: "border-l-4 border-l-node-initiation",
  defaultSubtitle: "initiation",
});
