import { createFlowNode } from "./create-flow-node";

export const FailedInsetNode = createFlowNode({
  displayName: "FailedInsetNode",
  ringStatus: "failed",
  defaultSubtitle: "failed (inset)",
});
