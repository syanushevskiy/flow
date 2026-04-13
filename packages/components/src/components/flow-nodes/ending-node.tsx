import { Flag } from "lucide-react";
import { createFlowNode } from "./create-flow-node";

export const EndingNode = createFlowNode({
  displayName: "EndingNode",
  showSourceHandle: false,
  variant: "ending",
  icon: <Flag className="h-3.5 w-3.5 text-node-ending" />,
  defaultSubtitle: "ending",
});
