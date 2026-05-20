import { createFlowNode } from "./create-flow-node";

export const RunningInsetNode = createFlowNode({
  displayName: "RunningInsetNode",
  ringStatus: "running",
  hasRingWave: true,
  defaultSubtitle: "running (inset)",
});
