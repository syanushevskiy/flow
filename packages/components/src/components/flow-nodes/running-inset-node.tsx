import { createFlowNode } from "./create-flow-node";

export const RunningInsetNode = createFlowNode({
  displayName: "RunningInsetNode",
  ringStatus: "running",
  ringVariant: "inset",
  hasRingWave: true,
  defaultSubtitle: "running (inset)",
});
