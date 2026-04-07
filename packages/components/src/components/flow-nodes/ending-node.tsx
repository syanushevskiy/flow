import { createFlowNode } from "./create-flow-node";

export const EndingNode = createFlowNode({
  displayName: "EndingNode",
  showSourceHandle: false,
  className: "border-r-4 border-r-node-ending",
  defaultSubtitle: "ending",
});
