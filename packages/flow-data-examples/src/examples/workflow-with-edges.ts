import type { FlowDataExample } from "../types";

export const workflowWithEdges: FlowDataExample = {
  name: "Workflow with Edges",
  description:
    "3-node workflow with initiation, regular, and ending node types. Includes explicit edges connecting the steps sequentially.",
  data: {
    kind: "hierarchy",
    nodes: [
      {
        id: "start",
        type: "initiation",
        title: "On Form Submit",
        data: { trigger: "form_submit" },
      },
      {
        id: "validate",
        type: "regular",
        title: "Validate Identity",
        data: { action: "identity_check" },
      },
      {
        id: "complete",
        type: "ending",
        title: "Complete",
        status: "done",
        data: {},
      },
    ],
    edges: [
      { id: "e1", source: "start", target: "validate" },
      { id: "e2", source: "validate", target: "complete", type: "success" },
    ],
  },
};
