import type { FlowDataExample } from "../types";

export const workflowWithEdges: FlowDataExample = {
  name: "Workflow with Edges",
  description:
    "3-node workflow with initiation, regular, and ending node types. Includes explicit edges connecting the steps sequentially.",
  data: {
    nodes: [
      {
        id: "start",
        type: "initiation",
        title: "On Form Submit",
      },
      {
        id: "validate",
        type: "regular",
        title: "Validate Identity",
      },
      {
        id: "complete",
        type: "ending",
        title: "Complete",
        status: "done",
      },
    ],
    edges: [
      { id: "e1", source: "start", target: "validate" },
      { id: "e2", source: "validate", target: "complete", type: "success" },
    ],
  },
};
