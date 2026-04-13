import { Play } from "lucide-react";
import { createFlowNode } from "./create-flow-node";

export const InitiationNode = createFlowNode({
  displayName: "InitiationNode",
  showTargetHandle: false,
  variant: "initiation",
  icon: <Play className="h-3.5 w-3.5 text-node-initiation" />,
  defaultSubtitle: "initiation",
});
