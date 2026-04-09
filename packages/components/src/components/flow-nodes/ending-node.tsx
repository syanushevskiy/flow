import { createFlowNode } from "./create-flow-node";

export const EndingNode = createFlowNode({
  displayName: "EndingNode",
  showSourceHandle: false,
  variant: "ending",
  defaultSubtitle: "ending",
});
