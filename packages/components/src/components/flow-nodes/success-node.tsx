import { createFlowNode } from "./create-flow-node";

export const SuccessNode = createFlowNode({
  displayName: "SuccessNode",
  ringStatus: "success",
  hasRingWave: true,
  defaultSubtitle: "success",
});
