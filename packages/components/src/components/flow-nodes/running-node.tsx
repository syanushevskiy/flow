import { createFlowNode } from "./create-flow-node";

export const RunningNode = createFlowNode({
  displayName: "RunningNode",
  ringStatus: "running",
  defaultSubtitle: "running",
});
