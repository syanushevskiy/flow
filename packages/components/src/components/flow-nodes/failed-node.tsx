import { createFlowNode } from "./create-flow-node";

export const FailedNode = createFlowNode({
  displayName: "FailedNode",
  ringStatus: "failed",
  defaultSubtitle: "failed",
});
