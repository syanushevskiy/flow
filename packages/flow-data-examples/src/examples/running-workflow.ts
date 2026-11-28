import type { FlowDataExample } from "../types";

export const runningWorkflow: FlowDataExample = {
  name: "Running Workflow",
  description:
    "4-node workflow demonstrating running state. Shows success (completed), running (active), and animated (pending) edge types.",
  data: {
    nodes: [
      {
        id: "start",
        type: "initiation",
        title: "Trigger",
      },
      {
        id: "process",
        type: "regular",
        title: "Process Data",
      },
      {
        id: "running",
        type: "running",
        title: "Sending Email",
        // `status` seeds `deriveProgressWave` — the progress wave is traced back
        // from here through `process` to `start`.
        status: "running",
      },
      {
        id: "done",
        type: "ending",
        title: "Complete",
        status: "done",
      },
    ],
    edges: [
      { id: "e1", source: "start", target: "process", type: "success" },
      { id: "e2", source: "process", target: "running", type: "running" },
      { id: "e3", source: "running", target: "done", type: "animated" },
      { id: "e1.2", source: "process", target: "done", type: "running" },
    ],
  },
};
