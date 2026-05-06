import type { FlowDataExample } from "../types";

export const fullRestore: FlowDataExample = {
  name: "Full Restore",
  description:
    "3-node flow with explicit edges and a saved viewport (x:100, y:50, zoom:0.8). Demonstrates exact view restoration without auto-fit.",
  data: {
    kind: "layout",
    nodes: [
      {
        id: "step-1",
        type: "initiation",
        title: "Start",
        position: { x: 0, y: 0 },
        data: {},
      },
      {
        id: "step-2",
        type: "regular",
        title: "Process",
        position: { x: 350, y: 0 },
        data: { processor: "default" },
      },
      {
        id: "step-3",
        type: "ending",
        title: "End",
        position: { x: 700, y: 0 },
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
