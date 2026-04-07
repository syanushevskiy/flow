import type { FlowDataExample } from "../types";

export const fullRestore: FlowDataExample = {
  name: "Full Restore",
  description:
    "3-node flow with explicit edges and a saved viewport (x:100, y:50, zoom:0.8). Demonstrates exact view restoration without auto-fit.",
  data: {
    nodes: [
      {
        id: "step-1",
        type: "initiation",
        label: "Start",
        data: {},
      },
      {
        id: "step-2",
        type: "regular",
        label: "Process",
        data: { processor: "default" },
      },
      {
        id: "step-3",
        type: "ending",
        label: "End",
        data: {},
      },
    ],
    edges: [
      { id: "e1", source: "step-1", target: "step-2" },
      { id: "e2", source: "step-2", target: "step-3" },
    ],
    viewport: { x: 100, y: 50, zoom: 0.8 },
  },
};
