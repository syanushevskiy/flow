import { createFlowNode } from "./create-flow-node";

export const RunningInsetNode = createFlowNode({
  displayName: "RunningInsetNode",
  ringStatus: "running",
  ringType: "inset",
  hasRingWave: true,
  defaultSubtitle: "running (inset)",
});
