import { createFlowNode } from "./create-flow-node";

export const SuccessInsetNode = createFlowNode({
  displayName: "SuccessInsetNode",
  ringStatus: "success",
  ringVariant: "inset",
  hasRingWave: true,
  defaultSubtitle: "success (inset)",
});
